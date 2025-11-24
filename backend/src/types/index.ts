/**
 * TypeScript type definitions for Legal Assistant
 */

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface ChatMessage {
  conversationId: string;
  userId: string;
  matterId?: string;
  messageContent: string;
  intent?: "summarize" | "analyze" | "draft" | "review" | "search" | "general";
  timestamp?: string;
  [key: string]: unknown;
}

export interface ChatResponse {
  messageId: string;
  conversationId: string;
  response: string;
  citations?: Citation[];
  workflowId?: string;
  workflowType?: "L1" | "L2" | "L3" | "L4";
  requiresApproval?: boolean;
  timestamp: string;
}

export interface Citation {
  documentId: string;
  documentName: string;
  pageNumber?: number;
  excerpt: string;
  confidence: number;
}

export interface DocumentUpload {
  conversationId: string;
  matterId: string;
  fileName: string;
  fileContent: string | Buffer;
  documentType?: "contract" | "agreement" | "brief" | "memo" | "other";
  [key: string]: unknown;
}

export interface UploadResponse {
  uploadId: string;
  documentId: string;
  s3Uri: string;
  fileName: string;
  status: "processing" | "ready";
  indexingWorkflowId?: string;
}

export interface Conversation {
  conversationId: string;
  userId: string;
  matterId?: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage?: string;
}

export interface ConversationDetails extends Conversation {
  messages: Message[];
  documents: DocumentMetadata[];
}

export interface Message {
  conversationId: string;
  messageId: string;
  timestamp: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  workflowId?: string;
}

export interface DocumentMetadata {
  documentId: string;
  matterId: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string;
  s3Uri: string;
  documentType: string;
  status: "processing" | "indexed" | "error";
  pageCount?: number;
  fileSize: number;
}

export interface WorkflowExecution {
  workflowId: string;
  conversationId: string;
  workflowType: "L1" | "L2" | "L3" | "L4";
  status: "RUNNING" | "COMPLETED" | "FAILED";
  startedAt: string;
  completedAt?: string;
  result?: string;
  errorMessage?: string;
  executionHistory: ExecutionStep[];
}

export interface ExecutionStep {
  timestamp: string;
  state: string;
  status: "ENTERED" | "SUCCEEDED" | "FAILED" | "TIMED_OUT";
  output?: unknown;
  errorMessage?: string;
}

export interface ApprovalItem {
  approvalId: string;
  workflowId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REQUIRES_REVISION";
  contentType: string;
  content?: string;
  createdAt: string;
  decidedAt?: string;
  decisionComments?: string;
  revisionRequest?: string;
}

// ============================================================================
// Lambda Event Types
// ============================================================================

export interface LambdaProxyEvent {
  resource: string;
  path: string;
  httpMethod: string;
  headers: Record<string, string | undefined>;
  multiValueHeaders?: Record<string, string[] | undefined>;
  queryStringParameters?: Record<string, string | undefined>;
  multiValueQueryStringParameters?: Record<string, string[] | undefined>;
  pathParameters?: Record<string, string | undefined>;
  stageVariables?: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded: boolean;
  requestContext: {
    resourceId: string;
    requestTime: string;
    path: string;
    httpMethod: string;
    sourceIp: string;
    protocol: string;
    requestTimeEpoch: number;
    identity: {
      userAgent?: string;
      sourceIp: string;
    };
  };
}

export interface LambdaProxyResponse {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
  isBase64Encoded?: boolean;
}

// ============================================================================
// Bedrock Types
// ============================================================================

export interface BedrockInvokeRequest {
  agentId: string;
  sessionId: string;
  userInput: string;
  systemPrompt?: string;
}

export interface BedrockInvokeResponse {
  response: string;
  citations?: Citation[];
  stopReason?: string;
}

export interface KnowledgeBaseQuery {
  query: string;
  numberOfResults?: number;
}

export interface KnowledgeBaseResult {
  documentId: string;
  content: string;
  location: {
    document: {
      documentId: string;
      name: string;
    };
    pageNumber?: number;
  };
  score: number;
}

// ============================================================================
// DynamoDB Types
// ============================================================================

export interface DynamoDBItem {
  [key: string]: unknown;
}

export interface QueryOptions {
  limit?: number;
  lastEvaluatedKey?: DynamoDBItem;
  sortAscending?: boolean;
}

// ============================================================================
// Workflow Types
// ============================================================================

export interface WorkflowInput {
  conversationId: string;
  userId: string;
  messageContent: string;
  intent: string;
  matterId?: string;
}

export interface WorkflowContext {
  workflowId: string;
  workflowType: "L1" | "L2" | "L3" | "L4";
  startedAt: string;
  userId: string;
  conversationId: string;
  matterId?: string;
  messageContent: string;
}

// ============================================================================
// Error Types
// ============================================================================

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public errorCode: string = "INTERNAL_ERROR"
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class BedrockError extends Error {
  constructor(public originalError: unknown, public agentId?: string) {
    super(`Bedrock error for agent ${agentId}: ${String(originalError)}`);
    this.name = "BedrockError";
  }
}

export class DynamoDBError extends Error {
  constructor(
    public tableName: string,
    public originalError: unknown
  ) {
    super(`DynamoDB error on table ${tableName}: ${String(originalError)}`);
    this.name = "DynamoDBError";
  }
}

export class S3Error extends Error {
  constructor(
    public bucket: string,
    public originalError: unknown
  ) {
    super(`S3 error on bucket ${bucket}: ${String(originalError)}`);
    this.name = "S3Error";
  }
}
