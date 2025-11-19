# Testing Guide - Legal Assistant

Comprehensive testing strategy covering unit tests, integration tests, and end-to-end (E2E) tests.

## Table of Contents

1. [Testing Strategy](#testing-strategy)
2. [Backend Testing](#backend-testing)
3. [Frontend Testing](#frontend-testing)
4. [E2E Testing](#e2e-testing)
5. [Running Tests](#running-tests)
6. [Test Coverage](#test-coverage)
7. [CI/CD Integration](#cicd-integration)
8. [Troubleshooting Tests](#troubleshooting-tests)

---

## Testing Strategy

### Three-Tier Testing Approach

```
┌─────────────────────────────────────────┐
│        E2E Tests (Playwright)           │  Full user workflows
├─────────────────────────────────────────┤
│   Integration Tests (Vitest/Jest)       │  Component interaction
├─────────────────────────────────────────┤
│     Unit Tests (Vitest/Jest)            │  Individual functions
└─────────────────────────────────────────┘
```

### Test Coverage Goals

- **Backend**: 80%+ coverage of Lambda handlers and shared libraries
- **Frontend**: 75%+ coverage of components and stores
- **Critical Paths**: 100% coverage for authentication, data persistence, Bedrock integration

### What Gets Tested

| Layer | Tool | Focus |
|-------|------|-------|
| Backend | Jest | Lambda handlers, Bedrock SDK, DynamoDB, S3, error handling |
| Frontend | Vitest | Components, hooks, state management, validation |
| E2E | Playwright | User workflows, API integration, UI interactions |

---

## Backend Testing

### Test Structure

```
backend/
├── src/
│   ├── handlers/
│   │   ├── chat_handler.ts
│   │   ├── upload_handler.ts
│   │   ├── approval_handler.ts
│   │   ├── conversation_handler.ts
│   │   └── workflow_handler.ts
│   └── __tests__/              ← Test files mirror source
│       ├── chat_handler.test.ts
│       ├── upload_handler.test.ts
│       └── approval_handler.test.ts
└── jest.config.js
```

### Example: Chat Handler Tests

**File**: `backend/src/handlers/__tests__/chat_handler.test.ts`

```typescript
describe('Chat Handler', () => {
  it('should save user message and return assistant response', async () => {
    // Arrange: Setup mocks
    (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
      response: 'The key terms are...',
      citations: [{ documentId: 'doc-1', page: 1, confidence: 0.95 }],
    });

    // Act: Call handler
    const response = await handler(event);

    // Assert: Verify response
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.citations).toHaveLength(1);
  });
});
```

### Mocking Strategy

**Bedrock Invocation**
```typescript
jest.mock('../../lib/bedrock');

(bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
  response: 'Mocked response',
  citations: [],
  sessionId: 'session-123',
});
```

**DynamoDB Operations**
```typescript
jest.mock('../../lib/dynamodb');

(dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
  messageId: 'msg-123',
  conversationId: 'conv-456',
});
```

**S3 Operations**
```typescript
jest.mock('../../lib/s3');

(s3Lib.uploadDocument as jest.Mock).mockResolvedValue(
  's3://bucket/path/file.pdf'
);
```

### Test Categories

#### 1. Happy Path Tests
Test successful execution with valid inputs:
```typescript
it('should send message and return assistant response', async () => {
  // Mocks return success
  (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({ response: '...' });

  const response = await handler(event);
  expect(response.statusCode).toBe(200);
});
```

#### 2. Error Handling Tests
Test failure scenarios:
```typescript
it('should return 400 for missing required fields', async () => {
  const response = await handler({ ...event, body: '{}' });
  expect(response.statusCode).toBe(400);
});

it('should handle Bedrock errors gracefully', async () => {
  (bedrockLib.invokeAgent as jest.Mock).mockRejectedValue(
    new Error('403 Access Denied')
  );
  const response = await handler(event);
  expect(response.statusCode).toBe(500);
});
```

#### 3. Integration Tests
Test interaction between components:
```typescript
it('should save user message, invoke agent, and return response', async () => {
  // Multiple mocks working together
  (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({ messageId: '...' });
  (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({ response: '...' });
  (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({ workflowId: '...' });

  const response = await handler(event);

  // Verify all operations were called
  expect(dynamodbLib.saveMessage).toHaveBeenCalled();
  expect(bedrockLib.invokeAgent).toHaveBeenCalled();
  expect(dynamodbLib.createWorkflow).toHaveBeenCalled();
});
```

### Running Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run specific test file
npm test src/handlers/__tests__/chat_handler.test.ts

# Watch mode (re-run on file changes)
npm test -- --watch

# Coverage report
npm run test:coverage

# Coverage threshold check
npm test -- --coverage --collectCoverageFrom='src/**/*.ts'
```

### Test Results Example

```
 PASS  src/handlers/__tests__/chat_handler.test.ts (1.234 s)
  Chat Handler
    POST /messages
      ✓ should save user message and return assistant response (45 ms)
      ✓ should determine workflow type L1 for general intent (32 ms)
      ✓ should determine workflow type L3 for draft intent (28 ms)
      ✓ should return 400 for missing required fields (18 ms)
      ✓ should handle Bedrock errors gracefully (22 ms)

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

---

## Frontend Testing

### Test Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── ChatInput.tsx
│   │   ├── FileUpload.tsx
│   │   └── __tests__/          ← Component tests
│   │       ├── ChatInput.test.tsx
│   │       └── FileUpload.test.tsx
│   ├── hooks/
│   │   ├── useApi.ts
│   │   └── __tests__/          ← Hook tests
│   │       └── useApi.test.ts
│   └── stores/
│       ├── chatStore.ts
│       └── __tests__/          ← Store tests
│           └── chatStore.test.ts
└── vitest.config.ts
```

### Example: Component Test

**File**: `frontend/src/components/__tests__/ChatInput.test.tsx`

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatInput } from '../ChatInput';

describe('ChatInput Component', () => {
  const mockOnSendMessage = vi.fn();

  it('should send message with selected intent', async () => {
    // Render component
    render(
      <ChatInput onSendMessage={mockOnSendMessage} isLoading={false} />
    );

    // Interact with component
    const intentSelector = screen.getByDisplayValue(/general/i);
    fireEvent.change(intentSelector, { target: { value: 'summarize' } });

    const input = screen.getByPlaceholderText(/type your message/i);
    fireEvent.change(input, { target: { value: 'Summarize contract' } });

    const sendButton = screen.getByRole('button', { name: /send/i });
    fireEvent.click(sendButton);

    // Assert callback was called
    expect(mockOnSendMessage).toHaveBeenCalledWith(
      'Summarize contract',
      'summarize'
    );
  });
});
```

### Test Categories

#### 1. Rendering Tests
Verify components render correctly:
```typescript
it('should render input field and send button', () => {
  render(<ChatInput {...props} />);

  expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
});
```

#### 2. User Interaction Tests
Verify component responds to user actions:
```typescript
it('should send message on button click', async () => {
  render(<ChatInput onSendMessage={mockFn} {...props} />);

  fireEvent.change(input, { target: { value: 'Test' } });
  fireEvent.click(sendButton);

  expect(mockFn).toHaveBeenCalledWith('Test', 'general');
});
```

#### 3. State Management Tests
Verify Zustand store behavior:
```typescript
it('should update chat messages when sendMessage is called', () => {
  const { result } = renderHook(() => useChatStore());

  act(() => {
    result.current.sendMessage('Test message');
  });

  expect(result.current.messages).toContainEqual(
    expect.objectContaining({ content: 'Test message' })
  );
});
```

#### 4. Error Handling Tests
```typescript
it('should show error message on API failure', async () => {
  const mockApi = vi.mocked(useApi);
  mockApi.mockRejectedValue(new Error('Network error'));

  render(<ChatInput {...props} />);

  fireEvent.click(sendButton);

  expect(screen.getByText(/error/i)).toBeInTheDocument();
});
```

### Running Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run specific test file
npm test ChatInput.test.tsx

# Watch mode
npm test -- --watch

# Coverage report
npm test -- --coverage

# UI mode (interactive)
npm test -- --ui
```

### Test Results Example

```
✓ src/components/__tests__/ChatInput.test.tsx (1.234 s)
  ChatInput Component
    ✓ should render input field and send button (12 ms)
    ✓ should render intent selector dropdown (8 ms)
    ✓ should send message with selected intent (24 ms)
    ✓ should clear input after sending (18 ms)
    ✓ should disable send button when loading (6 ms)
    ✓ should support submit on Enter key (22 ms)

Test Suites: 1 passed, 1 total
Tests: 6 passed, 6 total
```

---

## E2E Testing

### What E2E Tests Cover

E2E tests verify complete user workflows:
- ✅ Create conversation and send message
- ✅ Upload document and view citations
- ✅ Switch between conversations
- ✅ Approve workflow items
- ✅ Search conversations
- ✅ Error handling and recovery

### Example: E2E Test

**File**: `frontend/tests/e2e/chat-flow.spec.ts`

```typescript
import { test, expect } from '@playwright/test';

test('should create conversation and send message', async ({ page }) => {
  // Navigate to app
  await page.goto('http://localhost:3000');

  // Start new conversation
  const newConvButton = page.locator('button:has-text("New Conversation")');
  await newConvButton.click();

  // Send message
  const chatInput = page.locator('textarea[placeholder*="message"]');
  await chatInput.fill('What are the key terms?');
  await page.locator('button:has-text("Send")').click();

  // Verify response
  await expect(
    page.locator('text/key terms|contract terms/')
  ).toBeVisible({ timeout: 10000 });
});
```

### Test Fixtures

Create test data in `frontend/tests/fixtures/`:

```
tests/
├── fixtures/
│   ├── sample-contract.pdf     ← Small test PDF
│   ├── legal-document.docx     ← Test DOCX
│   └── test-data.json          ← Mock API responses
└── e2e/
    └── chat-flow.spec.ts
```

### Running E2E Tests

```bash
cd frontend

# Install Playwright browsers
npx playwright install

# Run E2E tests
npm run test:e2e

# Run specific test
npm run test:e2e chat-flow.spec.ts

# Headed mode (see browser)
npm run test:e2e -- --headed

# Debug mode
npm run test:e2e -- --debug

# Generate HTML report
npm run test:e2e
# Open: playwright-report/index.html
```

### E2E Test Configuration

**File**: `frontend/playwright.config.ts`

```typescript
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

---

## Running Tests

### All Tests Together

```bash
# Run backend and frontend tests
./run-all-tests.sh

# Or individually:
cd backend && npm test
cd ../frontend && npm test
cd ../frontend && npm run test:e2e
```

### Test Execution Matrix

| Scenario | Command | Time |
|----------|---------|------|
| Local unit tests | `npm test` | 10-15s |
| Local unit + coverage | `npm run test:coverage` | 20-25s |
| E2E tests | `npm run test:e2e` | 30-45s |
| All tests (local) | `./run-all-tests.sh` | 60-90s |

### Before Committing

```bash
# Verify all tests pass
npm test                    # Backend
npm test                    # Frontend
npm run test:coverage       # Verify coverage

# Check no broken tests
npm run test:e2e -- --debug # If needed
```

---

## Test Coverage

### Backend Coverage Targets

```
File               Lines  Statements  Branches  Functions
handlers/
  chat_handler     85%    87%         82%       90%
  upload_handler   82%    84%         78%       88%
  approval_handler 80%    82%         75%       85%

lib/
  bedrock          88%    90%         85%       92%
  dynamodb         86%    88%         83%       90%
  s3               84%    86%         81%       88%

Total:             85%    87%         82%       89%
```

### Frontend Coverage Targets

```
File               Lines  Statements  Branches  Functions
components/
  ChatInput        78%    80%         75%       82%
  FileUpload       76%    78%         72%       80%
  ApprovalQueue    74%    76%         70%       78%

hooks/
  useApi           82%    84%         80%       86%

stores/
  chatStore        80%    82%         78%       84%

Total:             78%    80%         76%       82%
```

### Generating Coverage Reports

```bash
# Backend coverage
cd backend
npm run test:coverage
open coverage/index.html

# Frontend coverage
cd frontend
npm test -- --coverage
open coverage/index.html
```

---

## CI/CD Integration

### GitHub Actions Workflow

**File**: `.github/workflows/tests.yml`

```yaml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd backend && npm ci
      - run: cd backend && npm test -- --coverage
      - uses: codecov/codecov-action@v3

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm ci
      - run: cd frontend && npm test -- --coverage
      - uses: codecov/codecov-action@v3

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm ci
      - run: cd frontend && npx playwright install
      - run: cd frontend && npm run test:e2e
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: frontend/playwright-report/
```

### Pre-commit Hooks

**File**: `.husky/pre-commit`

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "Running tests before commit..."

cd backend && npm test || exit 1
cd ../frontend && npm test || exit 1

echo "✅ All tests passed!"
```

---

## Troubleshooting Tests

### Common Issues

#### 1. Tests Timeout

**Problem**: Tests hang or timeout
```
Timeout of 5000ms exceeded
```

**Solutions**:
```typescript
// Increase timeout for specific test
it('should load slow data', async () => {
  // ...
}, 10000); // 10 second timeout

// Or globally in jest.config.js
testTimeout: 10000,

// For E2E tests
test('slow test', async ({ page }) => {
  // ...
}, { timeout: 30000 });
```

#### 2. Mock Not Working

**Problem**: Mock isn't being called
```
Expected mock to have been called
```

**Solutions**:
```typescript
// Ensure mock is set up BEFORE test
beforeEach(() => {
  jest.clearAllMocks();
  (lib.function as jest.Mock).mockResolvedValue(...);
});

// Verify mock is actually mocked
jest.mock('../../lib/bedrock'); // Must be at top of file
```

#### 3. Component Not Rendering

**Problem**: Component fails to render in test
```
Cannot find element
```

**Solutions**:
```typescript
// Wait for async rendering
await waitFor(() => {
  expect(screen.getByText('Expected text')).toBeInTheDocument();
});

// Check if component needs providers
<Provider store={store}>
  <ChatInput {...props} />
</Provider>
```

#### 4. E2E Test Flakiness

**Problem**: E2E tests fail intermittently

**Solutions**:
```typescript
// Use explicit waits instead of timeouts
await page.waitForLoadState('networkidle');
await page.locator('text=Loading').waitFor({ state: 'hidden' });

// Increase timeout for slow operations
await expect(element).toBeVisible({ timeout: 10000 });

// In playwright.config.ts
retries: 2,
```

#### 5. Snapshot Mismatch

**Problem**: Snapshot test fails on intentional change
```
Snapshot name: `should render component 1`
```

**Solution**:
```bash
# Update snapshot (verify changes first!)
npm test -- -u

# Or interactively
npm test -- --watch
# Press 'u' to update snapshot
```

### Debug Mode

```bash
# Backend: Debug specific test
node --inspect-brk node_modules/.bin/jest --runInBand chat_handler.test.ts
# Open chrome://inspect

# Frontend: Debug test
npm test -- --inspect-brk --watch
# Open chrome://inspect

# E2E: Debug with Playwright Inspector
PWDEBUG=1 npm run test:e2e
```

---

## Best Practices

### ✅ DO

1. **Test behavior, not implementation**
   ```typescript
   // Good
   expect(screen.getByText('Success')).toBeVisible();

   // Bad
   expect(component.state.isLoading).toBe(false);
   ```

2. **Use meaningful test descriptions**
   ```typescript
   // Good
   it('should disable submit button when form has validation errors', () => {});

   // Bad
   it('should disable button', () => {});
   ```

3. **Keep tests focused**
   ```typescript
   // Good - tests one thing
   it('should save message to database', async () => {
     expect(saveMessage).toHaveBeenCalled();
   });

   // Bad - tests multiple things
   it('should send message and save and notify user', () => {});
   ```

4. **Use AAA pattern: Arrange, Act, Assert**
   ```typescript
   it('should...', () => {
     // Arrange
     const mock = vi.fn();

     // Act
     fireEvent.click(button);

     // Assert
     expect(mock).toHaveBeenCalled();
   });
   ```

### ❌ DON'T

1. **Don't mock everything**
   - Mock external dependencies (API, DB)
   - But test real logic where possible

2. **Don't ignore test failures**
   - Fix flaky tests immediately
   - Don't increase timeouts to hide issues

3. **Don't test implementation details**
   - Test user-visible behavior
   - Refactoring shouldn't break tests

4. **Don't skip E2E tests**
   - They catch integration issues
   - Worth the runtime investment

---

## Test Maintenance

### Weekly Review

- [ ] Check test failure reports
- [ ] Update outdated mocks
- [ ] Review new code for test coverage
- [ ] Refactor brittle tests

### Monthly Audit

- [ ] Analyze coverage reports
- [ ] Update Playwright/Jest versions
- [ ] Review and optimize slow tests
- [ ] Remove obsolete tests

---

## Resources

- **Jest Documentation**: https://jestjs.io/docs/getting-started
- **Vitest Documentation**: https://vitest.dev/
- **React Testing Library**: https://testing-library.com/react
- **Playwright Documentation**: https://playwright.dev/
- **Testing Best Practices**: https://github.com/goldbergyoni/javascript-testing-best-practices

---

## Summary

This testing guide provides:
- ✅ Comprehensive unit test examples for Lambda handlers
- ✅ Component and hook testing patterns
- ✅ Full E2E workflow testing with Playwright
- ✅ Coverage targets and reporting
- ✅ CI/CD integration examples
- ✅ Troubleshooting and best practices

All test files are located in:
- Backend: `backend/src/**/__tests__/*.test.ts`
- Frontend: `frontend/src/**/__tests__/*.test.tsx`
- E2E: `frontend/tests/e2e/*.spec.ts`
