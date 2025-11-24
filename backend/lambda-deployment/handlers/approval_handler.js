/**
 * GET /approval-queue - List approval items
 * PUT /approval-queue/{approvalId} - Update approval decision
 * Manages approval queue and approval decisions
 */
import { logger } from "../lib/logger.js";
import * as dynamodb from "../lib/dynamodb.js";
import { successResponse, errorResponse, parseBody, validateRequired, getCurrentTimestamp, } from "../lib/utils.js";
import { ApiError } from "../types/index.js";
/**
 * Lambda handler for approval queue operations
 */
export async function handler(event) {
    try {
        logger.setContext({
            functionName: "ApprovalQueueHandler",
            requestId: event.requestContext.requestTimeEpoch.toString(),
        });
        logger.info("Processing approval queue request", {
            path: event.path,
            method: event.httpMethod,
        });
        // Route based on method and path
        if (event.httpMethod === "GET") {
            return await handleListApprovals(event);
        }
        else if (event.httpMethod === "PUT") {
            return await handleApprovalDecision(event);
        }
        else {
            throw new ApiError(405, `Method not allowed: ${event.httpMethod}`, "METHOD_NOT_ALLOWED");
        }
    }
    catch (error) {
        logger.error("Approval queue handler failed", error);
        return errorResponse(error);
    }
}
/**
 * List approval items
 */
async function handleListApprovals(event) {
    try {
        const status = event.queryStringParameters?.status;
        const limit = event.queryStringParameters?.limit
            ? parseInt(event.queryStringParameters.limit, 10)
            : 20;
        logger.info("Listing approval items", { status, limit });
        const approvalItems = await dynamodb.listApprovalQueue(status, { limit });
        const response = {
            approvalItems: approvalItems.map((item) => ({
                approvalId: item.approvalId,
                workflowId: item.workflowId,
                status: item.status,
                contentType: item.contentType,
                createdAt: item.createdAt,
                decidedAt: item.decidedAt,
                preview: item.content ? item.content.substring(0, 200) : null,
            })),
            count: approvalItems.length,
            filterStatus: status,
        };
        logger.info("Approval items listed successfully", {
            count: approvalItems.length,
            status,
        });
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Failed to list approval items", error);
        throw error;
    }
}
/**
 * Update approval decision
 */
async function handleApprovalDecision(event) {
    try {
        const approvalId = event.pathParameters?.approvalId;
        if (!approvalId) {
            throw new ApiError(400, "Approval ID is required", "MISSING_APPROVAL_ID");
        }
        const body = parseBody(event.body);
        validateRequired(body, ["decision"]);
        const validDecisions = ["approved", "rejected", "requires_revision"];
        if (!validDecisions.includes(body.decision)) {
            throw new ApiError(400, `Invalid decision. Valid options: ${validDecisions.join(", ")}`, "INVALID_DECISION");
        }
        logger.info("Processing approval decision", {
            approvalId,
            decision: body.decision,
        });
        // Map decision to workflow status
        const statusMap = {
            approved: "APPROVED",
            rejected: "REJECTED",
            requires_revision: "REQUIRES_REVISION",
        };
        const timestamp = getCurrentTimestamp();
        // Update approval item
        const updates = {
            decidedAt: timestamp,
            decisionComments: body.comments,
        };
        if (body.revisedContent) {
            updates.revisedContent = body.revisedContent;
        }
        await dynamodb.updateApprovalStatus(approvalId, statusMap[body.decision], updates);
        logger.info("Approval decision saved", {
            approvalId,
            decision: body.decision,
        });
        const response = {
            approvalId,
            decision: body.decision,
            timestamp,
            message: `Approval ${body.decision}`,
        };
        return successResponse(200, response);
    }
    catch (error) {
        logger.error("Failed to process approval decision", error);
        throw error;
    }
}
//# sourceMappingURL=approval_handler.js.map