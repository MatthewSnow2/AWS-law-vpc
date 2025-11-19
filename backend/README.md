# Backend - Legal Assistant Lambda Functions

Node.js/TypeScript implementation of AWS Lambda functions for the Legal Assistant platform.

## 📋 Overview

The backend consists of 5 serverless Lambda functions that handle:
- Chat message processing with Bedrock agent integration
- Document upload and storage
- Conversation management
- Workflow status tracking
- Approval queue operations

## 🏗️ Architecture

```
API Gateway → Lambda Functions → AWS Services
                ↓
        ├── Chat Handler → Bedrock Agents → Knowledge Base
        ├── Upload Handler → S3 + DynamoDB
        ├── Workflow Handler → DynamoDB Queries
        ├── Conversation Handler → DynamoDB Queries
        └── Approval Handler → DynamoDB Updates
```

## 📁 Directory Structure

```
backend/
├── src/
│   ├── handlers/              # Lambda function handlers
│   │   ├── chat_handler.ts       # POST /messages
│   │   ├── upload_handler.ts     # POST /upload
│   │   ├── workflow_handler.ts   # GET /workflow/:id
│   │   ├── conversation_handler.ts # GET /conversations
│   │   └── approval_handler.ts   # GET/PUT /approval-queue
│   │
│   ├── lib/                   # Shared libraries
│   │   ├── bedrock.ts            # Bedrock agent integration
│   │   ├── dynamodb.ts           # DynamoDB operations
│   │   ├── s3.ts                 # S3 document storage
│   │   ├── logger.ts             # Structured logging
│   │   └── utils.ts              # Common utilities
│   │
│   └── types/                 # TypeScript type definitions
│       └── index.ts
│
├── dist/                      # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
└── README.md                  # This file
```

## 🚀 Setup & Development

### Prerequisites

- Node.js 18.x+
- npm or yarn
- AWS CLI configured

### Installation

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run tests
npm test

# Format code
npm run format

# Lint code
npm run lint
```

## 🔧 Lambda Functions (5 Handlers)

### 1. Chat Message Handler
**Endpoint**: `POST /messages`

Processes user messages and generates AI responses using Bedrock agents.

- Intent classification (summarize, analyze, draft, review, search, general)
- Dynamic Bedrock agent selection (L1 for basic queries, L2 for complex)
- Citation extraction from knowledge base
- Message history tracking in DynamoDB
- Auto-workflow creation for approval-required operations

### 2. Document Upload Handler
**Endpoint**: `POST /upload`

Handles document uploads with validation and storage.

- File validation (type, size max 50MB)
- S3 upload with encryption
- DynamoDB metadata storage
- Approval queue creation
- MIME type detection

### 3. Workflow Status Handler
**Endpoint**: `GET /workflow/{workflowId}`

Retrieves workflow execution status and history.

- Get workflow state from DynamoDB
- Build execution history from messages
- Return detailed workflow progress

### 4. Conversation List Handler
**Endpoints**:
- `GET /conversations?userId=xxx` - List conversations
- `GET /conversations/{conversationId}` - Get full conversation

Lists user conversations and retrieves full conversation details with messages and documents.

### 5. Approval Queue Handler
**Endpoints**:
- `GET /approval-queue?status=PENDING` - List approval items
- `PUT /approval-queue/{approvalId}` - Make approval decision

Manages approval items with decision tracking.

## 📚 Shared Libraries

### Bedrock Client (`lib/bedrock.ts`)
- Invoke Bedrock agents (L1/L2)
- Query knowledge base
- Extract citations
- Direct Claude invocation

### DynamoDB Client (`lib/dynamodb.ts`)
- CRUD for all 7 tables
- Query operations with GSI
- Batch operations support
- Error handling and logging

### S3 Client (`lib/s3.ts`)
- Document upload/download
- Folder organization
- Metadata retrieval
- Move/delete operations

### Logger (`lib/logger.ts`)
- Structured JSON logging
- Context propagation
- Log level control
- CloudWatch integration

### Utils (`lib/utils.ts`)
- ID generation
- Response formatting
- Input validation
- Workflow classification

## 🔐 Environment Variables

```bash
AWS_REGION=us-east-1
BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
BEDROCK_AGENT_L2_ID=M2UVNPKGGH
BEDROCK_KB_ID=3PNBO55YYV
CONVERSATIONS_TABLE=Conversations-dev
MESSAGES_TABLE=Messages-dev
DOCUMENTS_TABLE=Documents-dev
WORKFLOWS_TABLE=Workflows-dev
APPROVAL_QUEUE_TABLE=ApprovalQueue-dev
DOCUMENTS_BUCKET=aws-law-vpc-documents-dev
LOG_LEVEL=info
```

## 🧪 Testing

```bash
npm test
npm run test:coverage
```

## 📦 Build & Deploy

```bash
# Build TypeScript
npm run build

# Package for Lambda
npm run package

# Deploy via CloudFormation
../infrastructure/deploy.sh dev deploy
```

## 📖 Documentation

See also:
- [Frontend README](../frontend/README.md)
- [API Contracts](../docs/API_CONTRACTS.md)
- [Infrastructure Guide](../infrastructure/DEPLOYMENT_GUIDE.md)
