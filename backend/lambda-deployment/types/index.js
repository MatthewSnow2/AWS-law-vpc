/**
 * TypeScript type definitions for Legal Assistant
 */
// ============================================================================
// Error Types
// ============================================================================
export class ApiError extends Error {
    statusCode;
    message;
    errorCode;
    constructor(statusCode, message, errorCode = "INTERNAL_ERROR") {
        super(message);
        this.statusCode = statusCode;
        this.message = message;
        this.errorCode = errorCode;
        this.name = "ApiError";
    }
}
export class BedrockError extends Error {
    originalError;
    agentId;
    constructor(originalError, agentId) {
        super(`Bedrock error for agent ${agentId}: ${String(originalError)}`);
        this.originalError = originalError;
        this.agentId = agentId;
        this.name = "BedrockError";
    }
}
export class DynamoDBError extends Error {
    tableName;
    originalError;
    constructor(tableName, originalError) {
        super(`DynamoDB error on table ${tableName}: ${String(originalError)}`);
        this.tableName = tableName;
        this.originalError = originalError;
        this.name = "DynamoDBError";
    }
}
export class S3Error extends Error {
    bucket;
    originalError;
    constructor(bucket, originalError) {
        super(`S3 error on bucket ${bucket}: ${String(originalError)}`);
        this.bucket = bucket;
        this.originalError = originalError;
        this.name = "S3Error";
    }
}
//# sourceMappingURL=index.js.map