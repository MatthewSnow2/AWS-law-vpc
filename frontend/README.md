# Frontend - Legal Assistant React Application

React 18 + TypeScript frontend for the Legal Assistant platform, mimicking Claude.ai interface.

## 📋 Overview

Modern, responsive web interface for legal professionals to:
- Chat with AI-powered legal assistant
- Upload and manage legal documents
- View conversation history
- Review and approve generated content
- Track workflow progress

## 🏗️ Architecture

```
React (UI Layer)
    ↓
Zustand (State Management)
    ↓
useApi Hook (API Integration)
    ↓
Axios (HTTP Client)
    ↓
REST API (Lambda Functions)
```

## 📁 Directory Structure

```
frontend/
├── src/
│   ├── components/            # React components
│   │   ├── ChatInterface.tsx   # Main chat container
│   │   ├── ChatInput.tsx       # Message input field
│   │   ├── MessageBubble.tsx   # Message display
│   │   ├── FileUpload.tsx      # Document upload
│   │   ├── ConversationSidebar.tsx # Conversation list
│   │   ├── CitationsSidebar.tsx    # Citations display
│   │   └── ApprovalQueue.tsx   # Approval items
│   │
│   ├── hooks/                 # Custom React hooks
│   │   └── useApi.ts          # API integration
│   │
│   ├── stores/                # Zustand state stores
│   │   ├── chatStore.ts       # Chat state management
│   │   ├── approvalStore.ts   # Approval state
│   │   └── uiStore.ts         # UI state (sidebar, panels)
│   │
│   ├── types/                 # TypeScript types
│   │   └── index.ts
│   │
│   ├── utils/                 # Utility functions
│   │   ├── format.ts          # Formatting utilities
│   │   └── validation.ts      # Input validation
│   │
│   ├── App.tsx                # Main app component
│   ├── main.tsx               # React entry point
│   └── index.css              # Global styles
│
├── index.html                 # HTML template
├── vite.config.ts             # Vite configuration
├── tsconfig.json              # TypeScript configuration
├── package.json
└── README.md                  # This file
```

## 🚀 Setup & Development

### Prerequisites

- Node.js 18.x+
- npm or yarn
- Running backend Lambda functions

### Installation

```bash
# Install dependencies
npm install

# Set environment variables
export VITE_API_URL=https://your-api-endpoint.com

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🧩 Core Components

### ChatInterface
Main chat container with message history and input area.

- Auto-scrolls to latest messages
- Loads conversation history
- Handles document uploads
- Displays citations

### ChatInput
Message input with intent classification.

- 6 intent types: general, summarize, analyze, draft, review, search
- Enter to send, Shift+Enter for newline
- Auto-disabled during API calls

### MessageBubble
Individual message display with citations.

- Different styling for user vs assistant
- Citation display with document links
- Timestamp and workflow tracking
- Markdown support (expandable)

### FileUpload
Drag-and-drop document upload.

- Drag and drop support
- File validation (type, size)
- Progress indication
- Error handling

### ConversationSidebar
List of user conversations.

- Load previous conversations
- Create new conversation
- Show last message preview
- Pagination support

### CitationsSidebar
Display of cited documents.

- List of sources
- Direct links to documents
- Confidence scores
- Page number references

### ApprovalQueue
Manage approval items.

- List pending approvals
- Approve/reject decisions
- Add comments
- Request revisions

## 🎣 Custom Hooks

### useApi
API integration hook with methods for:
- `sendMessage()` - Send chat message
- `uploadDocument()` - Upload file
- `getConversations()` - List conversations
- `getConversationDetails()` - Get full conversation
- `getWorkflowStatus()` - Check workflow progress
- `getApprovalQueue()` - List approvals
- `approveItem()` - Make approval decision

```typescript
const api = useApi();

const response = await api.sendMessage(
  conversationId,
  userId,
  messageContent,
  intent
);
```

## 🏪 State Management (Zustand)

### Chat Store
```typescript
// Actions
startConversation(title, matterId?)
loadConversation(conversationId)
sendMessage(content, intent?)
uploadDocument(file, matterId)
clearError()

// Selectors
useChatMessages() - Get messages
useActiveConversation() - Get active conversation
useChatLoading() - Get loading state
useChatError() - Get error state
```

### Approval Store
```typescript
// Actions
loadApprovals()
approveItem(id, comments?)
rejectItem(id, comments?)
requestRevision(id, request)
clearError()
```

### UI Store
```typescript
// Actions
toggleSidebar()
toggleApprovals()
toggleCitations()
```

## 🔐 Environment Variables

```bash
# API Configuration
VITE_API_URL=https://your-api-endpoint.com

# Optional
VITE_API_TIMEOUT=30000          # Request timeout in ms
VITE_LOG_LEVEL=info             # debug, info, warn, error
```

## 🧪 Development Workflow

### Hot Module Reloading
Vite provides instant HMR for development.

```bash
npm run dev
# Navigate to http://localhost:3000
# Changes auto-reload
```

### Type Checking
```bash
npm run type-check
```

### Linting & Formatting
```bash
npm run lint
npm run format
```

## 📦 Production Build

```bash
# Build optimized production bundle
npm run build

# Creates dist/ with:
# - Minified JS and CSS
# - Source maps for debugging
# - Optimized images
# - Index.html with assets
```

## 🔄 Integration with Backend

### API Endpoints Used

```
POST /messages              - Send message
POST /upload               - Upload document
GET  /conversations        - List conversations
GET  /conversations/{id}   - Get conversation details
GET  /workflow/{id}        - Get workflow status
GET  /approval-queue       - List approvals
PUT  /approval-queue/{id}  - Make approval decision
```

### Error Handling

All API calls include error handling:

```typescript
try {
  const response = await api.sendMessage(...);
} catch (error) {
  // Error is of type ApiError
  console.error(error.errorCode);  // "BEDROCK_ERROR", "TIMEOUT", etc.
  console.error(error.error);      // User-friendly message
}
```

## 🎨 Styling

Uses Tailwind CSS for utility-first styling.

### Configuration
- `tailwind.config.js` - Tailwind customization
- `postcss.config.js` - PostCSS plugins

### Color Scheme
- Primary: Blue (#2563EB)
- Secondary: Gray (#6B7280)
- Success: Green (#10B981)
- Error: Red (#EF4444)
- Accent: Indigo (#4F46E5)

## 🚀 Performance Tips

1. **Component Memoization**: Use React.memo for expensive components
2. **Lazy Loading**: Code-split routes with React.lazy
3. **Image Optimization**: Use Vite's image optimization
4. **Bundle Size**: Monitor with `npm run build`
5. **Caching**: API responses cached at Zustand level

## 🐛 Troubleshooting

### API Connection Issues

```
Error: Cannot fetch from API_URL
```

Solution: Verify VITE_API_URL is set correctly:
```bash
export VITE_API_URL=https://your-actual-api-endpoint.com
npm run dev
```

### CORS Errors

Ensure backend API Gateway has CORS enabled (configured in Lambda handlers).

### State Not Persisting

Zustand store is in-memory. Use localStorage for persistence:

```typescript
// In store initialization
const store = create(
  persist(
    (set) => ({ ... }),
    { name: "chat-store" }
  )
);
```

## 📖 Related Documentation

- [Backend README](../backend/README.md)
- [API Contracts](../docs/API_CONTRACTS.md)
- [Infrastructure Guide](../infrastructure/DEPLOYMENT_GUIDE.md)
- [Data Schema](../docs/DATA_SCHEMA.md)

## 🔗 Resources

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [Tailwind CSS](https://tailwindcss.com)
- [Vite Guide](https://vitejs.dev)

## 🤝 Contributing

When adding new components:
1. Create component in `src/components/`
2. Add TypeScript types to `src/types/`
3. Use Tailwind for styling
4. Export from component's index if creating a directory
5. Update parent component imports

## 📝 Git Workflow

Frontend development happens on `agent/frontend` branch:

```bash
git checkout agent/frontend
# Make changes
git add .
git commit -m "feat: add new component"
git push origin agent/frontend
```

Pull from master to get shared updates:

```bash
git pull origin master
```
