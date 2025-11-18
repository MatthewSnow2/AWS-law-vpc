# Data Schema: DynamoDB & S3

**Version**: 1.0
**Created**: 2025-01-17
**Status**: Ready for Infrastructure Agent Implementation

---

## DynamoDB Tables Overview

7 tables total. See detailed specs below.

| Table | PK | SK | Purpose | Records |
|-------|----|----|---------|---------|
| Conversations | conversationId | - | Chat threads | ~50 |
| Messages | conversationId | timestamp#messageId | Individual messages | ~500 |
| Documents | documentId | - | File metadata | ~100 |
| ApprovalQueue | approvalId | - | Items for review | ~20 |
| Workflows | workflowId | - | Execution state | ~100 |
| Users | userId | - | Auth profiles | ~5 |
| AuditLog | matterId#eventDate | timestamp#eventId | Compliance logs | ~5000 |

---

## Conversations Table

**Partition Key**: `conversationId` (string, UUID)
**Indexes**: GSI1 (userId), GSI2 (matterId)
**TTL**: Optional via `expiresAt`

```
{
  conversationId: "conv-123" (PK)
  userId: "user-100" (GSI1 PK)
  matterId: "m-456" (GSI2 PK, optional)
  title: "Client contract review"
  preview: "Review this contract for risks..."
  createdAt: 1705500000 (Unix timestamp)
  updatedAt: 1705586400
  messageCount: 12
  archived: false              // false = hot, true = cold
  tags: ["contract", "urgent"]
}
```

**GSI1** (userId): List user's conversations newest first
**GSI2** (matterId): Find all conversations for a matter

---

## Messages Table

**Partition Key**: `conversationId`
**Sort Key**: `timestamp#messageId`

```
{
  conversationId: "conv-123" (PK)
  timestamp#messageId: "1705500000#msg-789" (SK)
  messageId: "msg-789"
  sender: "user" | "agent"
  text: "Review this contract for risks"
  citations: [
    {
      documentId: "doc-100",
      documentName: "Tennessee_Law.pdf",
      pageNumber: 45,
      relevanceScore: 0.96,
      excerpt: "Clause text..."
    }
  ]
  thinking: "User asked for contract review..."
  workflowId: "wf-100" (optional)
  workflowType: "L2" (optional)
  createdAt: 1705500000
  metadata: { ... }
}
```

---

## Documents Table

**Partition Key**: `documentId`
**Indexes**: GSI1 (matterId), GSI2 (uploadedBy)

```
{
  documentId: "doc-123" (PK)
  fileName: "contract_2025.pdf"
  fileType: "pdf" | "docx"
  s3RawKey: "raw-contracts/2025-01/doc-123-original.pdf"
  s3ProcessedKey: "processed-contracts/2025-01/doc-123-normalized.pdf"
  matterId: "m-456" (GSI1 PK, optional)
  uploadedBy: "user-100" (GSI2 PK)
  uploadedAt: 1705500000
  processingStatus: "pending" | "processing" | "complete" | "failed"
  fileSize: 245000
  pageCount: 12
  extractedText: "Full text of document..."
  indexed: true              // In Bedrock KB?
  indexedAt: 1705501000
  workflowId: "wf-101"
  metadata: { ... }
}
```

---

## ApprovalQueue Table

**Partition Key**: `approvalId`
**Indexes**: GSI1 (status), GSI2 (matterId)

```
{
  approvalId: "appr-200" (PK)
  workflowType: "L1" | "L2" | "L3" | "L4"
  matterId: "m-456" (GSI2 PK, optional)
  conversationId: "conv-123" (optional)
  content: "**Internal Summary**: The contract contains..."
  alternativeVersion: "**Client Summary**: We've reviewed..." (L3 only)
  citations: [ ... ]
  createdAt: 1705500000
  createdBy: "user-100"
  status: "pending" | "approved" | "rejected" | "sent" (GSI1 PK)
  reviewer: "user-101" (optional)
  reviewedAt: 1705586400 (optional)
  decision: "approve" | "reject" (optional)
  edits: "Modified text from attorney..." (optional)
  comments: "Looks good, send to client"
  nextAction: "send_to_client" | "resend_to_agent" | "archive"
  metadata: { ... }
}
```

---

## Workflows Table

**Partition Key**: `workflowId`
**Indexes**: GSI1 (conversationId), GSI2 (status)

```
{
  workflowId: "wf-100" (PK)
  workflowType: "L1" | "L2" | "L3" | "L4"
  status: "running" | "complete" | "failed" (GSI2 PK)
  matterId: "m-456" (optional)
  conversationId: "conv-123" (GSI1 PK)
  documentId: "doc-123" (optional)
  input: {
    action: "review",
    instructions: "Identify key risk areas..."
  }
  output: {
    summary: "Found 3 high-risk clauses...",
    risks: [ ... ]
  }
  progress: 75               // 0-100
  stages: [
    {
      stage: "analysis",
      status: "complete" | "running" | "pending",
      message: "Analyzing contract risks...",
      type: "info" | "success" | "warning" | "error",
      timestamp: 1705500000,
      details: { ... }
    }
  ]
  startedAt: 1705500000
  completedAt: 1705501000 (optional)
  error: "Bedrock call timeout" (optional)
  agentOutputs: {
    "agent-l1": { ... }
  }
  metadata: { ... }
}
```

---

## Users Table

**Partition Key**: `userId`
**Indexes**: GSI1 (email)

```
{
  userId: "user-100" (PK)
  email: "attorney@law-firm.com" (GSI1 PK, unique)
  passwordHash: "$2b$10$..." (bcrypt, never plaintext!)
  name: "John Doe"
  role: "attorney" | "admin"
  createdAt: 1705500000
  lastLogin: 1705586400
  active: true
  twoFactorEnabled: false
  preferences: {
    theme: "light" | "dark",
    notifications: true
  }
}
```

---

## AuditLog Table

**Partition Key**: `matterId#eventDate` (e.g., "m-123#2025-01-15")
**Sort Key**: `timestamp#eventId`

```
{
  matterId#eventDate: "m-123#2025-01-15" (PK)
  timestamp#eventId: "1705500000#evt-999" (SK)
  eventId: "evt-999"
  matterId: "m-123" (optional)
  eventType: "message" | "approval" | "workflow" | "upload" | "login" (GSI1 PK)
  user: "user-100"
  action: "Uploaded contract_2025.pdf"
  details: { ... }
  ipAddress: "192.168.1.100"
  timestamp: 1705500000
}
```

**GSI1** (eventType): Filter logs by event type

---

## S3 Bucket Structure

**Bucket**: `aws-law-vpc-legal-documents`

```
raw-contracts/
├── 2025-01/
│   ├── doc-123-original.pdf
│   ├── doc-124-original.docx
│   └── metadata-doc-123.json
├── 2025-02/
└── archive/

processed-contracts/
├── 2025-01/
│   ├── doc-123-normalized.pdf
│   ├── doc-123-extracted-text.txt
│   └── doc-123-metadata.json
└── archive/

kb-ingestion/
├── queue/                    (Waiting to index)
├── processed/                (Already indexed)
└── failed/                   (Failed indexing)

transcripts/
├── 2025-01/
│   └── conv-123-export.json
└── archive/

approval-drafts/
├── pending/
├── approved/
└── rejected/

exports/
├── matter-summaries/
└── reports/

archive/
├── cold-storage/
└── backups/
```

---

## DynamoDB Capacity (Demo)

| Table | RCU | WCU | Reasoning |
|-------|-----|-----|-----------|
| Conversations | 5 | 2 | Mostly reads |
| Messages | 10 | 10 | Heavy reads, writes on new message |
| Documents | 5 | 5 | Moderate |
| ApprovalQueue | 5 | 5 | Moderate |
| Workflows | 10 | 5 | Heavy reads (polling) |
| Users | 2 | 2 | Low volume |
| AuditLog | 5 | 10 | Heavy writes |
| **TOTAL** | **42** | **39** | On-Demand: ~$15-20/month |

**Recommendation**: Use **On-Demand** billing during demo, switch to **Provisioned** after launch.

---

## Data Retention Policy

**Hot Storage (0-1 year)**:
- Full DynamoDB access
- S3 STANDARD tier
- Real-time queries

**Cold Storage (1-7 years)**:
- DynamoDB: Records deleted, but exports kept in S3
- S3: Transitioned to GLACIER
- Archive queries: Manual via Lambda

**Archive Strategy**:
1. Daily Lambda job checks for 365-day-old records
2. Export to JSON, compress with gzip
3. Upload to `s3://aws-law-vpc-legal-documents/archive/`
4. Delete from DynamoDB
5. Notify attorney before deletion

**S3 Lifecycle Policy**:
```json
{
  "Rules": [
    {
      "Id": "ArchiveOldFiles",
      "Status": "Enabled",
      "Prefix": "raw-contracts/",
      "Transitions": [
        {
          "Days": 30,
          "StorageClass": "STANDARD_IA"
        },
        {
          "Days": 365,
          "StorageClass": "GLACIER"
        }
      ]
    }
  ]
}
```

---

## Access Patterns

**Pattern 1**: Get user's conversations
```
Query: Conversations GSI1
Where: userId = "user-123"
Sort: updatedAt DESC
```

**Pattern 2**: Get messages in conversation
```
Query: Messages
Where: conversationId = "conv-456"
Sort: timestamp ASC
```

**Pattern 3**: Get pending approvals
```
Query: ApprovalQueue GSI1
Where: status = "pending"
Sort: createdAt DESC
```

**Pattern 4**: Get workflow progress
```
Query: Workflows
Where: workflowId = "wf-100"
```

**Pattern 5**: Audit log by matter & date
```
Query: AuditLog
Where: matterId#eventDate = "m-123#2025-01-15"
Sort: timestamp DESC
```

---

## Bedrock Knowledge Base

**Name**: `legal-kb-aws-law-vpc`

**Data Source**: S3 prefix `processed-contracts/`
**Embedding Model**: Amazon Titan Embed G1 Text v1.3
**Vector Dimension**: 1536
**Max Token Input**: 8000

**Indexing Strategy**:
- New documents indexed automatically
- Titan generates embeddings
- Stored in Aurora PostgreSQL (pgvector)
- Searchable via Bedrock API

---

## File Naming Convention

Consistency across S3 and DynamoDB:

```
Documents:     doc-<uuid>[-variant].ext
               doc-123-original.pdf
               doc-123-normalized.pdf

Conversations: conv-<uuid>
               conv-456

Messages:      msg-<uuid>
               msg-789

Workflows:     wf-<uuid>
               wf-100

Approvals:     appr-<uuid>
               appr-200

Matters:       m-<uuid>
               m-300

Users:         user-<uuid>
               user-400
```

---

## Example: Complete Data Flow for Workflow L2

```
User uploads contract "client_agreement.pdf"
  ↓
Lambda creates document entry:
  documentId: "doc-123"
  s3RawKey: "raw-contracts/2025-01/doc-123-original.pdf"
  ↓
Step Function L1 starts:
  workflowId: "wf-101"
  status: "running"
  ↓
Format normalized, stored:
  s3ProcessedKey: "processed-contracts/2025-01/doc-123-normalized.pdf"
  ↓
Indexed to Bedrock KB:
  indexed: true
  indexedAt: <timestamp>
  ↓
Agent L1 analyzes, returns risks:
  workflowId: "wf-101"
  status: "complete"
  output: { risks: [...] }
  ↓
Result stored in ApprovalQueue:
  approvalId: "appr-200"
  status: "pending"
  ↓
Message added to conversation:
  messageId: "msg-789"
  citations: [{ documentId: "doc-123", ... }]
  ↓
Audit log entry created:
  eventType: "workflow"
  action: "Workflow L1 completed"
```

---

**Version**: 1.0
**Last Updated**: 2025-01-17
**Ready for Provisioning**: ✅ YES
