/**
 * Frontend TypeScript types
 */

// ============================================================================
// API Types (matching backend)
// ============================================================================

export interface ChatMessage {
  conversationId: string;
  userId: string;
  matterId?: string;
  messageContent: string;
  intent?: "summarize" | "analyze" | "draft" | "review" | "search" | "general";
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
}

export interface ApprovalItem {
  approvalId: string;
  workflowId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "REQUIRES_REVISION";
  contentType: string;
  preview?: string;
  createdAt: string;
  decidedAt?: string;
  decisionComments?: string;
}

// ============================================================================
// UI Component Types
// ============================================================================

export interface ChatInputProps {
  onSend: (message: string) => void;
  loading: boolean;
}

export interface MessageBubbleProps {
  message: Message;
  isUser: boolean;
}

export interface CitationSidebarProps {
  citations: Citation[];
  documents: DocumentMetadata[];
}

export interface ConversationSidebarProps {
  conversations: Conversation[];
  activeConversation?: string;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
}

export interface FileUploadProps {
  onUpload: (file: File) => void;
  loading: boolean;
}

export interface ApprovalQueueProps {
  items: ApprovalItem[];
  onApprove: (id: string, comments?: string) => void;
  onReject: (id: string, comments?: string) => void;
  onRevision: (id: string, request: string) => void;
}

// ============================================================================
// Hook Types
// ============================================================================

export interface UseApiOptions {
  apiUrl?: string;
  timeout?: number;
}

export interface ApiError {
  statusCode: number;
  error: string;
  errorCode: string;
  details?: string;
}

// ============================================================================
// Store Types
// ============================================================================

export interface ChatState {
  conversations: Conversation[];
  activeConversation: ConversationDetails | null;
  messages: Message[];
  isLoading: boolean;
  error: string | null;

  // Actions
  startConversation: (title: string, matterId?: string) => Promise<void>;
  loadConversation: (conversationId: string) => Promise<void>;
  sendMessage: (content: string, intent?: string) => Promise<void>;
  uploadDocument: (file: File, matterId: string) => Promise<void>;
  clearError: () => void;
}

export interface ApprovalState {
  items: ApprovalItem[];
  isLoading: boolean;
  error: string | null;

  // Actions
  loadApprovals: () => Promise<void>;
  approveItem: (id: string, comments?: string) => Promise<void>;
  rejectItem: (id: string, comments?: string) => Promise<void>;
  requestRevision: (id: string, request: string) => Promise<void>;
  clearError: () => void;
}

// ============================================================================
// UI State Types
// ============================================================================

export interface UIState {
  sidebarOpen: boolean;
  approvalsVisible: boolean;
  citationsVisible: boolean;

  // Actions
  toggleSidebar: () => void;
  toggleApprovals: () => void;
  toggleCitations: () => void;
}
