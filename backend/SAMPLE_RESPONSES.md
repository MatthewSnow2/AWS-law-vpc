# Tier 1 KB - Sample API Responses

This document contains actual sample responses from all tested endpoints for reference during development and integration.

---

## 1. Health Check

### Request
```bash
GET http://localhost:3001/health
```

### Response (200 OK)
```json
{
  "status": "ok",
  "timestamp": "2025-11-21T18:49:30.038Z"
}
```

---

## 2. List Documents

### Request
```bash
GET http://localhost:3001/documents
```

### Response (200 OK)
```json
{
  "documents": [
    {
      "documentId": "doc-001",
      "fileName": "Service_Agreement.pdf",
      "documentType": "agreement",
      "uploadedAt": "2025-11-20T02:08:25.356Z",
      "uploadedBy": "system",
      "fileSize": 245000,
      "summary": "Master service agreement outlining terms, conditions, and obligations."
    },
    {
      "documentId": "doc-002",
      "fileName": "NDA_2024.pdf",
      "documentType": "agreement",
      "uploadedAt": "2025-11-19T02:08:25.356Z",
      "uploadedBy": "system",
      "fileSize": 156000,
      "summary": "Non-disclosure agreement protecting confidential information."
    },
    {
      "documentId": "doc-003",
      "fileName": "Contract_Terms.pdf",
      "documentType": "contract",
      "uploadedAt": "2025-11-18T02:08:25.356Z",
      "uploadedBy": "system",
      "fileSize": 312000,
      "summary": "Standard contract terms and conditions for product delivery."
    }
  ],
  "total": 3,
  "stats": {
    "totalSize": 713000,
    "byType": {
      "agreement": 2,
      "contract": 1
    }
  }
}
```

---

## 3. Search - Payment

### Request
```bash
GET http://localhost:3001/documents/search?q=payment
```

### Response (200 OK)
```json
{
  "query": "payment",
  "results": [
    {
      "documentId": "doc-001",
      "fileName": "Service_Agreement.pdf",
      "relevanceScore": 3,
      "excerpt": "...as described in the SOW.\n\n2. PAYMENT TERMS\nPayment shall be due within 30 days of invoice. Late payments subject to 1.5% monthly interest.\n\n3. CONFIDENTIALITY...",
      "s3Uri": "s3://aws-law-vpc-documents-dev/Service_Agreement.pdf"
    },
    {
      "documentId": "doc-003",
      "fileName": "Contract_Terms.pdf",
      "relevanceScore": 1,
      "excerpt": "...aterials and workmanship.\n\n4. PAYMENT\nNet 30 terms. Wire transfer or ACH accepted.\n\n5. DISPUTE RESOLUTION\nDisputes resolved through binding arbitration...",
      "s3Uri": "s3://aws-law-vpc-documents-dev/Contract_Terms.pdf"
    }
  ],
  "total": 2
}
```

---

## 4. Search - Confidentiality

### Request
```bash
GET http://localhost:3001/documents/search?q=confidentiality
```

### Response (200 OK)
```json
{
  "query": "confidentiality",
  "results": [
    {
      "documentId": "doc-002",
      "fileName": "NDA_2024.pdf",
      "relevanceScore": 2,
      "excerpt": "...rty agrees to maintain strict confidentiality and limit disclosure to need-to-know employees.\n\n3. EXCEPTIONS\nInformation already public or independently...",
      "s3Uri": "s3://aws-law-vpc-documents-dev/NDA_2024.pdf"
    },
    {
      "documentId": "doc-001",
      "fileName": "Service_Agreement.pdf",
      "relevanceScore": 1,
      "excerpt": "...to 1.5% monthly interest.\n\n3. CONFIDENTIALITY\nAll confidential information shall remain protected during and after the term.\n\n4. LIABILITY\nProvider li...",
      "s3Uri": "s3://aws-law-vpc-documents-dev/Service_Agreement.pdf"
    }
  ],
  "total": 2
}
```

---

## 5. Search - Liability

### Request
```bash
GET http://localhost:3001/documents/search?q=liability
```

### Response (200 OK)
```json
{
  "query": "liability",
  "results": [
    {
      "documentId": "doc-001",
      "fileName": "Service_Agreement.pdf",
      "relevanceScore": 2,
      "excerpt": "...uring and after the term.\n\n4. LIABILITY\nProvider liability limited to amount paid in preceding 12 months.\n\n5. TERMINATION\nEither party may terminate with...",
      "s3Uri": "s3://aws-law-vpc-documents-dev/Service_Agreement.pdf"
    }
  ],
  "total": 1
}
```

---

## 6. Chat Message - Payment Terms Query

### Request
```bash
POST http://localhost:3001/messages
Content-Type: application/json

{
  "conversationId": "conv-001",
  "userId": "test-user",
  "messageContent": "What are the payment terms in our service agreement?",
  "intent": "search"
}
```

### Response (200 OK)
```json
{
  "messageId": "msg-1763750970169",
  "conversationId": "conv-001",
  "response": "**Your question:** \"What are the payment terms in our service agreement?\"\n\nRELEVANT DOCUMENTS:\n\n- Service_Agreement.pdf: SERVICE AGREEMENT\n\n1. SERVICES\nThe Provider agrees to deliver consulting services as described in the SOW.\n\n2. PAYMENT TERMS\nPayment shall be due with...\n- Contract_Terms.pdf: ...meet specifications detailed in Appendix A.\n\n2. DELIVERY\nDelivery within 30 days of order. Risk transfers upon delivery.\n\n3. WARRANTY\nProduct warrant...\n- NDA_2024.pdf: ...N-DISCLOSURE AGREEMENT\n\n1. DEFINITION OF CONFIDENTIAL INFORMATION\nConfidential Information includes all non-public information disclosed in connection...\n\n**Response:** I found relevant documents above. In production, Claude via Bedrock will provide detailed responses using these documents.",
  "citations": [
    {
      "documentId": "doc-001",
      "documentName": "Service_Agreement.pdf",
      "excerpt": "SERVICE AGREEMENT\n\n1. SERVICES\nThe Provider agrees to deliver consulting services as described in the SOW.\n\n2. PAYMENT TERMS\nPayment shall be due with...",
      "confidence": 0.78
    },
    {
      "documentId": "doc-003",
      "documentName": "Contract_Terms.pdf",
      "excerpt": "...meet specifications detailed in Appendix A.\n\n2. DELIVERY\nDelivery within 30 days of order. Risk transfers upon delivery.\n\n3. WARRANTY\nProduct warrant...",
      "confidence": 0.42
    },
    {
      "documentId": "doc-002",
      "documentName": "NDA_2024.pdf",
      "excerpt": "...N-DISCLOSURE AGREEMENT\n\n1. DEFINITION OF CONFIDENTIAL INFORMATION\nConfidential Information includes all non-public information disclosed in connection...",
      "confidence": 0.18
    }
  ],
  "workflowId": "wf-1763750970170",
  "workflowType": "L2",
  "requiresApproval": false,
  "timestamp": "2025-11-21T18:49:30.169Z"
}
```

### Key Response Fields
- **messageId**: Unique message identifier
- **conversationId**: Links message to conversation thread
- **response**: Generated response with documents and AI commentary
- **citations**: Array of 3 relevant documents with confidence scores
- **workflowType**: "L2" indicates documents were found and used
- **confidence**: Score ranging from 0.18 (low) to 0.78 (high)

---

## 7. Chat Message - Confidentiality Query

### Request
```bash
POST http://localhost:3001/messages
Content-Type: application/json

{
  "conversationId": "conv-002",
  "userId": "test-user",
  "messageContent": "What are the confidentiality obligations?",
  "intent": "search"
}
```

### Response (200 OK)
```json
{
  "messageId": "msg-1763750970193",
  "conversationId": "conv-002",
  "response": "**Your question:** \"What are the confidentiality obligations?\"\n\nRELEVANT DOCUMENTS:\n\n- Service_Agreement.pdf: ...ERVICE AGREEMENT\n\n1. SERVICES\nThe Provider agrees to deliver consulting services as described in the SOW.\n\n2. PAYMENT TERMS\nPayment shall be due withi...\n- NDA_2024.pdf: ...rty agrees to maintain strict confidentiality and limit disclosure to need-to-know employees.\n\n3. EXCEPTIONS\nInformation already public or independent...\n\n**Response:** I found relevant documents above. In production, Claude via Bedrock will provide detailed responses using these documents.",
  "citations": [
    {
      "documentId": "doc-001",
      "documentName": "Service_Agreement.pdf",
      "excerpt": "...ERVICE AGREEMENT\n\n1. SERVICES\nThe Provider agrees to deliver consulting services as described in the SOW.\n\n2. PAYMENT TERMS\nPayment shall be due withi...",
      "confidence": 0.08
    },
    {
      "documentId": "doc-002",
      "documentName": "NDA_2024.pdf",
      "excerpt": "...rty agrees to maintain strict confidentiality and limit disclosure to need-to-know employees.\n\n3. EXCEPTIONS\nInformation already public or independent...",
      "confidence": 0.08
    }
  ],
  "workflowId": "wf-1763750970193",
  "workflowType": "L2",
  "requiresApproval": false,
  "timestamp": "2025-11-21T18:49:30.193Z"
}
```

---

## 8. Error Response - Missing Query Parameter

### Request
```bash
GET http://localhost:3001/documents/search
```

### Response (400 Bad Request)
```json
{
  "error": "Query parameter \"q\" is required",
  "errorCode": "MISSING_QUERY"
}
```

---

## 9. Error Response - Non-existent Endpoint

### Request
```bash
GET http://localhost:3001/invalid
```

### Response (404 Not Found)
```json
{
  "statusCode": 404,
  "error": "Not Found",
  "errorCode": "NOT_FOUND",
  "path": "/invalid"
}
```

---

## Response Structure Patterns

### Citation Object
```json
{
  "documentId": "string",         // Unique document identifier
  "documentName": "string",       // Filename for display
  "excerpt": "string",            // Text snippet from document
  "confidence": number            // 0.0 to 1.0 confidence score
}
```

### Search Result Object
```json
{
  "documentId": "string",         // Unique document identifier
  "fileName": "string",           // Original filename
  "relevanceScore": number,       // Numeric ranking score
  "excerpt": "string",            // Text snippet showing match
  "s3Uri": "string"              // S3 path to document
}
```

### Message Response Object
```json
{
  "messageId": "string",          // Unique message identifier
  "conversationId": "string",     // Conversation thread ID
  "response": "string",           // Full response text
  "citations": [object],          // Array of citation objects
  "workflowId": "string",         // Workflow execution ID
  "workflowType": "string",       // "L1" or "L2"
  "requiresApproval": boolean,    // Approval queue flag
  "timestamp": "string"           // ISO 8601 timestamp
}
```

---

## Testing with curl

### Test Health
```bash
curl http://localhost:3001/health
```

### Test Documents List
```bash
curl http://localhost:3001/documents
```

### Test Search
```bash
curl "http://localhost:3001/documents/search?q=payment"
curl "http://localhost:3001/documents/search?q=confidentiality"
curl "http://localhost:3001/documents/search?q=liability"
```

### Test Chat Messages
```bash
curl -X POST http://localhost:3001/messages \
  -H "Content-Type: application/json" \
  -d '{"conversationId":"conv-001","userId":"test","messageContent":"What are the payment terms?","intent":"search"}'
```

---

## Integration Notes

### For Frontend Integration
1. All endpoints return JSON responses
2. HTTP status codes follow standard conventions (200, 400, 404)
3. Error responses include an `errorCode` field for programmatic handling
4. Confidence scores range from 0.0 to 1.0 and can be used for UI styling
5. Timestamps are ISO 8601 format (UTC)

### For Production Integration with Bedrock
1. Replace mock response text with actual Bedrock Agent invocation
2. Use citations array structure for display
3. Implement confidence score thresholds for filtering
4. Handle Bedrock errors gracefully with fallback responses
5. Log all message interactions for audit trail

### Performance Expectations
- Health check: <10ms
- Document listing: <5ms
- Search operations: <5ms
- Message processing: <10ms
- All endpoints: <100ms in production

---

**Document Generated**: November 21, 2025
**Test Environment**: localhost:3001
**Server Version**: Express.js 5.1.0
