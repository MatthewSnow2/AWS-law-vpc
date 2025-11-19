# AWS Legal Assistant: Private LLM + RAG Platform

**Status**: 🟢 **Infrastructure Phase Complete - Ready for Backend & Frontend Development**

A private, VPC-based legal assistant platform using Claude via Bedrock, with RAG (Retrieval-Augmented Generation), 4 intelligent workflows, and a React frontend mimicking Claude.ai's interface.

---

## Project Vision

Build a secure, private legal assistant that:
- Uses Claude 3 Opus/Sonnet via AWS Bedrock (no external API calls)
- Processes legal documents with intelligent RAG
- Executes 4 specialized workflows (L1-L4)
- Provides familiar Claude.ai UX for legal teams
- Maintains strict data privacy via VPC isolation

---

## Architecture Overview

```
┌─────────────────┐
│   React UI      │  Claude.ai-like chat interface
│  (Frontend)     │  Conversations, uploads, citations, approvals
└────────┬────────┘
         │ REST API (JSON)
┌────────▼─────────────────────────────┐
│     AWS Lambda (Orchestration)        │
│  ├── Upload handler                  │
│  ├── Chat/Message handler            │
│  ├── Workflow executor               │
│  └── Approval queue manager          │
└────────┬─────────────────────────────┘
         │
    ┌────┴──────────────────┬─────────────────┐
    │                       │                 │
┌───▼────┐        ┌────────▼─────┐    ┌─────▼──┐
│ Bedrock│        │    Step      │    │ DynamoDB
│ Agents │        │ Functions    │    │ + S3
│ L1, L2 │        │ (L1-L4)      │    │
└────────┘        └──────────────┘    └────────┘
    │
┌───▼────────────┐
│  RAG System    │
│ Titan Embeds   │
│ Knowledge Base │
└────────────────┘
```

---

## Key Components

### **Frontend** (React + TypeScript)
- Chat interface with message history
- File upload (PDF/Word)
- Citations sidebar
- Approval queue
- Conversation management
- Authentication

**Branch**: `agent/frontend`
**Tech**: React 18, Tailwind CSS, Zustand, TypeScript

### **Backend** (Lambda + Bedrock + Step Functions)
- 5 Lambda functions (upload, chat, workflows, history, approval)
- 2 Bedrock Agents (Legal Research, Document Operations)
- 4 Step Function workflows (Intake, Review, Summary, Response)
- RAG integration with Bedrock Knowledge Base
- DynamoDB for state management

**Branch**: `agent/backend`
**Tech**: Node.js 18, TypeScript, Bedrock SDK

### **Infrastructure** (CloudFormation)
- 7 DynamoDB tables
- S3 buckets with lifecycle policies
- Lambda execution roles
- API Gateway endpoints
- VPC integration
- CloudWatch monitoring

**Branch**: `agent/infrastructure`
**Tech**: CloudFormation YAML

---

## Directory Structure

```
AWS-law-vpc/
├── frontend/                           # React UI
│   ├── src/
│   │   ├── components/     # Chat, Upload, Citations, etc.
│   │   ├── pages/          # ChatPage, ApprovalPage, etc.
│   │   ├── hooks/          # API integration
│   │   ├── stores/         # Zustand state
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Helpers
│   ├── package.json
│   └── README.md           # Frontend implementation guide
│
├── backend/                            # Lambda + Bedrock
│   ├── functions/
│   │   ├── upload/         # POST /upload
│   │   ├── chat/           # POST /messages
│   │   ├── workflow/       # Workflow execution
│   │   ├── history/        # GET /conversations
│   │   └── approval/       # Approval queue
│   ├── agents/             # Bedrock agent configs
│   ├── workflows/          # Step Functions ASL
│   ├── lib/                # Shared utilities
│   ├── package.json
│   └── README.md           # Backend implementation guide
│
├── infrastructure/                     # CloudFormation
│   ├── templates/
│   │   ├── lambda.yaml     # Lambda + IAM
│   │   ├── dynamodb.yaml   # Tables + GSI
│   │   ├── s3.yaml         # Buckets + lifecycle
│   │   ├── api-gateway.yaml
│   │   └── step-functions.yaml
│   ├── scripts/
│   │   ├── deploy.sh
│   │   └── cleanup.sh
│   └── README.md           # Infrastructure guide
│
├── docs/                               # Documentation
│   ├── ARCHITECTURE.md     # System design
│   ├── API_CONTRACTS.md    # 10 endpoints with examples
│   ├── DATA_SCHEMA.md      # DynamoDB + S3 structure
│   ├── DEPLOYMENT.md       # How to deploy
│   └── ROADMAP.md          # Future features
│
├── .gitignore
└── README.md               # This file
```

---

## Git Branches

```
master                  # Main branch (documentation, shared)
├── agent/frontend      # Frontend Agent domain
├── agent/backend       # Backend Agent domain
└── agent/infrastructure # Infrastructure Agent domain
```

**Workflow**:
1. Each agent works on their branch
2. Merge to master via PR when complete
3. Pull from master to get shared docs/updates

---

## Development Phases

### **Phase 1: ✅ Architecture & Planning (COMPLETE)**
- [x] Define API contracts (10 endpoints)
- [x] Design DynamoDB schema (7 tables)
- [x] Plan S3 structure
- [x] Create system architecture
- [x] Initialize git branches

### **Phase 2: ✅ Bedrock Agents & Knowledge Base (COMPLETE)**
- [x] Create Bedrock Agent L1 (Claude 3.7 Sonnet)
- [x] Create Bedrock Agent L2 (Claude 3.7 Sonnet)
- [x] Create Bedrock Knowledge Base with Titan V2 embeddings
- [x] Configure OpenSearch Serverless vector store
- [x] Validate agent functionality with KB

### **Phase 3: ✅ Infrastructure as Code (COMPLETE)**
- [x] CloudFormation DynamoDB template (7 tables with GSI, streams, TTL)
- [x] CloudFormation S3 template (Documents & Logging buckets with lifecycle policies)
- [x] CloudFormation IAM template (Least-privilege roles for Lambda, Step Functions, API Gateway)
- [x] CloudFormation Lambda template (5 API handler functions + layer)
- [x] CloudFormation API Gateway template (10 REST endpoints with request validation)
- [x] CloudFormation Step Functions template (4 state machines for L1-L4 workflows)
- [x] Deployment automation scripts (deploy.sh, validate.sh, cleanup.sh)
- [x] Complete DEPLOYMENT_GUIDE.md with troubleshooting

### **Phase 4: ⏳ Parallel Development (YOUR NEXT STEP)**
- **Frontend Agent**: Build React components on `agent/frontend` branch
- **Backend Agent**: Implement Lambda functions on `agent/backend` branch
- **Infrastructure Agent**: Monitor and adjust as needed

### **Phase 5: ⏳ Integration & Launch**
- End-to-end testing
- Performance tuning
- Deploy to production

---

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | React | 18.2 |
| Frontend | TypeScript | 5.0 |
| Frontend | Tailwind CSS | 3.3 |
| Backend | Node.js | 18+ |
| Backend | AWS Lambda | - |
| Backend | AWS Bedrock | Claude 3 Opus/Sonnet |
| Backend | Step Functions | - |
| Database | DynamoDB | On-Demand |
| Storage | S3 | Standard/Glacier |
| RAG | Bedrock KB | Titan Embeddings |
| IaC | CloudFormation | YAML |

---

## Key Features

### Workflows (L1-L4)
- **L1**: Contract Intake & Triage (automatic)
- **L2**: On-Demand Contract Review (user-triggered)
- **L3**: Matter Status Summary (user-triggered)
- **L4**: Client Question Response (user-triggered)

### Data Management
- Hot storage: 1 year (DynamoDB, S3 STANDARD)
- Cold storage: 1-7 years (S3 GLACIER)
- Audit log: Indefinite retention
- Auto-archival after 365 days

### Security
- VPC-isolated (no internet calls at runtime)
- Bedrock agents use private knowledge base
- DynamoDB encryption at rest
- S3 versioning and KMS encryption
- JWT-based authentication

---

## Getting Started

### **✅ Infrastructure Ready**

All CloudFormation templates and deployment scripts are complete:
- 6 independent stacks (DynamoDB, S3, IAM, Lambda, API Gateway, Step Functions)
- Automated deployment orchestration with `deploy.sh`
- Complete validation suite with `validate.sh`
- Safe cleanup with `cleanup.sh`

**Bedrock Agents Already Created:**
- Agent L1: `XEPW0R3T5Y` (Claude 3.7 Sonnet)
- Agent L2: `M2UVNPKGGH` (Claude 3.7 Sonnet)
- Knowledge Base: `3PNBO55YYV` (Titan V2 + OpenSearch Serverless)

### **Deploy Infrastructure to AWS**

```bash
# Navigate to infrastructure directory
cd infrastructure

# Set environment variables (optional, can use defaults)
export AWS_REGION=us-east-1
export BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
export BEDROCK_AGENT_L2_ID=M2UVNPKGGH
export BEDROCK_KB_ID=3PNBO55YYV

# Deploy to dev environment
./deploy.sh dev deploy

# Validate deployment
./validate.sh dev

# Get API endpoint
aws cloudformation describe-stacks \
  --stack-name legal-assistant-apigateway-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text
```

See `infrastructure/DEPLOYMENT_GUIDE.md` for detailed instructions.

### **Then: Parallel Agent Development**
- **Frontend Agent**: Build React components on `agent/frontend` branch
- **Backend Agent**: Implement Lambda functions on `agent/backend` branch
- **Infrastructure Agent**: Monitor deployment and adjust as needed

Both backend and frontend agents now have all the infrastructure specifications they need!

---

## Documentation

**Start here, in order**:
1. **ARCHITECTURE.md** - System design overview
2. **API_CONTRACTS.md** - All 10 endpoints with examples
3. **DATA_SCHEMA.md** - Database structure
4. **frontend/README.md** - Frontend implementation
5. **backend/README.md** - Backend implementation
6. **infrastructure/README.md** - Infrastructure setup

---

## API Endpoints (10 Total)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/messages | Send message, trigger workflows |
| POST | /api/upload | Upload PDF/Word document |
| GET | /api/workflow/:id | Poll workflow progress |
| GET | /api/conversations | List chat threads |
| GET | /api/conversations/:id | Load full chat |
| POST | /api/approval | Get approval queue |
| POST | /api/approval/:id/decide | Approve/reject |
| GET | /api/history | Audit logs |
| POST | /api/auth/login | Authentication |
| GET | /api/health | System status |

See `docs/API_CONTRACTS.md` for full specs.

---

## Cost Estimate (Demo)

- **DynamoDB**: $15-20/month (on-demand)
- **S3**: $0.12/month (5GB)
- **Lambda**: Free tier
- **Bedrock**: $10-30/month (variable usage)
- **API Gateway**: $3.50/month
- **Total**: ~$50-100/month

---

## Multi-Agent Development Model

**Three independent agents work in parallel on separate domains:**

1. **Frontend Agent** (`agent/frontend`)
   - Implements React components
   - Integrates with Lambda API
   - Blocked by: API contracts ✅ (done)

2. **Backend Agent** (`agent/backend`)
   - Builds Lambda functions
   - Integrates with Bedrock agents
   - Blocked by: Bedrock agent IDs (you provide)

3. **Infrastructure Agent** (`agent/infrastructure`)
   - Deploys CloudFormation stacks
   - Manages IAM roles
   - Blocks: Backend (Lambda needs IAM roles)

---

## Next Steps (For You)

1. **Deploy Infrastructure** (`cd infrastructure && ./deploy.sh dev deploy`)
2. **Validate Deployment** (`./validate.sh dev`)
3. **Review Deployment Guide** (`infrastructure/DEPLOYMENT_GUIDE.md`)
4. **Notify backend & frontend teams** they can begin parallel development
5. **Frontend team** starts on `agent/frontend` branch
6. **Backend team** starts on `agent/backend` branch

---

## Support & Questions

- **Architecture questions**: See `docs/ARCHITECTURE.md`
- **API integration**: See `docs/API_CONTRACTS.md`
- **Data structure**: See `docs/DATA_SCHEMA.md`
- **Implementation**: See domain-specific READMEs

---

## License

[TBD]

---

**Project Created**: 2025-01-17
**Infrastructure Complete**: ✅ CloudFormation + Bedrock agents + deployment automation
**Status**: Ready for Backend & Frontend Implementation
**Region**: US-East-1
**VPC**: Already provisioned
**Next Phase**: Parallel agent development on independent branches

