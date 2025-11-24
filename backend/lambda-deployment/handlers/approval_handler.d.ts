/**
 * GET /approval-queue - List approval items
 * PUT /approval-queue/{approvalId} - Update approval decision
 * Manages approval queue and approval decisions
 */
import { LambdaProxyEvent, LambdaProxyResponse } from "../types/index.js";
/**
 * Lambda handler for approval queue operations
 */
export declare function handler(event: LambdaProxyEvent): Promise<LambdaProxyResponse>;
//# sourceMappingURL=approval_handler.d.ts.map