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

### Step 3: Configure Agent L1 (Post-Creation)

After you click "Create agent", you'll see the agent details page with several new sections:

**Recommended Settings for Legal Research Agent:**

1. **Memory** (scroll to find it)
   - **Enable**: YES (recommended for legal Q&A)
   - Reason: Allows agent to retain context across multiple sessions, recall past legal analyses

2. **Code Interpreter** (in Additional settings)
   - **Enable**: NO (not needed)

3. **User Input** (in Additional settings)
   - **Enable**: NO (for now - can enable later if needed for approval workflows)

4. **Guardrails** (in Guardrail details section)
   - **Skip for now** - optional safety feature

5. **Action Groups**
   - **Skip for now** - not needed for Knowledge Base-only setup

6. **Orchestration Strategy**
   - **Keep default** - use AWS's advanced prompts unless you have specific customization needs

7. **Knowledge Bases** (scroll down)
   - **Status**: Empty right now (Knowledge Base doesn't exist yet)
   - **Action**: Leave this for now - we'll add it after creating the Knowledge Base

8. **Click "Save"** at bottom of page to save these settings

**Note**: You'll come back to attach the Knowledge Base after creating it in Part 3.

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

### Step 3: Configure Agent L2 (Post-Creation)

After you click "Create agent", you'll see the agent details page:

**Recommended Settings for Document Operations Agent:**

1. **Memory** (scroll to find it)
   - **Enable**: NO (optional for this agent - it's more orchestration-focused than conversational)
   - Reason: Not critical for workflow routing and intake management

2. **Code Interpreter** (in Additional settings)
   - **Enable**: NO

3. **User Input** (in Additional settings)
   - **Enable**: YES (optional - can request clarification during routing)

4. **Guardrails**
   - **Skip for now** - optional

5. **Action Groups**
   - **Skip for now** - not needed for initial setup

6. **Orchestration Strategy**
   - **Keep default**

7. **Knowledge Bases**
   - **Status**: Empty (Agent L2 doesn't need a knowledge base)
   - **Action**: Leave blank

8. **Click "Save"** at bottom of page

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

Now that the Knowledge Base is created, you need to attach it to Agent L1:

1. **Go back to Agent L1** (legal-research-agent) in Bedrock console
2. Scroll down to the **"Knowledge bases"** section
3. Click **"Add knowledge base"** button
4. In the dropdown, select: **"legal-kb-aws-law-vpc"**
   - (This is the KB you just created in Part 3)
5. Click **"Associate"** or **"Add"** button (button label may vary)
6. You should now see **"legal-kb-aws-law-vpc"** listed in the Knowledge bases section
7. Click **"Save"** at the bottom of the page to save the agent configuration

**Expected Result**: Agent L1 now has access to your legal documents through the Knowledge Base. When you ask Agent L1 questions about contracts, it will search the Knowledge Base for relevant documents.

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

### Problem: Knowledge Bases section is blank after creating knowledge base
**Solution**: This is normal! The Knowledge Base is created separately, not automatically attached.
- Go to Agent L1 (legal-research-agent)
- Scroll to "Knowledge bases" section
- Click "Add knowledge base" button
- Select "legal-kb-aws-law-vpc" from the dropdown
- Click "Associate" or "Add"
- Click "Save" at the bottom

### Problem: "Idle session timeout" setting - what is it?
**Solution**: This controls how long an agent conversation can remain inactive before timing out (default: 600 seconds / 10 minutes). For legal document analysis:
- **Agent L1**: Leave at default (users may take time reading documents)
- **Agent L2**: Leave at default
This is controlled in Additional settings and doesn't require changes for demo purposes.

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

## New Bedrock Features Reference (AWS Updates)

When you created your agents, you may have noticed several new configuration options in the console. Here's what they do:

### Memory
**What it does**: Allows your agent to remember context across multiple conversations and sessions. The agent can recall past interactions and use that history to inform future responses.

**For our use case**:
- **Agent L1** (Legal Research): **ENABLED** - Beneficial for legal Q&A where context from previous questions helps answer new ones
- **Agent L2** (Document Operations): **DISABLED** - Not critical for workflow orchestration

### Code Interpreter (Additional Settings)
**What it does**: Enables the agent to write, execute, and test code to solve problems.

**For our use case**: **DISABLED** - Not needed for legal document analysis

### User Input (Additional Settings)
**What it does**: Allows the agent to pause and ask the user for clarification or additional information during task execution.

**For our use case**:
- **Agent L1**: Not needed initially
- **Agent L2**: Can enable if you want approval workflows to prompt for confirmation

### Guardrails (Guardrail details section)
**What it does**: Provides content safety filters to block harmful, abusive, or inappropriate content.

**For our use case**: **OPTIONAL** - Recommended for production but not required for demo. You can add later if needed.

### Action Groups
**What it does**: Allows your agent to call external APIs, AWS services, or custom functions. Each action group is a collection of API operations the agent can invoke.

**For our use case**: **NOT NEEDED** initially - Knowledge Base is sufficient for legal document analysis. You could add Action Groups later to:
- Call external legal databases
- Trigger Lambda functions for workflow automation
- Update DynamoDB records

### Orchestration Strategy
**What it does**: Controls how the agent processes information and reasons through problems. AWS provides advanced prompts by default.

**For our use case**: **KEEP DEFAULT** - Unless you have specific customization needs, use AWS's orchestration strategy

### Multi-agent Collaboration
**What it does**: Allows your agent to delegate tasks to other agents and coordinate responses.

**For our use case**: **NOT NEEDED** initially - One legal research agent is sufficient. Could be useful in future if you want specialized agents for different legal domains.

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
