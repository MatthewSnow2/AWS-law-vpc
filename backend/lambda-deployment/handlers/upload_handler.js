/**
 * POST /upload - Document upload handler
 * Handles file uploads, storage, and metadata indexing
 */
import { logger } from "../lib/logger.js";
import * as s3 from "../lib/s3.js";
import * as dynamodb from "../lib/dynamodb.js";
import { successResponse, errorResponse, parseBody, validateRequired, generateId, getCurrentTimestamp, getMimeType, formatFileSize, } from "../lib/utils.js";
import { ApiError } from "../types/index.js";
/**
 * Lambda handler for document uploads
 */
export async function handler(event) {
    try {
        logger.setContext({
            functionName: "DocumentUploadHandler",
            requestId: event.requestContext.requestTimeEpoch.toString(),
        });
        logger.info("Processing document upload", { path: event.path });
        // Parse and validate request
        const body = parseBody(event.body);
        validateRequired(body, ["conversationId", "matterId", "fileName"]);
        if (!body.fileContent) {
            throw new ApiError(400, "File content is required", "MISSING_FILE_CONTENT");
        }
        // Generate document ID
        const documentId = generateId();
        const timestamp = getCurrentTimestamp();
        logger.info("Document upload started", {
            conversationId: body.conversationId,
            matterId: body.matterId,
            fileName: body.fileName,
            documentId,
        });
        // Convert file content to Buffer if needed
        let fileBuffer;
        if (typeof body.fileContent === "string") {
            // Assume base64 encoded
            fileBuffer = Buffer.from(body.fileContent, "base64");
        }
        else {
            fileBuffer = body.fileContent;
        }
        const fileSize = fileBuffer.length;
        const mimeType = getMimeType(body.fileName);
        logger.info("File prepared for upload", {
            documentId,
            fileSize,
            fileSizeFormatted: formatFileSize(fileSize),
            mimeType,
        });
        // Validate file size (max 50MB)
        const MAX_FILE_SIZE = 50 * 1024 * 1024;
        if (fileSize > MAX_FILE_SIZE) {
            throw new ApiError(413, `File size exceeds maximum limit of ${formatFileSize(MAX_FILE_SIZE)}`, "FILE_TOO_LARGE");
        }
        // Upload to S3
        const s3Uri = await s3.uploadDocument("RAW_CONTRACTS", documentId, fileBuffer, mimeType);
        logger.info("Document uploaded to S3", { s3Uri, documentId });
        // Save document metadata to DynamoDB
        const documentMetadata = {
            documentId,
            matterId: body.matterId,
            fileName: body.fileName,
            uploadedBy: event.requestContext.identity.sourceIp,
            uploadedAt: timestamp,
            s3Uri,
            documentType: body.documentType || "other",
            status: "processing",
            fileSize,
            pageCount: null, // Would be set after processing
        };
        await dynamodb.saveDocumentMetadata(documentMetadata);
        logger.info("Document metadata saved to DynamoDB", { documentId });
        // Create approval queue entry for processing
        const approvalId = generateId();
        await dynamodb.saveApprovalItem({
            approvalId,
            workflowId: `upload-${documentId}`,
            status: "PENDING",
            contentType: "DOCUMENT_UPLOAD",
            content: JSON.stringify({
                documentId,
                fileName: body.fileName,
                s3Uri,
                documentType: body.documentType,
            }),
            createdAt: timestamp,
        });
        logger.info("Document approval item created", { approvalId, documentId });
        // Prepare response
        const response = {
            uploadId: documentId,
            documentId,
            s3Uri,
            fileName: body.fileName,
            status: "processing",
            indexingWorkflowId: approvalId,
        };
        logger.info("Document upload completed successfully", { documentId, s3Uri });
        return successResponse(201, response);
    }
    catch (error) {
        logger.error("Document upload handler failed", error);
        return errorResponse(error);
    }
}
/**
 * Validate uploaded file
 */
function validateFile(fileName, fileSize) {
    const allowedExtensions = ["pdf", "docx", "doc", "txt"];
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (!ext || !allowedExtensions.includes(ext)) {
        throw new ApiError(400, `File type not allowed. Supported: ${allowedExtensions.join(", ")}`, "INVALID_FILE_TYPE");
    }
    if (fileSize === 0) {
        throw new ApiError(400, "File is empty", "EMPTY_FILE");
    }
}
//# sourceMappingURL=upload_handler.js.map