# Backend: AWS Lambda + Bedrock + Step Functions

**Status**: Ready for Backend Agent Implementation
**Branch**: `agent/backend`
**Language**: TypeScript (Node.js 18+)
**Runtime**: AWS Lambda

---

## Project Structure

```
backend/
├── functions/               # Lambda function handlers
│   ├── upload/             # POST /upload - File ingestion
│   ├── chat/               # POST /messages - Chat handling
│   ├── workflow/           # Workflow execution handlers
│   ├── history/            # GET /history - Audit logs
│   └── approval/           # Approval queue handlers
├── agents/                 # Bedrock agent definitions
│   ├── agent-l1.yaml       # Legal Research agent config
│   └── agent-l2.yaml       # Document Operations config
├── workflows/              # Step Functions definitions
│   ├── workflow-l1.asl     # Intake & Triage
│   ├── workflow-l2.asl     # Contract Review
│   ├── workflow-l3.asl     # Matter Summary
│   └── workflow-l4.asl     # Client Question
├── lib/                    # Shared utilities
│   ├── bedrock.ts          # Bedrock SDK wrapper
│   ├── s3.ts               # S3 operations
│   ├── dynamodb.ts         # DynamoDB queries
│   ├── rag.ts              # RAG helper functions
│   └── types.ts            # Shared TypeScript types
├── package.json
├── tsconfig.json
└── README.md
```

---

## Lambda Functions

### 1. POST /upload
**Handler**: `functions/upload/handler.ts`

```typescript
// Input
{
  file: Buffer,           // File contents
  fileName: string,
  matterId?: string,
  documentType?: string
}

// Output
{
  fileId: string,
  fileName: string,
  status: "processing",
  workflowId: string,
  estimatedProcessingTime: number
}

// Process
1. Validate file (PDF/DOCX)
2. Upload to S3 raw-contracts/
3. Create document entry in DynamoDB
4. Trigger Step Function Workflow L1
5. Return fileId + workflowId
```

### 2. POST /messages
**Handler**: `functions/chat/handler.ts`

```typescript
// Input
{
  conversationId: string,
  message: string,
  matterId?: string,
  fileIds?: string[]
}

// Output
{
  status: "processing" | "complete",
  messageId: string,
  workflowId?: string,
  response?: string,
  citations?: Citation[]
}

// Process
1. Create message in DynamoDB
2. Parse message intent (simple Q&A vs workflow)
3. If workflow needed, trigger Step Function
4. If simple question, call Agent L1 directly via RAG
5. Stream response back (polling-based)
```

### 3. GET /workflow/:workflowId
**Handler**: `functions/workflow/handler.ts`

```typescript
// Input
workflowId: string

// Output
{
  workflowId: string,
  status: "running" | "complete" | "failed",
  progress: 0-100,
  messages: WorkflowMessage[],
  result?: any
}

// Process
1. Query DynamoDB Workflows table
2. Get execution history from Step Functions
3. Format progress messages
4. Return current state
```

### 4. GET /conversations
**Handler**: `functions/history/handler.ts`

```typescript
// Input
{
  userId: string,
  limit?: number,
  offset?: number,
  searchQuery?: string
}

// Output
{
  conversations: Conversation[],
  total: number
}

// Process
1. Query Conversations GSI1 (by userId)
2. Apply search filter if provided
3. Sort by updatedAt DESC
4. Paginate results
```

### 5. GET /conversations/:conversationId
**Handler**: `functions/history/handler.ts`

```typescript
// Output full conversation with all messages
```

### 6. POST /approval
**Handler**: `functions/approval/handler.ts`

```typescript
// Get approval queue items
```

### 7. POST /approval/:id/decide
**Handler**: `functions/approval/handler.ts`

```typescript
// Process approval/rejection decision
```

### 8. GET /history
**Handler**: `functions/history/handler.ts`

```typescript
// Audit log search
```

### 9. POST /auth/login
**Handler**: `functions/auth/handler.ts`

```typescript
// Authentication (Cognito or JWT)
```

### 10. GET /health
**Handler**: `functions/health/handler.ts`

```typescript
// System status check
```

---

## Shared Libraries

### bedrock.ts
```typescript
// Bedrock client wrapper
- invokeAgent(agentId, input)
- searchKnowledgeBase(query)
```

### s3.ts
```typescript
// S3 operations
- uploadFile(bucket, key, body)
- downloadFile(bucket, key)
- listFiles(bucket, prefix)
```

### dynamodb.ts
```typescript
// DynamoDB operations
- putItem(table, item)
- getItem(table, key)
- query(table, keyCondition)
- scan(table, filter)
- updateItem(table, key, updates)
```

### rag.ts
```typescript
// RAG helper
- queryKnowledgeBase(question, topK=4)
- formatCitations(searchResults)
```

### types.ts
```typescript
// Shared types used across functions
- Citation
- ChatMessage
- Workflow
- ApprovalItem
- etc.
```

---

## Step Functions Workflows

### Workflow L1: Contract Intake & Triage
```
Start
  ↓ Lambda: Normalize document format
  ↓ Lambda: Upload processed version to S3
  ↓ Lambda: Index to Bedrock Knowledge Base
  ↓ Bedrock Agent L1: Analyze + triage (risk assessment)
  ↓ Lambda: Store results in DynamoDB
  ↓ Lambda: Publish notification
  ↓ End
```

**Input**: documentId, fileName
**Output**: riskTags, summary, documentStatus

### Workflow L2: On-Demand Contract Review
```
Start
  ↓ Lambda: Retrieve contract from S3
  ↓ Bedrock Agent L1: Review for risks + missing clauses
  ↓ Lambda: Store report in DynamoDB
  ↓ End
```

**Triggered by**: User message "Review this contract"
**Output**: Analysis with citations

### Workflow L3: Matter Status Summary
```
Start
  ↓ Lambda: Gather documents + events for matter
  ↓ Bedrock Agent L2: Generate internal summary
  ↓ Bedrock Agent L1: Generate client summary
  ↓ Lambda: Store both to ApprovalQueue
  ↓ Lambda: Notify attorney for approval
  ↓ End
```

**Output**: Two versions pending approval

### Workflow L4: Client Question Response
```
Start
  ↓ Lambda: Identify matter from context
  ↓ Lambda: Retrieve relevant documents
  ↓ Bedrock Agent L1: Generate proposed answer with RAG
  ↓ Lambda: Store draft to ApprovalQueue
  ↓ Lambda: Notify attorney
  ↓ End
```

**Output**: Draft pending approval

---

## Bedrock Agents

### Agent L1: Legal Research & Drafting
**You create this in AWS Bedrock console**

- **Model**: Claude 3 Opus
- **Knowledge Base**: legal-kb-aws-law-vpc
- **Tools**: Document search, matter lookup
- **Instructions**: Analyze contracts, identify risks, cite sources

### Agent L2: Document Operations
**You create this in AWS Bedrock console**

- **Model**: Claude 3.5 Sonnet
- **Tools**: S3 access, metadata queries
- **Instructions**: Orchestrate document intake, routing

---

## Environment Variables

```bash
# AWS
AWS_REGION=us-east-1

# Bedrock
BEDROCK_AGENT_L1_ID=agent-l1-xxxxxxxxxx
BEDROCK_AGENT_L2_ID=agent-l2-xxxxxxxxxx
BEDROCK_KB_ID=kb-xxxxxxxxxx

# DynamoDB
DYNAMODB_CONVERSATIONS_TABLE=Conversations
DYNAMODB_MESSAGES_TABLE=Messages
DYNAMODB_DOCUMENTS_TABLE=Documents
DYNAMODB_APPROVAL_TABLE=ApprovalQueue
DYNAMODB_WORKFLOWS_TABLE=Workflows
DYNAMODB_USERS_TABLE=Users
DYNAMODB_AUDIT_TABLE=AuditLog

# S3
S3_BUCKET_NAME=aws-law-vpc-legal-documents

# Step Functions
STEP_FUNCTION_WORKFLOW_L1_ARN=arn:aws:...
STEP_FUNCTION_WORKFLOW_L2_ARN=arn:aws:...
STEP_FUNCTION_WORKFLOW_L3_ARN=arn:aws:...
STEP_FUNCTION_WORKFLOW_L4_ARN=arn:aws:...

# Auth
JWT_SECRET=your-secret-key
JWT_EXPIRATION=86400

# API
API_BASE_URL=https://api.aws-law-vpc.internal
```

---

## Error Handling

All functions return standardized errors:

```typescript
{
  error: true,
  code: "ERROR_CODE",
  message: "Human-readable message",
  requestId: "req-xxx",
  timestamp: "ISO-8601"
}
```

---

## Testing

```bash
# Unit tests
npm test

# Integration tests (with LocalStack DynamoDB, etc.)
npm run test:integration

# Type checking
npm run type-check
```

---

## Deployment

```bash
# Build
npm run build

# Deploy via CloudFormation (Infrastructure Agent)
npm run deploy

# Local testing with SAM
sam local start-api
```

---

## Performance Considerations

- Lambda memory: 512MB (optimize for cost vs speed)
- Timeout: 60 seconds (for workflows)
- VPC: Enable for RDS access (if needed)
- Concurrency: 100 (concurrent invocations)

---

## Dependencies

```json
{
  "aws-sdk": "^2.x",
  "@aws-sdk/client-bedrock-agent-runtime": "^3.x",
  "@aws-sdk/client-dynamodb": "^3.x",
  "@aws-sdk/client-s3": "^3.x",
  "@aws-sdk/client-stepfunctions": "^3.x",
  "uuid": "^9.0.0",
  "typescript": "^5.0.0"
}
```

---

## Notes

- All Lambda functions use TypeScript
- Async/await for cleaner code
- No hardcoded values (use environment variables)
- Comprehensive error logging to CloudWatch
- Return consistent JSON response format

---

**Created**: 2025-01-17
**Ready for Implementation**: ✅ YES
