/**
 * Integration tests for approval_handler
 */

import { handler } from '../approval_handler';
import { LambdaProxyEvent } from '../../types';

jest.mock('../../lib/dynamodb');
jest.mock('../../lib/logger');

import * as dynamodbLib from '../../lib/dynamodb';

describe('Approval Handler', () => {
  let event: LambdaProxyEvent;

  beforeEach(() => {
    process.env.APPROVAL_QUEUE_TABLE = 'test-approval-queue';
    process.env.LOG_LEVEL = 'debug';

    jest.clearAllMocks();
  });

  describe('GET /approval-queue', () => {
    it('should list pending approvals', async () => {
      event = {
        httpMethod: 'GET',
        path: '/approval-queue',
        queryStringParameters: { status: 'PENDING' },
        headers: {},
      } as LambdaProxyEvent;

      const mockApprovals = [
        {
          approvalId: 'appr-1',
          status: 'PENDING',
          itemType: 'DOCUMENT_UPLOAD',
          documentId: 'doc-123',
          createdAt: '2025-01-01T10:00:00Z',
        },
        {
          approvalId: 'appr-2',
          status: 'PENDING',
          itemType: 'WORKFLOW_OUTPUT',
          documentId: 'doc-456',
          createdAt: '2025-01-01T11:00:00Z',
        },
      ];

      (dynamodbLib.getApprovalQueueItems as jest.Mock).mockResolvedValue(
        mockApprovals
      );

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.approvals).toHaveLength(2);
      expect(body.approvals[0].status).toBe('PENDING');
    });

    it('should list processed approvals', async () => {
      event = {
        httpMethod: 'GET',
        path: '/approval-queue',
        queryStringParameters: { status: 'APPROVED' },
        headers: {},
      } as LambdaProxyEvent;

      const mockApprovals = [
        {
          approvalId: 'appr-1',
          status: 'APPROVED',
          decision: 'approved',
          decidedAt: '2025-01-01T12:00:00Z',
        },
      ];

      (dynamodbLib.getApprovalQueueItems as jest.Mock).mockResolvedValue(
        mockApprovals
      );

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.approvals[0].status).toBe('APPROVED');
    });

    it('should support pagination with limit and offset', async () => {
      event = {
        httpMethod: 'GET',
        path: '/approval-queue',
        queryStringParameters: { status: 'PENDING', limit: '10', offset: '0' },
        headers: {},
      } as LambdaProxyEvent;

      (dynamodbLib.getApprovalQueueItems as jest.Mock).mockResolvedValue([]);

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(dynamodbLib.getApprovalQueueItems).toHaveBeenCalledWith(
        'PENDING',
        expect.objectContaining({ limit: 10, offset: 0 })
      );
    });
  });

  describe('PUT /approval-queue/{approvalId}', () => {
    it('should approve an item with comments', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-123',
        body: JSON.stringify({
          decision: 'approved',
          comments: 'Document verified and complete.',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      (dynamodbLib.updateApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
        status: 'APPROVED',
        decision: 'approved',
        comments: 'Document verified and complete.',
        decidedAt: '2025-01-01T13:00:00Z',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('APPROVED');
      expect(body.decision).toBe('approved');
    });

    it('should reject an item with reason', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-123',
        body: JSON.stringify({
          decision: 'rejected',
          comments: 'Document is incomplete.',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      (dynamodbLib.updateApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
        status: 'REJECTED',
        decision: 'rejected',
        comments: 'Document is incomplete.',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('REJECTED');
    });

    it('should request revision with revision notes', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-123',
        body: JSON.stringify({
          decision: 'requires_revision',
          revisionNotes:
            'Please correct the signature field on page 3.',
          comments: 'Needs minor revisions',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      (dynamodbLib.updateApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
        status: 'REVISION_REQUESTED',
        decision: 'requires_revision',
        revisionNotes: 'Please correct the signature field on page 3.',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('REVISION_REQUESTED');
      expect(body.revisionNotes).toBeDefined();
    });

    it('should return 400 for invalid decision type', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-123',
        body: JSON.stringify({
          decision: 'invalid_decision',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('decision');
    });

    it('should return 404 for non-existent approval', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-nonexistent',
        body: JSON.stringify({
          decision: 'approved',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      (dynamodbLib.updateApprovalQueueItem as jest.Mock).mockResolvedValue(
        null
      );

      const response = await handler(event);

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('not found');
    });

    it('should include CORS headers in response', async () => {
      event = {
        httpMethod: 'PUT',
        path: '/approval-queue/appr-123',
        body: JSON.stringify({
          decision: 'approved',
        }),
        headers: { 'Content-Type': 'application/json' },
      } as LambdaProxyEvent;

      (dynamodbLib.updateApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
        status: 'APPROVED',
      });

      const response = await handler(event);

      expect(response.headers['Access-Control-Allow-Origin']).toBe('*');
    });
  });
});
