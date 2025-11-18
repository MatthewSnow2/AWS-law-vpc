# AWS Legal Assistant - System Architecture

**Last Updated**: 2025-01-17
**Status**: Planning Phase - Ready for Multi-Agent Implementation
**Region**: US-East-1

---

## 1. System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                         │
│  Chat | Upload | Citations | Workflows | Approval Queue    │
│                 (React + TypeScript)                         │
└─────────────────┬───────────────────────────────────────────┘
                  │ REST API (JSON)
┌─────────────────▼───────────────────────────────────────────┐
│                   BACKEND (AWS)                              │
│                                                               │
│  Lambda Functions → Step Functions → Bedrock Agents → RAG   │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack

| Layer | Component | Technology | Notes |
|-------|-----------|-----------|-------|
| Frontend | UI | React 18 + TypeScript | Monorepo |
| Frontend | Styling | Tailwind CSS | Claude.ai aesthetic |
| Frontend | State | Zustand + TanStack Query | Lightweight |
| Backend | API | API Gateway + Lambda | AWS native |
| Backend | Orchestration | Step Functions | Workflows L1-L4 |
| Backend | Intelligence | Bedrock Agents | Agent L1 + L2 |
| Backend | LLM - Complex | Claude 3 Opus | Contract analysis |
| Backend | LLM - Standard | Claude 3.5 Sonnet | General tasks |
| Backend | Embeddings | Titan Embed G1 | Knowledge base |
| Data | Documents | S3 (hot/cold) | Raw + processed |
| Data | Metadata | DynamoDB | 7 tables |
| Data | Knowledge Base | Bedrock KB | Indexed documents |
| Security | Network | VPC (existing) | Private |
| Security | Auth | Cognito + JWT | Simple login |

---

## 3. Data Architecture

### DynamoDB Tables
- **Conversations**: Chat threads (with GSI for user/matter)
- **Messages**: Individual messages with citations
- **Documents**: File metadata (raw/processed)
- **ApprovalQueue**: Items awaiting review
- **Workflows**: Execution state and progress
- **Users**: Authentication + profiles
- **AuditLog**: Compliance logging

### S3 Structure
```
aws-law-vpc-legal-documents/
├── raw-contracts/        (Original uploads)
├── processed-contracts/  (Normalized formats)
├── kb-ingestion/        (Queue for indexing)
├── transcripts/         (Chat exports)
├── approval-drafts/     (Review items)
├── exports/             (Reports)
└── archive/             (1+ year old)
```

### Data Retention
- **Hot (0-1 year)**: Full DynamoDB access, S3 STANDARD
- **Cold (1-7 years)**: Archived in S3 GLACIER, DynamoDB exports
- **Policy**: Auto-archive at 365 days, retain audit log indefinitely

---

## 4. Workflows

### Workflow L1: Contract Intake & Triage
```
File uploaded → Normalize format → Index to KB →
Triage analysis → Store results → Notify attorney
```
- **Trigger**: Automatic when file uploaded
- **Agents**: L2 (orchestration), L1 (analysis)
- **Output**: Risk tags, summary, stored in DB

### Workflow L2: On-Demand Contract Review
```
User selects contract + requests review →
Call Agent L1 with instructions →
Query RAG for precedents →
Return structured analysis with citations
```
- **Trigger**: User click in UI
- **Agents**: L1 (analysis)
- **Output**: Risk assessment, stored in DB

### Workflow L3: Matter Status Summary
```
User selects matter → Gather documents/events →
Generate internal + client summaries →
Internal version approved → Client sent
```
- **Trigger**: User request in UI
- **Agents**: L2 (orchestration), L1 (summarization)
- **Output**: Two versions, approval queue

### Workflow L4: Client Question Response
```
Client asks question → Identify matter →
Retrieve relevant docs → Generate proposed answer →
Attorney approves → Send to client + log
```
- **Trigger**: Question in portal/email
- **Agents**: L1 (analysis), L2 (routing)
- **Output**: Draft → approval → sent

---

## 5. API Endpoints (10 Total)

See `API_CONTRACTS.md` for full specifications.

**Key endpoints**:
- `POST /api/messages` - Send message, trigger workflows
- `POST /api/upload` - Upload document
- `GET /api/workflow/:id` - Poll progress
- `GET /api/conversations` - List chats
- `POST /api/approval` - Get approval queue
- `POST /api/approval/:id/decide` - Approve/reject
- `GET /api/history` - Audit logs
- `POST /api/auth/login` - Authentication
- `GET /api/health` - System status

---

## 6. Multi-Agent Development Approach

**Three specialized agents working in parallel on separate domains:**

### Agent 1: Frontend Specialist
- **Domain**: React UI, TypeScript, Tailwind
- **Deliverables**: Chat, uploads, citations, approval queue, auth
- **Blocked by**: API contract (we have it ✅)

### Agent 2: Backend Specialist
- **Domain**: Lambda, Step Functions, Bedrock integration
- **Deliverables**: 5 Lambda functions, 4 workflows, RAG logic
- **Blocked by**: Bedrock agents (you must create in console)

### Agent 3: Infrastructure Specialist
- **Domain**: CloudFormation, IAM, DynamoDB, S3, API Gateway
- **Deliverables**: All AWS resources, roles, permissions
- **Blocks**: Backend (Lambda needs IAM roles first)

---

## 7. Deployment Order

1. **Phase 1: Setup**
   - ✅ Define API contracts
   - ✅ Define data schemas
   - ⏳ Create Bedrock Agents in console (YOU DO THIS)
   - ⏳ Set up Bedrock Knowledge Base

2. **Phase 2: Infrastructure (Infrastructure Agent)**
   - Deploy CloudFormation stacks
   - Create DynamoDB tables
   - Create S3 buckets
   - Configure API Gateway

3. **Phase 3: Parallel Development**
   - Frontend Agent: Build chat UI + components
   - Backend Agent: Build Lambda functions + workflows
   - Infrastructure Agent: Monitor and adjust IAM

4. **Phase 4: Integration & Testing**
   - Frontend ↔ Backend API integration
   - End-to-end testing
   - Performance optimization

---

## 8. Bedrock Agents (User Responsibility)

You must create these in Bedrock console and provide IDs:

### Agent L1: Legal Research & Drafting
- **Purpose**: Contract analysis, risk assessment, legal research
- **Knowledge Base**: legal-kb-aws-law-vpc (Titan embeddings)
- **Model**: Claude 3 Opus
- **Tools**: Matter lookup, deadline lookup, document search
- **Expected ID**: `agent-l1-xxxxxxxxxx`

### Agent L2: Document Operations
- **Purpose**: Document intake, workflow orchestration, routing
- **Model**: Claude 3.5 Sonnet
- **Tools**: S3 operations, metadata queries, file processing
- **Expected ID**: `agent-l2-xxxxxxxxxx`

---

## 9. File Structure (Monorepo)

```
AWS-law-vpc/
├── frontend/                   # Frontend Agent domain
│   ├── src/
│   │   ├── components/         # Reusable React components
│   │   ├── pages/              # Page components
│   │   ├── hooks/              # Custom hooks (API calls)
│   │   ├── types/              # TypeScript interfaces
│   │   ├── stores/             # Zustand state
│   │   └── utils/              # Helper functions
│   ├── public/
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.js
│
├── backend/                    # Backend Agent domain
│   ├── functions/
│   │   ├── upload/            # POST /upload handler
│   │   ├── chat/              # POST /messages handler
│   │   ├── workflow/          # Workflow execution
│   │   ├── history/           # GET /history handler
│   │   └── approval/          # Approval queue handler
│   ├── agents/                # Bedrock agent definitions
│   │   ├── agent-l1.yaml      # Legal Research agent config
│   │   └── agent-l2.yaml      # Document Operations config
│   ├── workflows/             # Step Functions definitions
│   │   ├── workflow-l1.asl    # Intake & Triage (ASL JSON)
│   │   ├── workflow-l2.asl    # Contract Review
│   │   ├── workflow-l3.asl    # Matter Summary
│   │   └── workflow-l4.asl    # Client Question
│   ├── lib/                   # Shared utilities
│   │   ├── bedrock.ts         # Bedrock client wrapper
│   │   ├── s3.ts              # S3 operations
│   │   ├── dynamodb.ts        # DynamoDB queries
│   │   └── rag.ts             # RAG helper functions
│   ├── package.json
│   └── tsconfig.json
│
├── infrastructure/            # Infrastructure Agent domain
│   ├── templates/
│   │   ├── vpc.yaml           # VPC (already exists)
│   │   ├── lambda.yaml        # Lambda resources + roles
│   │   ├── dynamodb.yaml      # DynamoDB tables
│   │   ├── s3.yaml            # S3 buckets + policies
│   │   ├── bedrock-kb.yaml    # Knowledge Base setup
│   │   ├── api-gateway.yaml   # API endpoints
│   │   └── step-functions.yaml# Workflow IAM roles
│   └── scripts/
│       ├── deploy.sh          # Deployment script
│       └── validate.sh        # Validation checks
│
├── docs/                      # Documentation
│   ├── ARCHITECTURE.md        # This file
│   ├── API_CONTRACTS.md       # API specifications
│   ├── DATA_SCHEMA.md         # DynamoDB + S3
│   ├── DEPLOYMENT.md          # How to deploy
│   ├── ROADMAP.md             # Future features
│   └── CLAUDE.md              # Claude Code guidance
│
├── .gitignore                 # Secrets + build artifacts
├── .github/
│   └── workflows/
│       └── ci.yml             # GitHub Actions (optional)
├── README.md                  # Project overview
└── package.json               # Root workspace config
```

---

## 10. Development Workflow

### Before Starting Each Task
1. Read relevant section of this ARCHITECTURE.md
2. Check API_CONTRACTS.md for data shapes
3. Review DATA_SCHEMA.md for database structure
4. Check your agent's task list

### Making Changes
1. Create feature branch from main agent branch
2. Implement feature (one focused task per branch)
3. Test locally before pushing
4. Create PR to agent branch
5. Agent lead reviews and merges

### Before Committing
- No console.log in production code
- All TypeScript compiles
- API calls match contract specs
- Error handling in place

---

## 11. Security Considerations

- **VPC**: Private network (existing, US-East-1)
- **Auth**: JWT tokens, Cognito (roadmap: 2FA)
- **Secrets**: AWS Secrets Manager (API keys, tokens)
- **Audit**: DynamoDB AuditLog table (indefinite retention)
- **Encryption**: S3 KMS, DynamoDB encryption at rest
- **IAM**: Least privilege per Lambda function

---

## 12. Performance & Cost

**DynamoDB Capacity (Demo)**:
- 42 RCU, 39 WCU
- On-Demand billing: ~$15-20/month
- Switch to Provisioned after launch

**S3 Costs (Demo)**:
- Hot storage: 5GB @ $0.023/GB = ~$0.12/month
- Archive: Auto-lifecycle after 1 year

**Lambda**:
- Generous free tier: 1M requests/month
- ~10ms per request, <128MB memory for APIs
- Cost: Minimal for demo

**Bedrock**:
- Claude 3 Opus: $0.015/1K input, $0.075/1K output
- Titan Embeddings: $0.02/1000 documents
- Variable cost based on usage

**Estimate for Demo**: $50-100/month (all services)

---

## 13. Monitoring & Debugging

**CloudWatch Logs**:
- Lambda functions log to CloudWatch
- Step Functions executions visible in console
- Set up alarms for errors

**Bedrock Agent Logs**:
- Agent invocations tracked in CloudWatch
- RAG retrieval metrics available

**DynamoDB Metrics**:
- Monitor RCU/WCU usage
- Watch for throttling

---

## 14. Next Steps

1. ✅ Finalize architecture (done)
2. ⏳ Create Bedrock Agents (YOU in console)
3. ⏳ Set up Bedrock Knowledge Base (YOU in console)
4. ⏳ Provision Infrastructure (Infrastructure Agent)
5. ⏳ Build Backend (Backend Agent)
6. ⏳ Build Frontend (Frontend Agent)
7. ⏳ Integration testing
8. ⏳ Launch

---

## 15. Contact & Questions

For questions during implementation, refer to:
- API_CONTRACTS.md for endpoint specs
- DATA_SCHEMA.md for database structure
- DEPLOYMENT.md for provisioning steps
- Task lists for each agent (in todo branches)

---

**Document Version**: 1.0
**Created**: 2025-01-17
**Ready for Implementation**: ✅ YES
