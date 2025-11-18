# AWS Legal Assistant: Private LLM + RAG Platform

**Status**: 🟢 **Planning Phase Complete - Ready for Multi-Agent Implementation**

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

### **Phase 2: ⏳ Infrastructure Setup (YOUR NEXT STEP)**
- [ ] Create Bedrock Agents (L1, L2) in AWS console
- [ ] Create Bedrock Knowledge Base
- [ ] Deploy CloudFormation stacks
- [ ] Provision DynamoDB tables
- [ ] Set up S3 buckets

### **Phase 3: ⏳ Parallel Development**
- **Frontend Agent**: Build React components
- **Backend Agent**: Build Lambda functions
- **Infrastructure Agent**: Monitor and adjust

### **Phase 4: ⏳ Integration & Launch**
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

### **Prerequisite: Create Bedrock Agents**
You must manually create these in AWS Bedrock console:

1. **Agent L1**: Legal Research & Drafting
   - Model: Claude 3 Opus
   - Knowledge Base: legal-kb-aws-law-vpc
   - Tools: Document search, matter lookup

2. **Agent L2**: Document Operations
   - Model: Claude 3.5 Sonnet
   - Tools: S3 operations, metadata queries

3. **Knowledge Base**: legal-kb-aws-law-vpc
   - Embedding: Titan Embed G1 Text v2
   - Data source: S3 (processed-contracts/*)

### **Then: Deploy Infrastructure**
```bash
cd infrastructure
./scripts/deploy.sh
```

### **Then: Parallel Agent Development**
- Frontend Agent works on `agent/frontend` branch
- Backend Agent works on `agent/backend` branch
- Infrastructure Agent monitors and adjusts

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

1. **Create Bedrock Agents** in AWS console (10-15 minutes)
2. **Set environment variables** with agent IDs
3. **Run infrastructure deployment** (`./scripts/deploy.sh`)
4. **Notify agents** they can begin parallel development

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
**Status**: Ready for Implementation ✅
**Region**: US-East-1
**VPC**: Already provisioned

