/**
 * Mock development server for frontend testing
 * Includes S3 KB simulation for cost-optimized RAG
 */

import express from 'express';
import cors from 'cors';

const app = express();
const port = parseInt(process.env.API_PORT || '3001', 10);
const host = process.env.API_HOST || '0.0.0.0';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mock S3 Knowledge Base with sample documents
const knowledgeBase = {
  'doc-001': {
    documentId: 'doc-001',
    fileName: 'Service_Agreement.pdf',
    documentType: 'agreement',
    uploadedAt: new Date(Date.now() - 86400000).toISOString(),
    uploadedBy: 'system',
    fileSize: 245000,
    summary: 'Master service agreement outlining terms, conditions, and obligations.',
    tags: ['agreement', 'terms', 'conditions', 'services'],
    content: `SERVICE AGREEMENT

1. SERVICES
The Provider agrees to deliver consulting services as described in the SOW.

2. PAYMENT TERMS
Payment shall be due within 30 days of invoice. Late payments subject to 1.5% monthly interest.

3. CONFIDENTIALITY
All confidential information shall remain protected during and after the term.

4. LIABILITY
Provider liability limited to amount paid in preceding 12 months.

5. TERMINATION
Either party may terminate with 30 days written notice.`,
  },
  'doc-002': {
    documentId: 'doc-002',
    fileName: 'NDA_2024.pdf',
    documentType: 'agreement',
    uploadedAt: new Date(Date.now() - 172800000).toISOString(),
    uploadedBy: 'system',
    fileSize: 156000,
    summary: 'Non-disclosure agreement protecting confidential information.',
    tags: ['nda', 'confidential', 'protection', 'legal'],
    content: `NON-DISCLOSURE AGREEMENT

1. DEFINITION OF CONFIDENTIAL INFORMATION
Confidential Information includes all non-public information disclosed in connection with business discussions.

2. OBLIGATIONS
Receiving party agrees to maintain strict confidentiality and limit disclosure to need-to-know employees.

3. EXCEPTIONS
Information already public or independently developed is excluded.

4. RETURN OF INFORMATION
Upon request or termination, all confidential information shall be returned.

5. TERM
Confidentiality obligations survive for 3 years post-termination.`,
  },
  'doc-003': {
    documentId: 'doc-003',
    fileName: 'Contract_Terms.pdf',
    documentType: 'contract',
    uploadedAt: new Date(Date.now() - 259200000).toISOString(),
    uploadedBy: 'system',
    fileSize: 312000,
    summary: 'Standard contract terms and conditions for product delivery.',
    tags: ['contract', 'terms', 'delivery', 'warranty'],
    content: `PRODUCT DELIVERY CONTRACT

1. PRODUCT SPECIFICATIONS
Products shall meet specifications detailed in Appendix A.

2. DELIVERY
Delivery within 30 days of order. Risk transfers upon delivery.

3. WARRANTY
Product warranted for 12 months against defects in materials and workmanship.

4. PAYMENT
Net 30 terms. Wire transfer or ACH accepted.

5. DISPUTE RESOLUTION
Disputes resolved through binding arbitration.

6. GOVERNING LAW
This agreement governed by State law.`,
  },
};

// Mock data storage
const mockMessages = {};

/**
 * Search knowledge base by keyword
 */
function searchKB(query) {
  const terms = query.toLowerCase().split(/\s+/);
  const results = [];

  for (const [docId, doc] of Object.entries(knowledgeBase)) {
    let score = 0;

    // Check filename
    const fileNameLower = doc.fileName.toLowerCase();
    for (const term of terms) {
      if (fileNameLower.includes(term)) score += 10;
    }

    // Check summary
    if (doc.summary) {
      const summaryLower = doc.summary.toLowerCase();
      for (const term of terms) {
        if (summaryLower.includes(term)) score += 5;
      }
    }

    // Check tags
    if (doc.tags) {
      for (const tag of doc.tags) {
        if (tag.toLowerCase().includes(terms[0])) score += 8;
      }
    }

    // Check content
    const contentLower = doc.content.toLowerCase();
    for (const term of terms) {
      const matches = (contentLower.match(new RegExp(term, 'g')) || []).length;
      score += Math.min(matches, 3);
    }

    if (score > 0) {
      results.push({
        documentId: doc.documentId,
        fileName: doc.fileName,
        relevanceScore: score,
        excerpt: extractExcerpt(doc.content, terms),
        s3Uri: `s3://aws-law-vpc-documents-dev/${doc.fileName}`,
      });
    }
  }

  return results.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, 3);
}

/**
 * Extract excerpt from content
 */
function extractExcerpt(content, terms, length = 150) {
  const lowerContent = content.toLowerCase();
  let bestIndex = content.length;

  for (const term of terms) {
    const index = lowerContent.indexOf(term);
    if (index !== -1 && index < bestIndex) {
      bestIndex = index;
    }
  }

  const start = Math.max(0, bestIndex - 30);
  const end = Math.min(content.length, start + length);
  const excerpt = content.substring(start, end).trim();

  return (start > 0 ? '...' : '') + excerpt + (end < content.length ? '...' : '');
}

// POST /messages - Chat message handler with S3 KB search
app.post('/messages', (req, res) => {
  const { conversationId, userId, messageContent, intent } = req.body;

  // Initialize conversation if needed
  if (!mockMessages[conversationId]) {
    mockMessages[conversationId] = [];
  }

  const messageId = `msg-${Date.now()}`;
  const timestamp = new Date().toISOString();

  // Search knowledge base for relevant documents
  const relevantDocs = searchKB(messageContent);

  // Build context from documents
  let context = '';
  const citations = [];

  if (relevantDocs.length > 0) {
    context = '\n\nRELEVANT DOCUMENTS:\n';
    for (const doc of relevantDocs) {
      context += `\n- ${doc.fileName}: ${doc.excerpt}`;
      citations.push({
        documentId: doc.documentId,
        documentName: doc.fileName,
        excerpt: doc.excerpt,
        confidence: Math.min(doc.relevanceScore / 50, 1),
      });
    }
  }

  // Simulate AI response based on intent
  let response = '';
  switch (intent) {
    case 'summarize':
      response = `**Summary of your query:** "${messageContent}"${context}\n\n**Summary:** This is a mock summarization. In production, Claude via Bedrock would generate actual summaries using the documents above.`;
      break;
    case 'analyze':
      response = `**Analysis requested:** "${messageContent}"${context}\n\n**Analysis:** Based on the relevant documents found, here is an analysis. In production, Claude would provide detailed legal analysis using Bedrock.`;
      break;
    case 'draft':
      response = `**Draft request:** "${messageContent}"${context}\n\n**Draft:** A mock draft would appear here. In production, Claude would generate a draft based on the documents and your requirements.`;
      break;
    default:
      response = `**Your question:** "${messageContent}"${context}\n\n**Response:** ${relevantDocs.length > 0 ? 'I found relevant documents above.' : 'No documents found for this query.'} In production, Claude via Bedrock will provide detailed responses using these documents.`;
  }

  const mockResponse = {
    messageId,
    conversationId,
    response,
    citations: citations.length > 0 ? citations : undefined,
    workflowId: `wf-${Date.now()}`,
    workflowType: relevantDocs.length > 0 ? 'L2' : 'L1',
    requiresApproval: false,
    timestamp,
  };

  // Store in memory
  mockMessages[conversationId].push({
    messageId,
    conversationId,
    timestamp,
    role: 'assistant',
    content: response,
  });

  res.json(mockResponse);
});

// POST /upload - Document upload handler
app.post('/upload', (req, res) => {
  const { conversationId, matterId, fileName } = req.body;

  res.json({
    uploadId: `upload-${Date.now()}`,
    documentId: `doc-${Date.now()}`,
    s3Uri: `s3://aws-law-vpc-documents-dev/${fileName}`,
    fileName,
    status: 'ready',
    indexingWorkflowId: `index-${Date.now()}`,
  });
});

// GET /conversations - List conversations
app.get('/conversations', (req, res) => {
  res.json({
    conversations: [
      {
        conversationId: 'conv-1',
        userId: 'default-user',
        title: 'Contract Review',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        updatedAt: new Date().toISOString(),
        messageCount: 3,
        lastMessage: 'Please review section 5.',
      },
      {
        conversationId: 'conv-2',
        userId: 'default-user',
        title: 'Document Analysis',
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000).toISOString(),
        messageCount: 5,
        lastMessage: 'The analysis is complete.',
      },
    ],
  });
});

// GET /conversations/:id - Get conversation details
app.get('/conversations/:id', (req, res) => {
  const { id } = req.params;

  res.json({
    conversation: {
      conversationId: id,
      userId: 'default-user',
      title: 'Conversation ' + id,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date().toISOString(),
      messageCount: 2,
    },
    messages: mockMessages[id] || [
      {
        messageId: 'msg-1',
        conversationId: id,
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        role: 'user',
        content: 'Hello, can you help me with this document?',
      },
      {
        messageId: 'msg-2',
        conversationId: id,
        timestamp: new Date(Date.now() - 1500000).toISOString(),
        role: 'assistant',
        content: 'Of course! I can help you analyze or summarize documents. What would you like me to do?',
      },
    ],
    documents: [
      {
        documentId: 'doc-1',
        matterId: 'matter-1',
        fileName: 'example.pdf',
        uploadedBy: 'user-1',
        uploadedAt: new Date(Date.now() - 3600000).toISOString(),
        s3Uri: 's3://bucket/example.pdf',
        documentType: 'contract',
        status: 'indexed',
        pageCount: 15,
        fileSize: 256000,
      },
    ],
  });
});

// GET /workflow/:id - Get workflow status
app.get('/workflow/:id', (req, res) => {
  const { id } = req.params;

  res.json({
    workflowId: id,
    conversationId: 'conv-1',
    workflowType: 'L1',
    status: 'COMPLETED',
    startedAt: new Date(Date.now() - 10000).toISOString(),
    completedAt: new Date().toISOString(),
    result: 'Workflow completed successfully',
  });
});

// GET /approval-queue - Get pending approvals
app.get('/approval-queue', (req, res) => {
  res.json({
    approvalItems: [
      {
        approvalId: 'appr-1',
        workflowId: 'wf-1',
        status: 'PENDING',
        contentType: 'draft',
        preview: 'This is a draft contract section...',
        createdAt: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        approvalId: 'appr-2',
        workflowId: 'wf-2',
        status: 'PENDING',
        contentType: 'analysis',
        preview: 'Legal analysis of the agreement...',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
  });
});

// PUT /approval-queue/:id - Update approval
app.put('/approval-queue/:id', (req, res) => {
  const { id } = req.params;
  const { decision, comments } = req.body;

  res.json({
    approvalId: id,
    decision,
    decidedAt: new Date().toISOString(),
    comments,
    status: decision === 'approved' ? 'APPROVED' : decision === 'rejected' ? 'REJECTED' : 'REQUIRES_REVISION',
  });
});

// GET /documents - List documents in knowledge base
app.get('/documents', (req, res) => {
  const documents = Object.values(knowledgeBase).map((doc) => ({
    documentId: doc.documentId,
    fileName: doc.fileName,
    documentType: doc.documentType,
    uploadedAt: doc.uploadedAt,
    uploadedBy: doc.uploadedBy,
    fileSize: doc.fileSize,
    summary: doc.summary,
  }));

  res.json({
    documents,
    total: documents.length,
    stats: {
      totalSize: documents.reduce((sum, d) => sum + d.fileSize, 0),
      byType: documents.reduce((acc, d) => {
        acc[d.documentType] = (acc[d.documentType] || 0) + 1;
        return acc;
      }, {}),
    },
  });
});

// GET /documents/search - Search knowledge base
app.get('/documents/search', (req, res) => {
  const query = req.query.q || '';

  if (!query) {
    return res.status(400).json({
      error: 'Query parameter "q" is required',
      errorCode: 'MISSING_QUERY',
    });
  }

  const results = searchKB(query);

  res.json({
    query,
    results,
    total: results.length,
  });
});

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
  console.log(`\n✨ MOCK Backend Server running on http://${host}:${port}`);
  console.log('\n📝 Endpoints:');
  console.log('  POST   /messages');
  console.log('  POST   /upload');
  console.log('  GET    /conversations');
  console.log('  GET    /conversations/:id');
  console.log('  GET    /workflow/:id');
  console.log('  GET    /approval-queue');
  console.log('  PUT    /approval-queue/:id');
  console.log('  GET    /health\n');
  console.log('⚠️  This is a MOCK server for frontend testing.');
  console.log('    Deploy to AWS Lambda/API Gateway for production.\n');
});
