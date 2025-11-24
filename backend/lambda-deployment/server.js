/**
 * Local development server for Lambda handlers
 * Wraps Lambda functions in Express for local development
 */
import express from 'express';
import cors from 'cors';
import { logger } from './lib/logger.js';
import { handler as chatHandler } from './handlers/chat_handler.js';
import { handler as uploadHandler } from './handlers/upload_handler.js';
import { handler as conversationHandler } from './handlers/conversation_handler.js';
import { handler as workflowHandler } from './handlers/workflow_handler.js';
import { handler as approvalHandler } from './handlers/approval_handler.js';
const app = express();
const port = parseInt(process.env.API_PORT || '3001', 10);
const host = process.env.API_HOST || '0.0.0.0';
// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
/**
 * Convert Express request to Lambda proxy event format
 */
function expressToLambdaEvent(req) {
    return {
        httpMethod: req.method,
        path: req.path,
        queryStringParameters: req.query,
        headers: req.headers,
        body: typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
        requestContext: {
            requestTimeEpoch: Date.now(),
            resourcePath: req.path,
            httpMethod: req.method,
        },
    };
}
/**
 * Wrap Lambda handler for Express
 */
function wrapHandler(handler) {
    return async (req, res) => {
        try {
            const event = expressToLambdaEvent(req);
            const response = await handler(event, {});
            // Parse response
            const statusCode = response.statusCode || 200;
            const body = typeof response.body === 'string'
                ? JSON.parse(response.body)
                : response.body;
            // Set headers
            const headers = response.headers || { 'Content-Type': 'application/json' };
            Object.entries(headers).forEach(([key, value]) => {
                res.setHeader(key, value);
            });
            res.status(statusCode).json(body);
        }
        catch (error) {
            logger.error('Handler error', { error: String(error) });
            res.status(500).json({
                statusCode: 500,
                error: 'Internal Server Error',
                errorCode: 'INTERNAL_ERROR',
            });
        }
    };
}
// Chat message endpoint
app.post('/messages', wrapHandler(chatHandler));
// Document upload endpoint
app.post('/upload', wrapHandler(uploadHandler));
// Conversation endpoints
app.get('/conversations', wrapHandler(conversationHandler));
app.get('/conversations/:id', wrapHandler(conversationHandler));
// Workflow endpoint
app.get('/workflow/:id', wrapHandler(workflowHandler));
// Approval queue endpoints
app.get('/approval-queue', wrapHandler(approvalHandler));
app.put('/approval-queue/:id', wrapHandler(approvalHandler));
// 404 handler
app.use((req, res) => {
    res.status(404).json({
        statusCode: 404,
        error: 'Not Found',
        errorCode: 'NOT_FOUND',
        path: req.path,
    });
});
// Start server
app.listen(port, host, () => {
    logger.info(`Server running on http://${host}:${port}`);
    logger.info('Endpoints:');
    logger.info('  POST   /messages');
    logger.info('  POST   /upload');
    logger.info('  GET    /conversations');
    logger.info('  GET    /conversations/:id');
    logger.info('  GET    /workflow/:id');
    logger.info('  GET    /approval-queue');
    logger.info('  PUT    /approval-queue/:id');
    logger.info('  GET    /health');
});
//# sourceMappingURL=server.js.map