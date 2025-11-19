/**
 * Integration tests for upload_handler
 */

import { handler } from '../upload_handler';
import { LambdaProxyEvent } from '../../types';

jest.mock('../../lib/s3');
jest.mock('../../lib/dynamodb');
jest.mock('../../lib/logger');

import * as s3Lib from '../../lib/s3';
import * as dynamodbLib from '../../lib/dynamodb';

describe('Upload Handler', () => {
  let event: LambdaProxyEvent;

  beforeEach(() => {
    process.env.DOCUMENTS_TABLE = 'test-documents';
    process.env.APPROVAL_QUEUE_TABLE = 'test-approval-queue';
    process.env.DOCUMENTS_BUCKET = 'test-documents-bucket';
    process.env.LOG_LEVEL = 'debug';
    process.env.MAX_FILE_SIZE_MB = '50';

    // Simulating multipart form data (base64 encoded for test)
    event = {
      httpMethod: 'POST',
      path: '/upload',
      body: Buffer.from(
        '--boundary\r\nContent-Disposition: form-data; name="conversationId"\r\n\r\nconv-123\r\n--boundary\r\nContent-Disposition: form-data; name="matterId"\r\n\r\nmatter-456\r\n--boundary\r\nContent-Disposition: form-data; name="fileName"\r\n\r\ncontract.pdf\r\nContent-Disposition: form-data; name="fileContent"; filename="contract.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4 mock content\r\n--boundary--'
      ).toString('base64'),
      isBase64Encoded: true,
      headers: {
        'Content-Type': 'multipart/form-data; boundary=boundary',
      },
    } as LambdaProxyEvent;

    jest.clearAllMocks();
  });

  describe('POST /upload', () => {
    it('should upload PDF and create approval queue item', async () => {
      (s3Lib.uploadDocument as jest.Mock).mockResolvedValue(
        's3://test-documents-bucket/RAW_CONTRACTS/doc-123.pdf'
      );

      (dynamodbLib.saveDocument as jest.Mock).mockResolvedValue({
        documentId: 'doc-123',
        fileName: 'contract.pdf',
        conversationId: 'conv-123',
      });

      (dynamodbLib.createApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
        status: 'PENDING',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.documentId).toBeDefined();
      expect(body.fileName).toBe('contract.pdf');
      expect(body.approvalId).toBeDefined();
    });

    it('should reject non-PDF/DOCX files', async () => {
      event.body = Buffer.from(
        'multipart form with .exe file'
      ).toString('base64');

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('file type');
    });

    it('should reject files exceeding size limit', async () => {
      // File size would be > 50MB
      const largeContent = 'x'.repeat(51 * 1024 * 1024);
      event.body = Buffer.from(largeContent).toString('base64');

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('size');
    });

    it('should handle S3 upload errors', async () => {
      (s3Lib.uploadDocument as jest.Mock).mockRejectedValue(
        new Error('S3 bucket not accessible')
      );

      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });

    it('should return 400 for missing required fields', async () => {
      event.body = Buffer.from(
        'form-data with only conversationId'
      ).toString('base64');

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBeDefined();
    });

    it('should support DOCX files', async () => {
      event.body = Buffer.from('multipart with .docx file').toString('base64');

      (s3Lib.uploadDocument as jest.Mock).mockResolvedValue(
        's3://test-documents-bucket/RAW_CONTRACTS/doc-123.docx'
      );

      (dynamodbLib.saveDocument as jest.Mock).mockResolvedValue({
        documentId: 'doc-123',
        fileName: 'legal-doc.docx',
      });

      (dynamodbLib.createApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.fileName).toContain('.docx');
    });

    it('should include CORS headers in response', async () => {
      (s3Lib.uploadDocument as jest.Mock).mockResolvedValue(
        's3://test-documents-bucket/RAW_CONTRACTS/doc-123.pdf'
      );

      (dynamodbLib.saveDocument as jest.Mock).mockResolvedValue({
        documentId: 'doc-123',
      });

      (dynamodbLib.createApprovalQueueItem as jest.Mock).mockResolvedValue({
        approvalId: 'appr-123',
      });

      const response = await handler(event);

      expect(response.headers['Access-Control-Allow-Origin']).toBe('*');
    });
  });
});
