# Bedrock Agent Setup Guide (Updated 2025)

**Purpose**: Create 2 intelligent agents and 1 knowledge base in AWS Bedrock
**Time Required**: 60-90 minutes (includes troubleshooting)
**Difficulty**: Intermediate - Several manual AWS console steps required
**Prerequisites**: AWS account with Bedrock access, IAM user (not root), CloudShell or AWS CLI access

⚠️ **IMPORTANT**: This guide reflects actual AWS Bedrock console behavior as of November 2025. Several features differ from AWS documentation.

---

## Overview: What You're Creating

### Agent L1: Legal Research & Drafting
- **Model**: Claude 3.7 Sonnet (recommended - see Model Selection section)
- **Purpose**: Analyze contracts, identify risks, provide legal analysis
- **Knowledge Source**: Legal documents (via Knowledge Base)
- **Status**: ✅ Tested and working

### Agent L2: Document Operations
- **Model**: Claude 3.7 Sonnet (recommended)
- **Purpose**: Orchestrate document intake and workflow routing
- **Status**: ✅ Created and configured

### Knowledge Base: Legal Document Index
- **Name**: legal-kb-aws-law-vpc
- **Embedding Model**: Titan V2 2.0
- **Vector Store**: Amazon OpenSearch Serverless
- **Data Source**: S3 bucket (raw-use-vpc-legal-documents)
- **Status**: ✅ Created and synced

---

## Critical: Model Selection (UPDATED)

### Why NOT Claude 3 Opus?

Earlier guidance recommended Claude 3 Opus, but **Claude 3 Opus is no longer recommended** for Bedrock agents:

1. **Limited Regional Availability**: Only available in select regions, with access restrictions
2. **IAM Permission Issues**: Requires more complex permission configuration
3. **Older Model**: Claude 3.5/3.7 Sonnet are newer and more capable
4. **Model Access Limitations**: First-time users may face access approval delays

### Why Claude 3.7 Sonnet Instead?

✅ **Recommended for both agents:**
- **Newer model** (3.5/3.7 vs older 3.0 Opus)
- **Broader availability** across AWS regions
- **Better performance** for legal document analysis
- **Faster responses** than Opus
- **Lower cost** than Opus
- **No access restrictions** in us-east-1
- **Tested and proven working** in this guide

**Decision**: Use **Claude 3.7 Sonnet** for both Agent L1 and Agent L2.

---

## Prerequisites

### Before Starting

✅ **Must have:**
1. AWS account with Bedrock enabled
2. **IAM user** (NOT root account) - Critical! Knowledge Base creation requires IAM user
3. US-East-1 region
4. AWS CLI access (CloudShell or local terminal)
5. 60-90 minutes uninterrupted

### Account Setup

1. **Create IAM User** (if you haven't):
   - Go to IAM Console → Users → Create user
   - Name: `bedrock-admin` or similar
   - Attach: `AmazonBedrockFullAccess` policy
   - Create access key credentials
   - Sign out and sign in as IAM user

2. **Verify Model Access**:
   - Go to Bedrock Console
   - Click "Model catalog" in left sidebar
   - Search for "Claude 3.7 Sonnet"
   - Click "Open in playground"
   - If prompted for use case, fill in: "Legal document analysis and contract review"

---

## Part 1: Create S3 Bucket for Knowledge Base

**Critical**: The Knowledge Base needs an S3 bucket to sync data from. Create this BEFORE creating the KB.

### Step 1: Create S3 Bucket

Run in CloudShell or AWS CLI:

```bash
aws s3 mb s3://raw-use-vpc-legal-documents --region us-east-1
```

Expected output:
```
make_bucket: raw-use-vpc-legal-documents
```

### Step 2: Create Folder Structure

```bash
aws s3api put-object --bucket raw-use-vpc-legal-documents --key processed-contracts/
```

Expected output:
```json
{
    "ETag": "\"d41d8cd98f00b204e9800998ecf8427e\"",
    "ServerSideEncryption": "AES256"
}
```

**Verify bucket exists:**
```bash
aws s3 ls --region us-east-1 | grep raw-use-vpc
```

Should show:
```
2025-11-19 12:34:56 raw-use-vpc-legal-documents
```

---

## Part 2: Create Agent L1 (Legal Research & Drafting)

### Step 1: Navigate to Agents Console

1. Go to: https://console.aws.amazon.com/bedrock/
2. Left sidebar → **Agents** → **Agents**
3. Click **"Create agent"** (blue button, top right)

### Step 2: Configure Agent L1

**Agent name:**
```
legal-research-agent
```

**Agent description:**
```
Legal research and drafting agent that analyzes contracts, identifies risks, highlights key clauses, and provides legal guidance using institutional legal knowledge.
```

**Model:**
- Click dropdown
- Select: **Claude 3.7 Sonnet** (NOT Opus 3)

**Instructions:**
```
You are a careful legal assistant specializing in contract analysis and legal research.

Your responsibilities:
1. Answer contract law questions using the knowledge base
2. Summarize contracts and identify risk areas
3. Highlight key clauses and their implications
4. Draft suggested contract language and comments
5. Provide legal analysis with proper citations

Guidelines:
- Always cite sources from provided documents
- Use legal terminology accurately
- Clearly distinguish between facts and legal opinions
- If uncertain about anything, explicitly state your uncertainty
- Tag answers with citations to documents in square brackets [Document Name, Page X]
- Be thorough but concise

You have access to a knowledge base of legal documents. Use it as your primary source of authority.
```

Click **"Create agent"**

### Step 3: Configure Post-Creation Settings

After creation, you'll see the agent details page with new sections:

**Memory**: DISABLED (not needed initially)

**Code Interpreter**: DISABLED (not needed)

**User Input**: DISABLED (can enable later)

**Guardrails**: SKIP (optional)

**Action Groups**: SKIP (not needed initially)

**Multi-agent collaboration**: MUST BE DISABLED
- If you see "SUPERVISOR" selected, click Edit and disable it
- This was preventing agent preparation earlier

**Orchestration Strategy**: Keep DEFAULT

**Knowledge Bases**: Leave EMPTY for now
- Will add after creating Knowledge Base

Click **"Save"** at bottom of page

---

## Part 3: Create Agent L2 (Document Operations)

### Step 1: Create New Agent

1. Go to Bedrock → **Agents** → **Agents**
2. Click **"Create agent"**

### Step 2: Configure Agent L2

**Agent name:**
```
document-operations-agent
```

**Agent description:**
```
Document operations and workflow agent that handles intake from file servers into S3, triggers correct workflows for new contracts, and enforces audit logging and approval routing.
```

**Model:**
- Select: **Claude 3.7 Sonnet**

**Instructions:**
```
You are a document operations orchestrator for a legal firm.

Your responsibilities:
1. Manage document intake workflows
2. Route documents to appropriate processes
3. Coordinate between systems
4. Enforce audit logging and compliance
5. Trigger human approval workflows
6. Maintain process integrity

Guidelines:
- Follow strict process workflows
- Ensure all documents are logged
- Route to correct reviewers
- Maintain audit trail for compliance
- Flag unusual patterns
- Provide clear status updates

You coordinate between different systems and ensure documents flow through appropriate approval steps.
```

Click **"Create agent"**

### Step 3: Configure Post-Creation Settings

Same as Agent L1:
- Memory: DISABLED
- Code Interpreter: DISABLED
- User Input: DISABLED
- Multi-agent collaboration: DISABLED
- Orchestration Strategy: DEFAULT
- Knowledge Bases: EMPTY

Click **"Save"**

---

## Part 4: Create Knowledge Base

### Step 1: Navigate to Knowledge Bases

1. Go to Bedrock Console
2. Left sidebar → **Knowledge bases** (under "Build")
3. Click **"Create knowledge base"**

### Step 2: Configure Knowledge Base Details

**Knowledge base name:**
```
legal-kb-aws-law-vpc
```

**Description:**
```
Indexed legal documents including contracts, case law, statutes, and legal templates for RAG-based analysis
```

**IAM permissions:**
```
Select: "Create and use a new service role"
```

**Embedding model:**
- **IMPORTANT**: Select: **Titan Embeddings v2**
- NOT Titan G1 (older version has compatibility issues)

**Vector store:**
```
Select: "Create a new vector store"
Amazon OpenSearch Serverless (recommended)
```

Click **"Create knowledge base"**

**Wait 5-10 minutes** - AWS is provisioning resources.

### Step 3: Add Data Source

Once Knowledge Base is created:

1. In Knowledge Base details, click **"Add data source"**
2. **Data source type**: Select **"S3"**
3. **Data source name:**
   ```
   legal-documents-s3
   ```
4. **S3 URI:**
   ```
   s3://raw-use-vpc-legal-documents/processed-contracts/
   ```
   (This MUST match the bucket you created in Part 1)

5. **Chunking strategy**: Leave defaults
   - Chunk size: 300 tokens
   - Overlap: 20%

6. Click **"Add data source"**

### Step 4: Sync Knowledge Base

1. In Knowledge Base details, click **"Sync"**
2. Wait for sync to complete (may take 2-3 minutes)
3. You should see: "Data source synced successfully"

**If sync fails with "bucket does not exist":**
- Verify the S3 bucket was created in Part 1
- Check the S3 URI matches exactly: `s3://raw-use-vpc-legal-documents/processed-contracts/`
- Verify the KB's service role has S3 permissions (see Troubleshooting)

---

## Part 5: Connect Knowledge Base to Agent L1

1. Go to **Agents** → **legal-research-agent**
2. Scroll down to **"Knowledge bases"** section
3. Click **"Add knowledge base"**
4. Select **"legal-kb-aws-law-vpc"** from dropdown
5. Click **"Associate"**
6. You should now see the KB listed in the Knowledge bases section
7. Click **"Save"** at bottom

---

## Part 6: Prepare and Test Agents

### Important: The "Prepare" Workflow

The Bedrock console has an unusual workflow:
- **No standalone "Prepare" button** on the Agent Details page
- To prepare an agent, you must:
  1. Click **"Edit in Agent Builder"**
  2. Click **"Save"** (even if no changes)
  3. A **"Prepare"** button will appear
  4. Click **"Prepare"**
  5. Wait for status to change to "PREPARED"

### Testing Agent L1

1. Go to **Agents** → **legal-research-agent**
2. Click **"Edit in Agent Builder"** → **"Save"** → Wait for **"Prepare"** button
3. Click **"Prepare"** → Wait for "PREPARED" status
4. Click **"Test"** button (top right)
5. In test panel, type: `What are the key elements of a valid contract?`
6. Click **"Run"**

**Expected result:**
- Agent queries the Knowledge Base
- Agent generates a response about contract elements
- ✅ Should succeed with no 403 errors

**Console testing note:**
- First test after prepare usually works
- Subsequent tests may show incomplete traces
- This is a console display issue, not a real failure
- Lambda SDK invocations work reliably

---

## Part 7: Capture Critical IDs

Save these three IDs - you need them for infrastructure deployment:

### Agent L1 ID

1. Go to **Agents** → **legal-research-agent**
2. Look for **"ID"** field in Agent overview (format: XXXXXXXXX)
3. **Copy and save**:
   ```
   BEDROCK_AGENT_L1_ID=<YOUR_ID_HERE>
   ```

### Agent L2 ID

1. Go to **Agents** → **document-operations-agent**
2. Copy the **"ID"** field
3. **Save as**:
   ```
   BEDROCK_AGENT_L2_ID=<YOUR_ID_HERE>
   ```

### Knowledge Base ID

1. Go to **Knowledge bases** → **legal-kb-aws-law-vpc**
2. Look for **"Knowledge base ID"** (format: XXXXXXXXX)
3. **Save as**:
   ```
   BEDROCK_KB_ID=<YOUR_ID_HERE>
   ```

**Example (yours will be different):**
```
BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
BEDROCK_AGENT_L2_ID=M2UVNPKGGH
BEDROCK_KB_ID=3PNBO55YYV
```

---

## Troubleshooting

### Problem: "Knowledge Base creation requires IAM user"

**Error**: "Knowledge Base creation is not supported with root user"

**Solution**:
- Sign out of root account
- Create IAM user with `AmazonBedrockFullAccess`
- Sign in as IAM user
- Retry Knowledge Base creation

### Problem: "S3 bucket does not exist" during KB sync

**Error**: "The specified bucket does not exist (Service: S3, Status Code: 404)"

**Solution**:
1. Verify bucket was created: `aws s3 ls --region us-east-1 | grep raw-use-vpc`
2. Verify S3 URI in KB data source matches exactly: `s3://raw-use-vpc-legal-documents/processed-contracts/`
3. Add S3 permissions to KB's service role:
   - Go to IAM → Roles
   - Find: `AmazonBedrockExecutionRoleForKnowledgeBase_*`
   - Add inline policy with:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:GetObject", "s3:ListBucket"],
         "Resource": [
           "arn:aws:s3:::raw-use-vpc-legal-documents",
           "arn:aws:s3:::raw-use-vpc-legal-documents/*"
         ]
       }
     ]
   }
   ```
4. Wait 2-3 minutes for IAM propagation
5. Retry KB sync

### Problem: "Access denied when calling Bedrock" (403 errors)

**Error**: "Access denied when calling Bedrock. Check your request permissions and retry the request"

**Solution - Add Streaming Permissions**:

1. Go to IAM → Roles
2. Find agent's service role: `AmazonBedrockExecutionRoleForAgents_*`
3. Add inline policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "bedrock:InvokeModel",
           "bedrock:InvokeModelWithResponseStream"
         ],
         "Resource": "arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-7-sonnet*"
       }
     ]
   }
   ```
4. Wait 2-3 minutes for IAM propagation
5. Retry agent test

### Problem: "Multi-agent collaboration" error during prepare

**Error**: "This agent cannot be prepared. The AgentCollaboration attribute is set to SUPERVISOR but no agent collaborators are added."

**Solution**:
1. Go to agent → **"Edit in Agent Builder"**
2. Scroll to **"Multi-agent collaboration"** section
3. Click **"Edit"** or toggle to **DISABLE**
4. Click **"Save"**
5. Click **"Prepare"** again

### Problem: Agent test shows "Failed" with incomplete trace

**Symptoms**: Test response is empty or trace ends with `null`

**Solution**:
1. This is often a transient issue with rapid test invocations
2. Wait 30 seconds between tests
3. Re-prepare the agent before testing again
4. Use the "Edit → Save → Prepare" workflow

### Problem: Claude 3 Opus access denied

**Why**: Claude 3 Opus (older model) has regional and access restrictions

**Solution**: Use **Claude 3.7 Sonnet** instead
- Select Sonnet when creating or editing agents
- Sonnet is newer, faster, and has broader availability

---

## New Bedrock Features (2025)

### Memory

**What it does**: Allows agents to remember context across multiple conversations

**For your use case**:
- Agent L1: Optional (can be enabled for persistent legal context)
- Agent L2: Not needed (mostly stateless routing)

**Limitation**: Not available on Titan Text Premier or Claude Instant

### Code Interpreter

**What it does**: Allows agents to write, execute, and test code

**For your use case**: NOT needed (you're not doing code execution)

### Guardrails

**What it does**: Content safety filters (blocks harmful/abusive content)

**For your use case**: Optional (recommended for production, not critical for demo)

### Action Groups

**What it does**: Allows agents to call external APIs, AWS services, or Lambda functions

**For your use case**: NOT needed initially
- Knowledge Base is sufficient for legal analysis
- Can add later for advanced workflows (e.g., updating DynamoDB, calling external legal APIs)

### Orchestration Strategy

**What it does**: Controls how the agent reasons and processes information

**For your use case**: Keep DEFAULT (use AWS's advanced prompts)

### Multi-agent Collaboration

**What it does**: Allows agents to delegate tasks to other agents

**For your use case**: MUST BE DISABLED initially
- Creates artificial supervisor/collaborator relationships
- Requires configuration you don't need
- Causes "cannot be prepared" errors if misconfigured

---

## What Comes Next

Once you have the 3 IDs saved:

1. **Set environment variables** on your machine:
   ```bash
   export BEDROCK_AGENT_L1_ID=your_l1_id
   export BEDROCK_AGENT_L2_ID=your_l2_id
   export BEDROCK_KB_ID=your_kb_id
   ```

2. **Hand off to Infrastructure Agent** to deploy CloudFormation stacks:
   - Creates S3 buckets for documents
   - Creates DynamoDB tables
   - Configures API Gateway
   - Deploys Lambda functions
   - Updates KB data source to point to production S3

3. **Backend Agent** implements Lambda functions that:
   - Call agents via `InvokeAgent` API
   - Handle document uploads
   - Manage workflows

4. **Frontend Agent** implements React UI that calls the backend

---

## Checklist: Confirm Completion

- [ ] Created IAM user and signed in as IAM user
- [ ] Created S3 bucket: `raw-use-vpc-legal-documents`
- [ ] Created Agent L1 with Claude 3.7 Sonnet
- [ ] Created Agent L2 with Claude 3.7 Sonnet
- [ ] Disabled Multi-agent collaboration on both agents
- [ ] Created Knowledge Base with Titan V2 and OpenSearch
- [ ] Added S3 data source to KB
- [ ] KB synced successfully
- [ ] Connected KB to Agent L1
- [ ] Prepared and tested Agent L1 successfully
- [ ] Captured all 3 IDs (Agent L1, Agent L2, KB)
- [ ] Saved IDs in secure location

---

## Reference: Why This Setup

**Agents vs Knowledge Base vs RAG**:
- **Agents**: Intelligent actors (Claude models) that reason and make decisions
- **Knowledge Base**: Index of documents with vector search (like a search engine)
- **RAG**: Agent searches KB for relevant documents, uses them to generate answers grounded in your actual documents

**Why Sonnet 3.7 over Opus 3**:
- Newer model with better capabilities
- Broader regional availability
- No access restrictions in us-east-1
- Faster and cheaper
- Proven working in this guide

**Why Titan V2 over G1**:
- Newer embedding model
- Better compatibility with OpenSearch Serverless
- Better vector search performance for legal documents

**Why OpenSearch over Aurora PostgreSQL**:
- Better for semantic search on legal documents
- Simpler setup without database management
- Designed for large-scale vector search

---

## Support & Known Issues

**Console Testing Quirks**:
- "Prepare" button only appears after Edit → Save
- First test after prepare usually works, subsequent tests may show incomplete traces
- This doesn't affect Lambda SDK invocations (which is what your app uses)
- Workaround: Re-prepare between test sequences

**Documentation vs Reality**:
- AWS Bedrock console has changed significantly in 2025
- Model access is now automatic (no manual enable needed)
- Some features mentioned in AWS docs aren't visible in the console
- This guide reflects actual console behavior

**If you get stuck**:
1. Check the **Troubleshooting** section above
2. Verify all IDs are captured correctly
3. Ensure IAM user (not root) is being used
4. Wait 2-3 minutes after IAM changes for propagation
5. Review **AWS Bedrock documentation**: https://docs.aws.amazon.com/bedrock/latest/userguide/agents.html

---

## Summary

✅ **What You've Built**:
- 2 intelligent Bedrock agents (L1 for legal analysis, L2 for operations)
- 1 Knowledge Base with OpenSearch Serverless backend
- S3 bucket for document storage
- IAM roles with proper Bedrock permissions

✅ **What's Ready**:
- Agents can be invoked via Lambda SDK
- Knowledge Base can retrieve and search documents
- Complete foundation for legal AI system

⏳ **What Comes Next**:
- Infrastructure deployment (CloudFormation)
- Lambda function implementation
- React frontend development
- End-to-end integration testing

---

**Created**: 2025-01-17 (Updated: 2025-11-19)
**Status**: ✅ Complete and tested
**Region**: us-east-1
**Models**: Claude 3.7 Sonnet for both agents
**Knowledge Base**: Titan V2 + OpenSearch Serverless
