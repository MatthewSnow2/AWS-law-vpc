/**
 * POST /messages - Chat message handler
 * Processes user messages, determines intent, and triggers workflows
 */
import { logger } from "../lib/logger.js";
import * as bedrock from "../lib/bedrock.js";
import * as dynamodb from "../lib/dynamodb.js";
import { successResponse, errorResponse, parseBody, validateRequired, generateId, getCurrentTimestamp, determineWorkflowType, sanitizeInput, } from "../lib/utils.js";
/**
 * Lambda handler for chat messages
 */
export async function handler(event) {
    try {
        logger.setContext({
            functionName: "ChatMessageHandler",
            requestId: event.requestContext.requestTimeEpoch.toString(),
        });
        logger.info("Processing chat message", { path: event.path });
        // Parse and validate request
        const body = parseBody(event.body);
        validateRequired(body, ["conversationId", "userId", "messageContent"]);
        const sanitizedContent = sanitizeInput(body.messageContent);
        // Generate message ID
        const messageId = generateId();
        const timestamp = getCurrentTimestamp();
        logger.info("Chat message received", {
            conversationId: body.conversationId,
            userId: body.userId,
            contentLength: sanitizedContent.length,
        });
        // Save user message to DynamoDB
        await dynamodb.saveMessage({
            conversationId: body.conversationId,
            messageId: messageId,
            timestamp_messageId: `${timestamp}#${messageId}`,
            role: "user",
            content: sanitizedContent,
            intent: body.intent || "general",
        });
        // Invoke Bedrock Agent based on intent
        const workflowType = determineWorkflowType(body.intent || "general");
        const agentId = workflowType === "L1"
            ? process.env.BEDROCK_AGENT_L1_ID || ""
            : process.env.BEDROCK_AGENT_L2_ID || "";
        logger.info("Invoking Bedrock agent", { agentId, workflowType });
        let agentResponse = "";
        let citations = [];
        try {
            const result = await bedrock.invokeAgent({
                agentId,
                sessionId: body.conversationId,
                userInput: sanitizedContent,
            });
            agentResponse = result.response;
            citations = result.citations || [];
            logger.info("Agent response received", {
                agentId,
                responseLength: agentResponse.length,
                citationsCount: citations.length,
            });
        }
        catch (error) {
            logger.error("Bedrock agent invocation failed", error);
            // Fallback: generate simple response
            agentResponse = `I received your message about: "${sanitizedContent.substring(0, 50)}". I'm currently processing this request.`;
        }
        // Save assistant response
        const responseMessageId = generateId();
        const responseTimestamp = getCurrentTimestamp();
        await dynamodb.saveMessage({
            conversationId: body.conversationId,
            messageId: responseMessageId,
            timestamp_messageId: `${responseTimestamp}#${responseMessageId}`,
            role: "assistant",
            content: agentResponse,
            citations: citations,
            workflowType,
        });
        // Create or update workflow if needed
        const workflowId = generateId();
        await dynamodb.saveWorkflow({
            workflowId,
            conversationId: body.conversationId,
            userId: body.userId,
            matterId: body.matterId,
            workflowType,
            status: "COMPLETED",
            startedAt: timestamp,
            completedAt: responseTimestamp,
            result: "SUCCESS",
        });
        // Prepare response
        const response = {
            messageId: responseMessageId,
            conversationId: body.conversationId,
            response: agentResponse,
            citations,
            workflowId,
            workflowType,
            requiresApproval: workflowType !== "L1", // L2+ may need approval
            timestamp: responseTimestamp,
        };
        logger.info("Chat message processed successfully", {
            conversationId: body.conversationId,
            messageId: responseMessageId,
        });
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Chat message handler failed", error);
        return errorResponse(error);
    }
}
/**
 * Handler for OPTIONS requests (CORS preflight)
 */
export async function optionsHandler() {
    return {
        statusCode: 200,
        headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type,Authorization",
        },
        body: "",
    };
}
//# sourceMappingURL=chat_handler.js.map