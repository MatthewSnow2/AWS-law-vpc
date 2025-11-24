/**
 * GET /conversations - Conversation list handler
 * GET /conversations/{conversationId} - Get conversation details
 * Lists conversations and retrieves full conversation history
 */
import { logger } from "../lib/logger.js";
import * as dynamodb from "../lib/dynamodb.js";
import { successResponse, errorResponse, validateQueryParams, } from "../lib/utils.js";
import { ApiError } from "../types/index.js";
/**
 * Lambda handler for conversation operations
 */
export async function handler(event) {
    try {
        logger.setContext({
            functionName: "ConversationListHandler",
            requestId: event.requestContext.requestTimeEpoch.toString(),
        });
        logger.info("Processing conversation request", {
            path: event.path,
            method: event.httpMethod,
        });
        // Route based on path
        if (event.pathParameters?.conversationId) {
            return await handleGetConversation(event);
        }
        else {
            return await handleListConversations(event);
        }
    }
    catch (error) {
        logger.error("Conversation handler failed", error);
        return errorResponse(error);
    }
}
/**
 * List conversations for a user
 */
async function handleListConversations(event) {
    try {
        const { userId } = validateQueryParams(event.queryStringParameters, ["userId"]);
        const limit = event.queryStringParameters?.limit
            ? parseInt(event.queryStringParameters.limit, 10)
            : 20;
        const lastEvaluatedKey = event.queryStringParameters?.lastEvaluatedKey
            ? JSON.parse(event.queryStringParameters.lastEvaluatedKey)
            : undefined;
        logger.info("Listing conversations for user", { userId, limit });
        const result = await dynamodb.listUserConversations(userId, {
            limit,
            lastEvaluatedKey,
        });
        const response = {
            conversations: result.conversations,
            count: result.conversations.length,
            lastEvaluatedKey: result.lastEvaluatedKey,
        };
        logger.info("Conversations listed successfully", {
            userId,
            count: result.conversations.length,
        });
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Failed to list conversations", error);
        throw error;
    }
}
/**
 * Get a single conversation with full history
 */
async function handleGetConversation(event) {
    try {
        const conversationId = event.pathParameters?.conversationId;
        if (!conversationId) {
            throw new ApiError(400, "Conversation ID is required", "MISSING_CONVERSATION_ID");
        }
        logger.info("Getting conversation details", { conversationId });
        // Get conversation metadata
        const conversation = await dynamodb.getConversation(conversationId);
        if (!conversation) {
            throw new ApiError(404, `Conversation not found: ${conversationId}`, "CONVERSATION_NOT_FOUND");
        }
        // Get conversation messages
        const messages = await dynamodb.getConversationMessages(conversationId, {
            limit: 100,
        });
        // Get associated documents if matter ID exists
        let documents = [];
        if (conversation.matterId) {
            documents = await dynamodb.listMatterDocuments(conversation.matterId);
        }
        // Format conversation details
        const response = {
            conversation: {
                conversationId: conversation.conversationId,
                userId: conversation.userId,
                matterId: conversation.matterId,
                title: conversation.title,
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
                messageCount: messages.length,
            },
            messages: messages.map((msg) => ({
                messageId: msg.messageId,
                timestamp: msg.timestamp,
                role: msg.role,
                content: msg.content,
                citations: msg.citations,
                workflowType: msg.workflowType,
            })),
            documents: documents.map((doc) => ({
                documentId: doc.documentId,
                fileName: doc.fileName,
                uploadedAt: doc.uploadedAt,
                s3Uri: doc.s3Uri,
                documentType: doc.documentType,
                status: doc.status,
            })),
        };
        logger.info("Conversation retrieved successfully", {
            conversationId,
            messageCount: messages.length,
            documentCount: documents.length,
        });
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Failed to get conversation", error);
        throw error;
    }
}
//# sourceMappingURL=conversation_handler.js.map