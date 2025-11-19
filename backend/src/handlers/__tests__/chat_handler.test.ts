/**
 * Integration tests for chat_handler
 */

import { handler } from '../chat_handler';
import { LambdaProxyEvent } from '../../types';

// Mock dependencies
jest.mock('../../lib/bedrock');
jest.mock('../../lib/dynamodb');
jest.mock('../../lib/logger');

import * as bedrockLib from '../../lib/bedrock';
import * as dynamodbLib from '../../lib/dynamodb';
import { Logger } from '../../lib/logger';

describe('Chat Handler', () => {
  let event: LambdaProxyEvent;
  let logger: Logger;

  beforeEach(() => {
    logger = new Logger();
    process.env.BEDROCK_AGENT_L1_ID = 'test-l1-agent';
    process.env.BEDROCK_AGENT_L2_ID = 'test-l2-agent';
    process.env.CONVERSATIONS_TABLE = 'test-conversations';
    process.env.MESSAGES_TABLE = 'test-messages';
    process.env.WORKFLOWS_TABLE = 'test-workflows';
    process.env.LOG_LEVEL = 'debug';

    event = {
      httpMethod: 'POST',
      path: '/messages',
      body: JSON.stringify({
        conversationId: 'conv-123',
        userId: 'user-456',
        messageContent: 'What are the key terms in this contract?',
        intent: 'summarize',
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    } as LambdaProxyEvent;

    jest.clearAllMocks();
  });

  describe('POST /messages', () => {
    it('should save user message and return assistant response', async () => {
      // Mock Bedrock response
      (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
        response: 'The key terms are...',
        citations: [
          {
            documentId: 'doc-1',
            documentName: 'contract.pdf',
            page: 1,
            confidence: 0.95,
            excerpt: 'Key term excerpt...',
          },
        ],
        sessionId: 'session-123',
      });

      // Mock DynamoDB operations
      (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
        messageId: 'msg-user-1',
        conversationId: 'conv-123',
      });

      (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({
        workflowId: 'wf-123',
        status: 'INITIATED',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.messageId).toBeDefined();
      expect(body.conversationId).toBe('conv-123');
      expect(body.response).toContain('key terms');
      expect(body.citations).toHaveLength(1);
      expect(body.workflowType).toBe('L2'); // summarize intent -> L2
    });

    it('should determine workflow type L1 for general intent', async () => {
      event.body = JSON.stringify({
        conversationId: 'conv-123',
        userId: 'user-456',
        messageContent: 'Hello',
        intent: 'general',
      });

      (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
        response: 'Hello, how can I help?',
        citations: [],
        sessionId: 'session-123',
      });

      (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
        messageId: 'msg-user-1',
      });

      (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({
        workflowId: 'wf-123',
      });

      const response = await handler(event);
      const body = JSON.parse(response.body);

      expect(body.workflowType).toBe('L1');
    });

    it('should determine workflow type L3 for draft intent', async () => {
      event.body = JSON.stringify({
        conversationId: 'conv-123',
        userId: 'user-456',
        messageContent: 'Draft a response letter',
        intent: 'draft',
      });

      (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
        response: 'Dear [Recipient], We respond to your request...',
        citations: [],
        sessionId: 'session-123',
      });

      (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
        messageId: 'msg-user-1',
      });

      (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({
        workflowId: 'wf-123',
      });

      const response = await handler(event);
      const body = JSON.parse(response.body);

      expect(body.workflowType).toBe('L3');
    });

    it('should return 400 for missing required fields', async () => {
      event.body = JSON.stringify({
        conversationId: 'conv-123',
        // missing userId and messageContent
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });

    it('should return 400 for message exceeding max length', async () => {
      const longMessage = 'a'.repeat(10000); // exceeds 5000 limit
      event.body = JSON.stringify({
        conversationId: 'conv-123',
        userId: 'user-456',
        messageContent: longMessage,
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('length');
    });

    it('should handle Bedrock errors gracefully', async () => {
      (bedrockLib.invokeAgent as jest.Mock).mockRejectedValue(
        new Error('Bedrock invocation failed: 403 Access Denied')
      );

      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });

    it('should extract citations from response', async () => {
      (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
        response:
          'According to the contract [DOC: contract.pdf - page 5], the term is 30 days.',
        citations: [
          {
            documentId: 'doc-123',
            documentName: 'contract.pdf',
            page: 5,
            confidence: 0.92,
            excerpt: 'the term is 30 days',
          },
        ],
        sessionId: 'session-123',
      });

      (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
        messageId: 'msg-user-1',
      });

      (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({
        workflowId: 'wf-123',
      });

      const response = await handler(event);
      const body = JSON.parse(response.body);

      expect(body.citations).toHaveLength(1);
      expect(body.citations[0].documentName).toBe('contract.pdf');
      expect(body.citations[0].page).toBe(5);
    });

    it('should include CORS headers in response', async () => {
      (bedrockLib.invokeAgent as jest.Mock).mockResolvedValue({
        response: 'Response',
        citations: [],
        sessionId: 'session-123',
      });

      (dynamodbLib.saveMessage as jest.Mock).mockResolvedValue({
        messageId: 'msg-user-1',
      });

      (dynamodbLib.createWorkflow as jest.Mock).mockResolvedValue({
        workflowId: 'wf-123',
      });

      const response = await handler(event);

      expect(response.headers['Access-Control-Allow-Origin']).toBe('*');
      expect(response.headers['Access-Control-Allow-Methods']).toBeDefined();
    });
  });
});
