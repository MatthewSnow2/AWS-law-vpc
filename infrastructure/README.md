# Infrastructure: CloudFormation & AWS Resources

**Status**: Ready for Infrastructure Agent Implementation
**Branch**: `agent/infrastructure`
**Language**: YAML (CloudFormation)
**Region**: US-East-1

---

## Project Structure

```
infrastructure/
├── templates/
│   ├── vpc.yaml               # VPC (already exists, reference)
│   ├── lambda.yaml            # Lambda functions + IAM roles
│   ├── dynamodb.yaml          # DynamoDB tables + GSI
│   ├── s3.yaml                # S3 buckets + policies + lifecycle
│   ├── bedrock-kb.yaml        # Bedrock Knowledge Base setup
│   ├── api-gateway.yaml       # REST API endpoints
│   └── step-functions.yaml    # Step Functions workflows + roles
└── scripts/
    ├── deploy.sh              # Deployment automation
    ├── validate.sh            # CloudFormation validation
    └── cleanup.sh             # Teardown script
```

---

## CloudFormation Templates

### 1. vpc.yaml
**Status**: Already exists (reference only)
- VPC in US-East-1
- Public/Private subnets
- NAT gateway, internet gateway
- Security groups for Lambda access

---

### 2. lambda.yaml
Creates 5+ Lambda functions with proper IAM roles:
- POST /upload - File ingestion
- POST /messages - Chat handling
- GET /workflow/:id - Status polling
- GET /conversations - List chats
- Approval queue handlers
- Auth handler
- Health check

**Key IAM Permissions**:
- DynamoDB: Read/write to all 7 tables
- S3: Get/put objects in document bucket
- Bedrock: Invoke agents
- Step Functions: Start executions

---

### 3. dynamodb.yaml
Creates 7 DynamoDB tables with GSI:
- Conversations (GSI1: userId, GSI2: matterId)
- Messages (query by conversationId)
- Documents (GSI1: matterId, GSI2: uploadedBy)
- ApprovalQueue (GSI1: status, GSI2: matterId)
- Workflows (GSI1: conversationId, GSI2: status)
- Users (GSI1: email)
- AuditLog (partitioned by date)

**Billing**: PAY_PER_REQUEST (on-demand) for demo

---

### 4. s3.yaml
- Bucket: aws-law-vpc-legal-documents
- Versioning enabled
- Encryption at rest (AES-256)
- Lifecycle policy: Archive to GLACIER after 365 days
- Block public access

---

### 5. bedrock-kb.yaml
- Knowledge Base: legal-kb-aws-law-vpc
- Data source: S3 (processed-contracts/*)
- Embedding: Titan Embed G1 Text v2
- Storage: Aurora PostgreSQL with pgvector

---

### 6. api-gateway.yaml
REST API with endpoints:
- POST /api/messages
- POST /api/upload
- GET /api/workflow/:id
- GET /api/conversations
- POST /api/approval
- etc. (all 10 endpoints)

---

### 7. step-functions.yaml
4 Step Function state machines:
- WorkflowL1: Contract Intake & Triage
- WorkflowL2: Contract Review
- WorkflowL3: Matter Summary
- WorkflowL4: Client Question Response

---

## Deployment Steps

1. **Validate templates**:
   ```bash
   ./scripts/validate.sh
   ```

2. **Deploy in order**:
   ```bash
   ./scripts/deploy.sh
   ```

3. **Verify**:
   ```bash
   aws cloudformation list-stacks --region us-east-1
   ```

---

## Manual Steps (Before Deploying)

1. **Create Bedrock Agents** (in AWS console):
   - Agent L1: Legal Research & Drafting
   - Agent L2: Document Operations
   - Note their Agent IDs

2. **Create Bedrock Knowledge Base**:
   - Name: legal-kb-aws-law-vpc
   - Data source: S3 (will be created)
   - Embedding: Titan Embed G1

3. **Set environment variables**:
   ```bash
   export BEDROCK_AGENT_L1_ID=agent-l1-xxxxx
   export BEDROCK_AGENT_L2_ID=agent-l2-xxxxx
   export BEDROCK_KB_ID=kb-xxxxx
   ```

---

## Cost Estimation (Demo)

| Service | Cost/Month |
|---------|-----------|
| DynamoDB (on-demand) | $15-20 |
| S3 (5GB) | $0.12 |
| Lambda (free tier) | $0 |
| Bedrock (variable) | $10-30 |
| API Gateway | $3.50 |
| **TOTAL** | **$50-100** |

---

## Monitoring

CloudWatch logs automatically created for:
- Lambda invocations (30-day retention)
- Step Functions executions
- API Gateway requests

---

## Rollback

```bash
./scripts/cleanup.sh
```

---

**Created**: 2025-01-17
**Ready for Implementation**: ✅ YES
