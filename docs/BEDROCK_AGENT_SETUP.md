# Bedrock Agent Setup Guide

**Purpose**: Create 2 intelligent agents and 1 knowledge base in AWS Bedrock
**Time Required**: 30-45 minutes
**Difficulty**: Beginner - Step-by-step walkthrough
**Prerequisites**: AWS account with Bedrock access enabled

---

## Overview: What You're Creating

### Agent L1: Legal Research & Drafting
- **Model**: Claude 3 Opus (most capable)
- **Purpose**: Analyze contracts, identify risks, provide legal analysis
- **Knowledge Source**: Your legal documents (via Knowledge Base)
- **Tools**: Document search, matter lookup

### Agent L2: Document Operations
- **Model**: Claude 3.5 Sonnet (fast, capable)
- **Purpose**: Orchestrate document intake and workflow routing
- **Tools**: S3 operations, metadata queries

### Knowledge Base: Legal Document Index
- **Name**: legal-kb-aws-law-vpc
- **Embedding Model**: Titan Embed G1 Text
- **Data Source**: S3 (will be created later)
- **Purpose**: Store indexed legal documents for RAG

---

## Prerequisites

✅ **Before Starting**:
1. AWS account with access to Bedrock
2. US-East-1 region (where you created VPC)
3. Browser (Chrome/Firefox recommended)
4. 30-45 minutes uninterrupted

### Enable Bedrock in Your AWS Account

If you haven't already:

1. **Go to Bedrock Console**:
   - Open AWS Console: https://console.aws.amazon.com/
   - Search for "Bedrock"
   - Click "Amazon Bedrock"

2. **Enable Model Access**:
   - In left sidebar: Click "Model access"
   - Look for:
     - "Claude 3 Opus"
     - "Claude 3.5 Sonnet"
     - "Titan Embed G1 Text" (for embeddings)
   - Click "Manage model access" (top right)
   - Toggle each model to "Enabled"
   - Click "Save changes"
   - Wait 5-10 minutes for activation

3. **Verify Access**:
   - After activation, you should see "Access granted" next to each model

---

## Part 1: Create Agent L1 (Legal Research & Drafting)

### Step 1: Navigate to Agents Console

1. **In AWS Bedrock console**, left sidebar → **Agents** → **Agents**
2. Click **"Create agent"** (blue button, top right)

### Step 2: Configure Basic Agent Properties

**Agent name**:
```
legal-research-agent
```

**Agent description**:
```
Legal research and drafting agent that analyzes contracts, identifies risks, highlights key clauses, and provides legal guidance using institutional legal knowledge.
```

**Model** (dropdown):
```
Select: Claude 3 Opus (Anthropic)
```

**Agent role** (optional, skip for now):
```
Leave blank
```

**Instructions** (critical - paste exactly):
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

**Click "Create agent"**

### Step 3: Add Knowledge Base to Agent L1

After agent is created:

1. **In the agent details page**, scroll down to **"Knowledge bases"** section
2. Click **"Add knowledge base"**
3. You'll see a dialog (Knowledge Base doesn't exist yet - that's normal)
4. **Leave this for now** - we'll add it after creating the Knowledge Base
5. Click **"Save"** at bottom of page

**Note**: You'll come back to this after creating the Knowledge Base.

---

## Part 2: Create Agent L2 (Document Operations)

### Step 1: Create New Agent

1. Go to Bedrock **Agents** → **Agents**
2. Click **"Create agent"** again

### Step 2: Configure Agent L2

**Agent name**:
```
document-operations-agent
```

**Agent description**:
```
Document operations and workflow agent that handles intake from file servers into S3, triggers correct workflows for new contracts, and enforces audit logging and approval routing.
```

**Model** (dropdown):
```
Select: Claude 3.5 Sonnet (Anthropic)
```

**Instructions** (paste exactly):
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

**Click "Create agent"**

### Step 3: Configure Tools for Agent L2 (Optional for Demo)

You can add tools later if needed. For now, just create the agent.

---

## Part 3: Create Knowledge Base (legal-kb-aws-law-vpc)

### Step 1: Navigate to Knowledge Bases

1. In Bedrock console, left sidebar → **Knowledge bases** (or search "knowledge base")
2. Click **"Create knowledge base"**

### Step 2: Configure Knowledge Base

**Knowledge base name**:
```
legal-kb-aws-law-vpc
```

**Description**:
```
Indexed legal documents including contracts, case law, statutes, and legal templates for RAG-based analysis
```

**IAM permissions** (dropdown):
```
Select: "Create and use a new service role"
(This automatically creates the needed IAM role)
```

**Embedding model** (critical):
```
Select: "Titan Embed G1 Text v1.3" (Amazon)
```

**Vector store** (database for embeddings):
```
Select: "Create a new vector store"
This will create an Aurora PostgreSQL instance automatically
```

Click **"Create knowledge base"**

**This may take 5-10 minutes** - AWS is provisioning the database and resources.

### Step 3: Add Data Source to Knowledge Base

Once Knowledge Base is created:

1. In Knowledge Base details, click **"Add data source"**
2. **Data source type**: Select **"S3"**
3. **Data source name**:
   ```
   legal-documents-s3
   ```
4. **S3 URI** (you'll fill this after Infrastructure deploys):
   ```
   s3://aws-law-vpc-legal-documents/processed-contracts/
   ```
5. **Chunking strategy** (leave defaults):
   - Chunk size: 300 tokens
   - Chunk overlap: 20%
6. Click **"Add data source"**

**Note**: The S3 bucket doesn't exist yet. You'll update this after Infrastructure Agent deploys the bucket. For now, we're setting up the structure.

### Step 4: Test Knowledge Base (Optional)

Once created:
1. Click **"Sync"** to prepare the knowledge base
2. You can optionally upload test documents later

---

## Part 4: Connect Knowledge Base to Agent L1

Now that Knowledge Base exists:

1. **Go back to Agent L1** (legal-research-agent)
2. Scroll to **"Knowledge bases"** section
3. Click **"Add knowledge base"**
4. Select **"legal-kb-aws-law-vpc"**
5. Click **"Associate"**
6. Click **"Save"** at bottom

---

## Part 5: Get Agent IDs (Critical!)

You need to capture the Agent IDs for the infrastructure deployment.

### For Agent L1:

1. Go to **Agents** → **legal-research-agent**
2. Look for **"Agent ID"** at the top (format: `XXXXXXXXX`)
3. **Copy and save** this somewhere safe (notepad, password manager, etc.)
4. Label it: `BEDROCK_AGENT_L1_ID=`

### For Agent L2:

1. Go to **Agents** → **document-operations-agent**
2. Look for **"Agent ID"** at the top
3. **Copy and save** this
4. Label it: `BEDROCK_AGENT_L2_ID=`

### For Knowledge Base:

1. Go to **Knowledge bases** → **legal-kb-aws-law-vpc**
2. Look for **"Knowledge base ID"** (format: `XXXXXXXXX`)
3. **Copy and save** this
4. Label it: `BEDROCK_KB_ID=`

**Example of what you'll have**:
```
BEDROCK_AGENT_L1_ID=ABCD1234EF
BEDROCK_AGENT_L2_ID=GHIJ5678KL
BEDROCK_KB_ID=MNOP9012QR
```

---

## Part 6: Optional - Test Agents (Recommended)

### Test Agent L1:

1. Go to **Agents** → **legal-research-agent**
2. Look for **"Test agent"** button (usually top right or after you create)
3. Try asking:
   ```
   What are the key elements of a valid contract?
   ```
4. You may see a response like:
   ```
   "I don't have access to documents yet, but based on legal principles..."
   ```
   This is OK - the Knowledge Base will be populated later.

### Test Agent L2:

1. Go to **Agents** → **document-operations-agent**
2. Test with:
   ```
   How would you process a new contract intake?
   ```

**Note**: Full testing happens after infrastructure deployment when S3/DynamoDB are ready.

---

## Troubleshooting

### Problem: "Model not found" when creating agent
**Solution**: Ensure you enabled model access for Claude 3 Opus and Sonnet (see Prerequisites section)

### Problem: Can't create Knowledge Base
**Solution**:
- Make sure Bedrock is enabled in your region (US-East-1)
- Check IAM permissions (you need bedrock:CreateKnowledgeBase)
- Try refreshing the page and retry

### Problem: Can't find Agent ID
**Solution**:
- Agent ID appears at the top of the agent details page
- If you don't see it, click on the agent name to open details
- It's a short alphanumeric string (about 10 characters)

### Problem: "S3 bucket not found" when adding data source
**Solution**: This is expected - the bucket doesn't exist yet. Infrastructure Agent will create it. You can leave the S3 URI as a placeholder and update it later.

---

## Checklist: Confirm You've Completed Everything

- [ ] Enabled Claude 3 Opus in Bedrock model access
- [ ] Enabled Claude 3.5 Sonnet in Bedrock model access
- [ ] Enabled Titan Embed G1 Text in Bedrock model access
- [ ] Created Agent L1 (legal-research-agent)
- [ ] Created Agent L2 (document-operations-agent)
- [ ] Created Knowledge Base (legal-kb-aws-law-vpc)
- [ ] Connected Knowledge Base to Agent L1
- [ ] Copied Agent L1 ID
- [ ] Copied Agent L2 ID
- [ ] Copied Knowledge Base ID
- [ ] Saved all 3 IDs in a safe location

---

## Next Steps

Once you complete above:

1. **Save the 3 IDs** in a text file or password manager
2. **Set environment variables** on your machine:
   ```bash
   export BEDROCK_AGENT_L1_ID=your_l1_id_here
   export BEDROCK_AGENT_L2_ID=your_l2_id_here
   export BEDROCK_KB_ID=your_kb_id_here
   ```
3. **Push to GitHub** (with the IDs in a `.env.example` file, not actual values)
4. **Hand off to Infrastructure Agent** to deploy CloudFormation stacks
5. **Infrastructure Agent** will:
   - Create S3 bucket (aws-law-vpc-legal-documents)
   - Create DynamoDB tables
   - Configure API Gateway
   - Update Knowledge Base data source to point to S3

---

## Reference: Agent vs Knowledge Base

**Agents**:
- Intelligent actors using Claude models
- Can reason and make decisions
- Have access to Knowledge Base for information

**Knowledge Base**:
- Index of documents (like a search engine)
- Uses Titan embeddings
- Connected to agents as a "tool"
- Data comes from S3 (you upload legal documents there)

**RAG (Retrieval-Augmented Generation)**:
- Agent searches Knowledge Base for relevant documents
- Agent uses those documents to answer questions
- Result is grounded in your actual legal documents

---

## Support

If you get stuck:
1. Check the **Troubleshooting** section above
2. Review **AWS Bedrock documentation**: https://docs.aws.amazon.com/bedrock/latest/userguide/agents.html
3. Reach out - I can help debug

---

**Estimated Time**: 30-45 minutes
**Complexity**: Beginner - just following steps in console
**Next Milestone**: Have 3 IDs ready for Infrastructure deployment

**Ready to start? Go to: AWS Console → Bedrock → Agents → Create agent**

---

**Created**: 2025-01-17
**Status**: ✅ Ready to follow
