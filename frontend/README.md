# Frontend: AWS Legal Assistant UI

**Status**: Ready for Frontend Agent Implementation
**Branch**: `agent/frontend`
**Framework**: React 18 + TypeScript
**Styling**: Tailwind CSS

---

## Project Structure

```
frontend/
├── src/
│   ├── components/           # Reusable React components
│   │   ├── Chat/            # Chat window and message rendering
│   │   ├── Upload/          # File upload component
│   │   ├── Citations/       # Citations sidebar
│   │   ├── ApprovalQueue/   # Approval queue UI
│   │   ├── Sidebar/         # Conversation list sidebar
│   │   └── common/          # Shared components (buttons, modals, etc.)
│   ├── pages/               # Page-level components
│   │   ├── ChatPage.tsx     # Main chat interface
│   │   ├── ApprovalPage.tsx # Approval queue page
│   │   ├── HistoryPage.tsx  # Search/history view
│   │   └── LoginPage.tsx    # Authentication
│   ├── hooks/               # Custom React hooks
│   │   ├── useApi.ts        # API call wrapper
│   │   ├── useChat.ts       # Chat state management
│   │   └── useWorkflow.ts   # Workflow polling
│   ├── stores/              # Zustand state management
│   │   ├── authStore.ts     # User + auth state
│   │   ├── chatStore.ts     # Chat/conversation state
│   │   └── uiStore.ts       # UI state (modals, etc.)
│   ├── types/               # TypeScript interfaces
│   │   ├── api.ts           # API response types
│   │   ├── chat.ts          # Chat message types
│   │   └── index.ts         # Re-exports
│   ├── utils/               # Helper functions
│   │   ├── api.ts           # API client (axios wrapper)
│   │   ├── formatters.ts    # Date, text formatting
│   │   └── constants.ts     # UI constants
│   ├── App.tsx              # Root component
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles
├── public/                  # Static assets
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── vite.config.ts           # Vite build config
```

---

## Features to Implement

### 1. Chat Interface
- [ ] Message list with scrolling
- [ ] User messages (right-aligned)
- [ ] Agent messages (left-aligned)
- [ ] Citation sidebar (collapsible)
- [ ] System thinking indicator
- [ ] Loading states + skeleton

### 2. Message Input Bar
- [ ] Text input field
- [ ] Send button
- [ ] Enter-to-send logic
- [ ] Upload button
- [ ] Context dropdown (optional)

### 3. File Upload
- [ ] PDF/Word file picker
- [ ] Upload progress
- [ ] Error handling
- [ ] File preview (optional)

### 4. Conversation Sidebar
- [ ] List of conversations
- [ ] Search functionality
- [ ] New chat button
- [ ] Conversation rename
- [ ] Delete conversation

### 5. Approval Queue
- [ ] Approval items list (inbox view)
- [ ] Item preview pane
- [ ] Approve/Reject buttons
- [ ] Edit capabilities
- [ ] Status filtering

### 6. History/Search
- [ ] Searchable audit logs
- [ ] Filter by matter, type, date
- [ ] Export functionality

### 7. Authentication
- [ ] Login form
- [ ] Session management
- [ ] Logout
- [ ] Remember me (optional)

### 8. Styling
- [ ] Dark/light mode toggle
- [ ] Claude.ai aesthetic
- [ ] Responsive design (desktop-focused)
- [ ] Accessibility (WCAG A)

---

## API Integration Points

**Endpoints called from frontend**:
- `POST /api/messages` - Send message
- `POST /api/upload` - Upload file
- `GET /api/workflow/:id` - Poll workflow status
- `GET /api/conversations` - List chats
- `GET /api/conversations/:id` - Load full chat
- `POST /api/approval` - Get approval queue
- `POST /api/approval/:id/decide` - Submit decision
- `GET /api/history` - Search logs
- `POST /api/auth/login` - Login
- `GET /api/health` - Health check

See `../docs/API_CONTRACTS.md` for full specs.

---

## State Management (Zustand)

**authStore.ts**:
```typescript
- user: User | null
- token: string | null
- isLoading: boolean
- login(email, password)
- logout()
```

**chatStore.ts**:
```typescript
- conversations: Conversation[]
- currentConversationId: string | null
- messages: ChatMessage[]
- isLoading: boolean
- addMessage(text)
- loadConversation(id)
```

**uiStore.ts**:
```typescript
- theme: "light" | "dark"
- showApprovalQueue: boolean
- modalOpen: boolean | string
- toggleTheme()
```

---

## Development Commands

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Type checking
npm run type-check

# Format code
npm run format

# Lint
npm run lint
```

---

## Key Decisions

- **Framework**: React 18 (hooks-based)
- **Styling**: Tailwind CSS (matches Claude.ai)
- **State**: Zustand (lightweight, no boilerplate)
- **API**: axios + TanStack Query (optional, for caching)
- **TypeScript**: Strict mode enabled
- **Build**: Vite (fast builds)

---

## Dependencies

```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "zustand": "^4.4.0",
  "axios": "^1.6.0",
  "@tanstack/react-query": "^5.0.0",
  "tailwindcss": "^3.3.0",
  "typescript": "^5.0.0"
}
```

---

## Testing (Roadmap)

- Vitest for unit tests
- React Testing Library for components
- E2E tests with Playwright

---

## Notes

- Desktop-focused (no mobile responsive required for demo)
- Mimic Claude.ai aesthetic closely
- Familiar UX for legal professionals
- Performance: Lazy load conversations, virtualize message lists

---

**Created**: 2025-01-17
**Ready for Implementation**: ✅ YES
