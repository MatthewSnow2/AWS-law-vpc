# API Contracts: Frontend ↔ Backend

**Version**: 1.0
**Created**: 2025-01-17
**Status**: Finalized - Ready for Implementation

---

## Overview

This document specifies the exact request/response contracts between the React frontend and Lambda backend. All 10 endpoints defined here.

**Base URL**: `https://api.aws-law-vpc.internal/api`
**Authentication**: JWT token in `Authorization: Bearer {token}` header
**Content-Type**: `application/json`

---

## 1. POST /api/messages

**Purpose**: User sends message; Lambda processes and may trigger workflows

### Request
```typescript
{
  conversationId: string;      // UUID of chat thread
  message: string;             // User's text input (max 5000 chars)
  matterId?: string;           // Optional: if chat is matter-specific
  fileIds?: string[];          // Optional: IDs of attached files
}
```

### Response (202 Accepted)
```typescript
{
  status: "processing" | "complete";
  messageId: string;           // UUID for this message
  workflowId?: string;         // If workflow triggered (e.g., L2, L3, L4)
  response?: string;           // Agent response (if immediate)
  citations?: Citation[];      // References to documents
  thinking?: string;           // System thinking indicator
  error?: string;              // If error occurred
}

interface Citation {
  documentId: string;
  documentName: string;
  pageNumber?: number;
  relevanceScore: number;      // 0-1
  excerpt?: string;
}
```

### Examples

**User asks a simple question (immediate response)**:
```json
REQUEST:
{
  "conversationId": "conv-123",
  "message": "What is promissory estoppel?",
  "matterId": "m-456"
}

RESPONSE (200):
{
  "status": "complete",
  "messageId": "msg-789",
  "response": "Promissory estoppel is a legal doctrine that...",
  "citations": [
    {
      "documentId": "doc-100",
      "documentName": "Tennessee_Contract_Law.pdf",
      "pageNumber": 45,
      "relevanceScore": 0.96,
      "excerpt": "Promissory estoppel requires four elements..."
    }
  ],
  "thinking": "User asked about promissory estoppel. Found 3 relevant legal documents..."
}
```

**User requests contract review (async, triggers Workflow L2)**:
```json
REQUEST:
{
  "conversationId": "conv-123",
  "message": "Review this contract for risks",
  "fileIds": ["doc-789"]
}

RESPONSE (202):
{
  "status": "processing",
  "messageId": "msg-790",
  "workflowId": "wf-100",
  "thinking": "Triggering Workflow L2 for contract review..."
}
```

---

## 2. POST /api/upload

**Purpose**: User uploads PDF/Word document for analysis

### Request (multipart/form-data)
```typescript
{
  file: File;                  // PDF or .docx (max 50MB)
  matterId?: string;           // Optional: associate with matter
  documentType?: "contract" | "brief" | "memo" | "other";
}
```

### Response (201 Created)
```typescript
{
  fileId: string;              // UUID assigned
  fileName: string;
  fileSize: number;            // Bytes
  status: "uploaded" | "processing";  // Immediately uploaded
  workflowId: string;          // Workflow L1 initiated
  estimatedProcessingTime: number;    // Seconds until indexed
  message: string;             // "Contract uploaded and queued for analysis"
  error?: string;
}
```

### Example
```json
REQUEST:
POST /api/upload
Content-Type: multipart/form-data

file=<binary_pdf>
matterId=m-456
documentType=contract

RESPONSE (201):
{
  "fileId": "doc-999",
  "fileName": "client_agreement_2025.pdf",
  "fileSize": 245000,
  "status": "processing",
  "workflowId": "wf-101",
  "estimatedProcessingTime": 45,
  "message": "Contract uploaded. Analysis will complete in ~45 seconds."
}
```

---

## 3. GET /api/workflow/:workflowId

**Purpose**: Poll for workflow progress; frontend shows updates in chat in real-time

### Request
```
GET /api/workflow/wf-100
Authorization: Bearer {token}
```

### Response (200 OK)
```typescript
{
  workflowId: string;
  status: "running" | "complete" | "failed";
  progress: number;            // 0-100
  currentStage: string;        // "intake" | "analysis" | "review" | etc.
  messages: WorkflowMessage[]; // Updates to show in chat UI
  result?: {
    summary: string;
    data: any;
  };
  error?: string;
}

interface WorkflowMessage {
  timestamp: string;           // ISO 8601
  stage: string;
  message: string;             // Narrative for UI display
  type: "info" | "success" | "warning" | "error";
  duration?: number;           // Milliseconds for this stage
}
```

### Example (Workflow L1 - Contract Intake in Progress)
```json
RESPONSE (200):
{
  "workflowId": "wf-101",
  "status": "running",
  "progress": 60,
  "currentStage": "analysis",
  "messages": [
    {
      "timestamp": "2025-01-17T10:00:00Z",
      "stage": "upload",
      "message": "Contract received and stored in S3",
      "type": "success",
      "duration": 2000
    },
    {
      "timestamp": "2025-01-17T10:00:02Z",
      "stage": "normalize",
      "message": "Normalizing PDF format...",
      "type": "info",
      "duration": 3000
    },
    {
      "timestamp": "2025-01-17T10:00:05Z",
      "stage": "indexing",
      "message": "Indexing to knowledge base with Titan embeddings...",
      "type": "info"
    },
    {
      "timestamp": "2025-01-17T10:00:10Z",
      "stage": "analysis",
      "message": "Analyzing contract with Agent L1...",
      "type": "info"
    }
  ]
}
```

---

## 4. GET /api/conversations

**Purpose**: Fetch chat history list for sidebar

### Request
```
GET /api/conversations?limit=20&offset=0&searchQuery=contract
Authorization: Bearer {token}
```

### Response (200 OK)
```typescript
{
  conversations: Conversation[];
  total: number;              // Total conversations for user
  limit: number;
  offset: number;
}

interface Conversation {
  conversationId: string;
  title: string;              // Auto-generated from first message
  preview: string;            // First 100 chars of first message
  createdAt: string;          // ISO 8601
  updatedAt: string;
  matterId?: string;
  messageCount: number;
  lastMessage?: string;
}
```

### Example
```json
RESPONSE (200):
{
  "conversations": [
    {
      "conversationId": "conv-123",
      "title": "Client contract review",
      "preview": "Review this contract for risks...",
      "createdAt": "2025-01-15T14:00:00Z",
      "updatedAt": "2025-01-17T10:00:00Z",
      "matterId": "m-456",
      "messageCount": 12,
      "lastMessage": "Thanks for the analysis!"
    },
    {
      "conversationId": "conv-124",
      "title": "Legal questions",
      "preview": "What is promissory estoppel?...",
      "createdAt": "2025-01-10T09:00:00Z",
      "updatedAt": "2025-01-10T09:30:00Z",
      "messageCount": 5
    }
  ],
  "total": 47,
  "limit": 20,
  "offset": 0
}
```

---

## 5. GET /api/conversations/:conversationId

**Purpose**: Load full chat thread

### Request
```
GET /api/conversations/conv-123
Authorization: Bearer {token}
```

### Response (200 OK)
```typescript
{
  conversationId: string;
  messages: ChatMessage[];
  metadata: {
    createdAt: string;
    updatedAt: string;
    matterId?: string;
    title: string;
  }
}

interface ChatMessage {
  messageId: string;
  conversationId: string;
  sender: "user" | "agent";
  text: string;
  citations?: Citation[];
  thinking?: string;
  createdAt: string;          // ISO 8601
  metadata?: {
    workflowId?: string;
    workflowType?: "L1" | "L2" | "L3" | "L4";
  }
}
```

---

## 6. POST /api/approval

**Purpose**: Get items in approval queue

### Request
```typescript
{
  status?: "pending" | "approved" | "rejected";
  limit?: number;
  offset?: number;
  matterId?: string;          // Optional filter
}
```

### Response (200 OK)
```typescript
{
  items: ApprovalItem[];
  total: number;
  limit: number;
  offset: number;
}

interface ApprovalItem {
  approvalId: string;
  workflowType: "L1" | "L2" | "L3" | "L4";
  matterId?: string;
  content: string;            // Draft text to review
  alternativeVersion?: string; // For L3 (internal vs client)
  citations?: Citation[];
  createdAt: string;
  createdBy: string;          // Who submitted for approval
  status: "pending" | "approved" | "rejected";
  reviewer?: string;
  reviewedAt?: string;
}
```

### Example
```json
RESPONSE (200):
{
  "items": [
    {
      "approvalId": "appr-200",
      "workflowType": "L3",
      "matterId": "m-456",
      "content": "**Internal Summary**: The contract contains risks in...",
      "alternativeVersion": "**Client Summary**: We've reviewed your agreement and...",
      "citations": [...],
      "createdAt": "2025-01-17T09:00:00Z",
      "createdBy": "user-100",
      "status": "pending",
      "reviewer": null
    }
  ],
  "total": 5,
  "limit": 20,
  "offset": 0
}
```

---

## 7. POST /api/approval/:approvalId/decide

**Purpose**: Attorney approves or rejects draft

### Request
```typescript
{
  decision: "approve" | "reject";
  edits?: string;              // Modified text if attorney edited
  comments?: string;           // Reason for decision
}
```

### Response (200 OK)
```typescript
{
  approvalId: string;
  status: "approved" | "rejected";
  nextAction?: string;        // "send_to_client" | "archive" | etc.
  message: string;            // Confirmation message
  error?: string;
}
```

### Example
```json
REQUEST:
POST /api/approval/appr-200/decide
{
  "decision": "approve",
  "comments": "Looks good. Send to client."
}

RESPONSE (200):
{
  "approvalId": "appr-200",
  "status": "approved",
  "nextAction": "send_to_client",
  "message": "Approval recorded. Client summary will be sent."
}
```

---

## 8. GET /api/history

**Purpose**: Searchable audit logs

### Request
```
GET /api/history?matterId=m-123&type=approval&startDate=2025-01-01&endDate=2025-01-31
Authorization: Bearer {token}
```

### Response (200 OK)
```typescript
{
  entries: HistoryEntry[];
  total: number;
  filters: {
    matterId?: string;
    eventType?: string;
    startDate?: string;
    endDate?: string;
  }
}

interface HistoryEntry {
  entryId: string;
  timestamp: string;          // ISO 8601
  eventType: "message" | "approval" | "workflow" | "upload" | "login";
  matterId?: string;
  user: string;
  action: string;             // Narrative: "Uploaded contract_2025.pdf"
  details?: any;
}
```

---

## 9. POST /api/auth/login

**Purpose**: Authenticate user

### Request
```typescript
{
  email: string;
  password: string;
}
```

### Response (200 OK)
```typescript
{
  success: boolean;
  token: string;              // JWT token (valid 24 hours)
  user: {
    userId: string;
    email: string;
    name: string;
    role: "attorney" | "admin";
  };
  expiresIn: number;          // Seconds (86400 = 24 hours)
}
```

### Response (401 Unauthorized)
```typescript
{
  success: false;
  error: "Invalid email or password";
}
```

---

## 10. GET /api/health

**Purpose**: System health check

### Request
```
GET /api/health
```

### Response (200 OK)
```typescript
{
  status: "ok" | "degraded" | "down";
  timestamp: string;
  services: {
    bedrock: "ok" | "error";
    s3: "ok" | "error";
    dynamodb: "ok" | "error";
    knowledge_base: "ok" | "error";
  };
  message?: string;
}
```

---

## Error Response Format (All Endpoints)

**Status Code**: 400, 401, 403, 404, 500, 503

```typescript
{
  error: true;
  code: string;               // "INVALID_FILE" | "BEDROCK_ERROR" | etc.
  message: string;            // Human-readable
  details?: {
    field?: string;           // Which field had error
    value?: string;           // What was sent
  };
  requestId: string;          // For support reference
  timestamp: string;          // ISO 8601
}
```

### Example (400 Bad Request)
```json
{
  "error": true,
  "code": "INVALID_FILE",
  "message": "File must be PDF or DOCX",
  "details": {
    "field": "file",
    "value": "contract.txt"
  },
  "requestId": "req-abc123xyz",
  "timestamp": "2025-01-17T10:00:00Z"
}
```

---

## HTTP Status Codes Reference

| Code | Scenario |
|------|----------|
| 200 OK | Request successful, response body contains data |
| 201 Created | Resource created (e.g., file uploaded) |
| 202 Accepted | Request accepted, async processing (workflow) |
| 400 Bad Request | Invalid parameters or malformed request |
| 401 Unauthorized | Missing or invalid JWT token |
| 403 Forbidden | User lacks permission |
| 404 Not Found | Resource doesn't exist |
| 500 Server Error | Lambda/backend error |
| 503 Service Unavailable | AWS service down |

---

## Authentication

**All endpoints except `/api/auth/login` and `/api/health` require JWT in header:**

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**JWT claims:**
```json
{
  "sub": "user-123",
  "email": "attorney@law-firm.com",
  "role": "attorney",
  "iat": 1705500000,
  "exp": 1705586400
}
```

---

## Rate Limiting

**Limits per user (roadmap)**:
- 100 requests/minute for read operations
- 20 requests/minute for write operations
- 5 concurrent file uploads

---

## Pagination

**Endpoints with pagination** (`/api/conversations`, `/api/approval`, `/api/history`):
- `limit`: 1-100 (default 20)
- `offset`: 0+
- Response includes `total` for client-side pagination

---

## Async Workflow Pattern

**For long-running operations** (file upload, contract review):

1. **Initial request** → Returns `202 Accepted` with `workflowId`
2. **Frontend polls** `GET /api/workflow/:workflowId` every 2 seconds
3. **When complete** → Status changes to `"complete"`, response included
4. **Frontend displays** updates in chat as they stream in

---

**Version**: 1.0
**Last Updated**: 2025-01-17
**Ready for Backend Implementation**: ✅ YES
