/**
 * E2E tests for complete chat workflow
 * Tests user journey: conversation creation -> message sending -> file upload -> approval
 */

import { test, expect, Page } from '@playwright/test';

const API_URL = process.env.VITE_API_URL || 'http://localhost:3001';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test.describe('Chat Workflow E2E Tests', () => {
  let page: Page;
  let conversationId: string;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.goto(BASE_URL);

    // Mock API responses
    await page.route(`${API_URL}/conversations`, (route) => {
      route.abort();
    });
  });

  test.afterEach(async () => {
    await page.close();
  });

  test('should create conversation and send message', async () => {
    // Step 1: Start new conversation
    const newConvButton = page.locator('button:has-text("New Conversation")');
    await expect(newConvButton).toBeVisible();
    await newConvButton.click();

    // Step 2: Verify chat interface appears
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await expect(chatInput).toBeVisible();

    // Step 3: Send message
    await chatInput.fill('What are the key terms in this contract?');

    const sendButton = page.locator('button:has-text("Send")');
    await sendButton.click();

    // Step 4: Verify message appears in chat
    await expect(
      page.locator('text=What are the key terms in this contract?')
    ).toBeVisible({ timeout: 5000 });

    // Step 5: Verify loading indicator during response
    const loadingIndicator = page.locator('[class*="animate"]');
    await expect(loadingIndicator).toBeVisible({ timeout: 2000 });

    // Step 6: Verify assistant response appears
    await expect(
      page.locator('text/key terms|contract terms|following terms/')
    ).toBeVisible({ timeout: 10000 });
  });

  test('should send message with different intents', async () => {
    const intents = ['summarize', 'analyze', 'draft', 'review', 'search'];

    for (const intent of intents) {
      // Select intent
      const intentSelector = page.locator('select[name="intent"]');
      await intentSelector.selectOption(intent);

      // Send message
      const chatInput = page.locator('textarea[placeholder*="message"]');
      const intentMessage = `Please ${intent} this document`;
      await chatInput.fill(intentMessage);

      const sendButton = page.locator('button:has-text("Send")');
      await sendButton.click();

      // Verify message was sent
      await expect(page.locator(`text=${intentMessage}`)).toBeVisible({
        timeout: 5000,
      });

      // Clear for next iteration
      await chatInput.clear();
    }
  });

  test('should upload document and show in citations', async () => {
    // Step 1: Click file upload area
    const uploadArea = page.locator('[class*="border-dashed"]');
    await uploadArea.setInputFiles(
      'tests/fixtures/sample-contract.pdf'
    );

    // Step 2: Verify upload started
    const uploadProgress = page.locator('text/Uploading|Processing/');
    await expect(uploadProgress).toBeVisible({ timeout: 2000 });

    // Step 3: Verify document appears in citations sidebar
    const citationsTab = page.locator('button:has-text("Citations")');
    await citationsTab.click();

    const uploadedDoc = page.locator(
      'text=sample-contract'
    );
    await expect(uploadedDoc).toBeVisible({ timeout: 5000 });

    // Step 4: Verify document shows indexed status
    const indexedBadge = page.locator('[class*="bg-green"]');
    await expect(indexedBadge).toBeVisible();
  });

  test('should switch between conversations', async () => {
    // Step 1: Create first conversation
    await page.locator('button:has-text("New Conversation")').click();
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('First conversation message');
    await page.locator('button:has-text("Send")').click();

    // Step 2: Create second conversation
    await page.locator('button:has-text("New Conversation")').click();
    await chatInput.fill('Second conversation message');
    await page.locator('button:has-text("Send")').click();

    // Step 3: Verify both conversations in sidebar
    const sidebarConvs = page.locator('[class*="conversation-item"]');
    await expect(sidebarConvs).toHaveCount(2);

    // Step 4: Click first conversation
    const firstConv = page.locator('text=First conversation message').first();
    await firstConv.click();

    // Step 5: Verify messages from first conversation
    await expect(
      page.locator('text=First conversation message')
    ).toBeVisible();
  });

  test('should handle approval queue', async () => {
    // Step 1: Navigate to approvals
    const approvalsTab = page.locator('button:has-text("Approvals")');
    await approvalsTab.click();

    // Step 2: Verify approval items load
    const approvalItems = page.locator('[class*="approval-item"]');
    const itemCount = await approvalItems.count();

    if (itemCount > 0) {
      // Step 3: Expand first approval
      const firstItem = approvalItems.first();
      await firstItem.click();

      // Step 4: Add comment
      const commentField = page.locator('textarea[placeholder*="comment"]');
      await commentField.fill('Document reviewed and verified.');

      // Step 5: Approve
      const approveButton = firstItem.locator('button:has-text("Approve")');
      await approveButton.click();

      // Step 6: Verify approval state changed
      await expect(
        firstItem.locator('[class*="bg-green"]')
      ).toBeVisible();
    }
  });

  test('should search conversations', async () => {
    // Step 1: Create multiple conversations
    await page.locator('button:has-text("New Conversation")').click();
    const chatInput = page.locator('textarea[placeholder*="message"]');

    const conversations = [
      'Contract review for ABC Corp',
      'Patent dispute analysis',
      'Contract review for XYZ Inc',
    ];

    for (const conv of conversations) {
      await chatInput.fill(conv);
      await page.locator('button:has-text("Send")').click();
      await page.waitForTimeout(500);
    }

    // Step 2: Search for conversations
    const searchField = page.locator('input[placeholder*="search"]');
    await searchField.fill('ABC');

    // Step 3: Verify filtered results
    const results = page.locator('[class*="conversation-item"]');
    const resultCount = await results.count();
    expect(resultCount).toBeLessThan(conversations.length);

    // Step 4: Verify matching conversation visible
    await expect(
      page.locator('text=ABC Corp')
    ).toBeVisible();
  });

  test('should display file size and date formatting', async () => {
    // Upload a file
    const uploadArea = page.locator('[class*="border-dashed"]');
    await uploadArea.setInputFiles(
      'tests/fixtures/sample-contract.pdf'
    );

    // Navigate to documents tab
    const documentsTab = page.locator('button:has-text("Documents")');
    await documentsTab.click();

    // Verify file size is formatted (e.g., "2.5 MB")
    const fileSize = page.locator(/\d+(\.\d+)?\s*(KB|MB|GB)/);
    await expect(fileSize).toBeVisible();

    // Verify date is formatted (e.g., "Jan 1, 2025 10:30")
    const fileDate = page.locator(/[A-Za-z]+\s+\d+,\s+\d{4}\s+\d{2}:\d{2}/);
    await expect(fileDate).toBeVisible();
  });

  test('should handle API errors gracefully', async () => {
    // Mock API error
    await page.route(`${API_URL}/messages`, (route) => {
      route.abort('failed');
    });

    // Attempt to send message
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('Test message');
    await page.locator('button:has-text("Send")').click();

    // Verify error message displays
    const errorMessage = page.locator('[class*="text-red"]');
    await expect(errorMessage).toBeVisible({ timeout: 3000 });

    // Verify error contains helpful text
    const errorText = await errorMessage.textContent();
    expect(errorText).toMatch(/failed|error|unable/i);
  });

  test('should persist conversation on page reload', async () => {
    // Step 1: Create conversation and send message
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('Important discussion point');
    await page.locator('button:has-text("Send")').click();

    // Wait for message to appear
    await expect(
      page.locator('text=Important discussion point')
    ).toBeVisible();

    // Step 2: Reload page
    await page.reload();

    // Step 3: Verify conversation still visible
    await expect(
      page.locator('text=Important discussion point')
    ).toBeVisible({ timeout: 5000 });
  });

  test('should handle long messages with truncation', async () => {
    const chatInput = page.locator('textarea[placeholder*="message"]');

    // Create very long message
    const longText = 'This is a test. '.repeat(100);
    await chatInput.fill(longText);
    await page.locator('button:has-text("Send")').click();

    // Verify message appears (may be truncated in display)
    await expect(
      page.locator('text=This is a test')
    ).toBeVisible({ timeout: 5000 });
  });

  test('should show citation with document reference', async () => {
    // Upload document first
    const uploadArea = page.locator('[class*="border-dashed"]');
    await uploadArea.setInputFiles(
      'tests/fixtures/sample-contract.pdf'
    );

    await page.waitForTimeout(2000);

    // Send message that references document
    const chatInput = page.locator('textarea[placeholder*="message"]');
    await chatInput.fill('What does the document say about terms?');
    await page.locator('button:has-text("Send")').click();

    // Look for citation in message
    const citation = page.locator('[class*="citation"]');
    await expect(citation).toBeVisible({ timeout: 5000 });

    // Verify citation shows document name and page
    const citationText = await citation.textContent();
    expect(citationText).toMatch(/sample-contract|page \d+/i);
  });
});
