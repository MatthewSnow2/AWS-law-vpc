/**
 * POST /messages - Chat message handler
 * Processes user messages, determines intent, and triggers workflows
 */
import { LambdaProxyEvent, LambdaProxyResponse } from "../types/index.js";
/**
 * Lambda handler for chat messages
 */
export declare function handler(event: LambdaProxyEvent): Promise<LambdaProxyResponse>;
/**
 * Handler for OPTIONS requests (CORS preflight)
 */
export declare function optionsHandler(): Promise<LambdaProxyResponse>;
//# sourceMappingURL=chat_handler.d.ts.map