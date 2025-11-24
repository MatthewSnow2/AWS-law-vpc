/**
 * GET /workflow/{workflowId} - Workflow status handler
 * Retrieves workflow execution progress and history
 */
import { logger } from "../lib/logger.js";
import * as dynamodb from "../lib/dynamodb.js";
import { successResponse, errorResponse, } from "../lib/utils.js";
import { ApiError } from "../types/index.js";
/**
 * Lambda handler for workflow status queries
 */
export async function handler(event) {
    try {
        logger.setContext({
            functionName: "WorkflowStatusHandler",
            requestId: event.requestContext.requestTimeEpoch.toString(),
        });
        logger.info("Processing workflow status request", { path: event.path });
        // Extract workflow ID from path
        const workflowId = event.pathParameters?.workflowId;
        if (!workflowId) {
            throw new ApiError(400, "Workflow ID is required", "MISSING_WORKFLOW_ID");
        }
        logger.info("Fetching workflow status", { workflowId });
        // Get workflow from DynamoDB
        const workflow = await dynamodb.getWorkflow(workflowId);
        if (!workflow) {
            throw new ApiError(404, `Workflow not found: ${workflowId}`, "WORKFLOW_NOT_FOUND");
        }
        logger.info("Workflow retrieved successfully", {
            workflowId,
            status: workflow.status,
        });
        // Get associated messages for execution history
        let messages = [];
        if (workflow.conversationId) {
            messages = await dynamodb.getConversationMessages(workflow.conversationId, {
                limit: 50,
            });
        }
        // Build execution history from messages
        const executionHistory = messages.map((msg) => ({
            timestamp: msg.timestamp,
            state: msg.role,
            status: "SUCCEEDED",
            output: msg.content,
        }));
        // Prepare response
        const response = {
            workflowId,
            conversationId: workflow.conversationId,
            workflowType: workflow.workflowType,
            status: workflow.status,
            startedAt: workflow.startedAt,
            completedAt: workflow.completedAt,
            result: workflow.result,
            errorMessage: workflow.errorMessage,
            executionHistory,
        };
        logger.info("Workflow status response prepared", {
            workflowId,
            historyCount: executionHistory.length,
        });
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Workflow status handler failed", error);
        return errorResponse(error);
    }
}
//# sourceMappingURL=workflow_handler.js.map