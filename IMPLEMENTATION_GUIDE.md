# Implementation Guide - Legal Assistant

Complete step-by-step guide for implementing, testing, and deploying the Legal Assistant platform.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Backend Implementation](#backend-implementation)
3. [Frontend Implementation](#frontend-implementation)
4. [Infrastructure Deployment](#infrastructure-deployment)
5. [Integration Testing](#integration-testing)
6. [Deployment to Production](#deployment-to-production)

---

## Prerequisites

### Required Tools
- **Node.js 18.x+** - Download from https://nodejs.org/
- **AWS CLI v2** - https://aws.amazon.com/cli/
- **Git** - https://git-scm.com/
- **Docker** (optional, for local testing) - https://docker.com

### AWS Account Setup
- AWS account with appropriate IAM permissions
- Bedrock agents created (see [BEDROCK_AGENT_SETUP.md](./docs/BEDROCK_AGENT_SETUP.md))
- Bedrock knowledge base configured
- S3 bucket for Lambda code: `lambda-source-code-{env}`

### Environment Variables
```bash
export AWS_REGION=us-east-1
export AWS_PROFILE=default  # or your profile name
```

---

## Backend Implementation

### Step 1: Setup Backend Project

```bash
cd backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your values
vim .env
```

### Step 2: Environment Configuration

Edit `backend/.env`:

```bash
AWS_REGION=us-east-1
BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
BEDROCK_AGENT_L2_ID=M2UVNPKGGH
BEDROCK_KB_ID=3PNBO55YYV
CONVERSATIONS_TABLE=Conversations-dev
MESSAGES_TABLE=Messages-dev
DOCUMENTS_TABLE=Documents-dev
WORKFLOWS_TABLE=Workflows-dev
APPROVAL_QUEUE_TABLE=ApprovalQueue-dev
DOCUMENTS_BUCKET=aws-law-vpc-documents-dev
LOG_LEVEL=debug
NODE_ENV=development
```

### Step 3: Build Backend

```bash
# Compile TypeScript to JavaScript
npm run build

# Check for type errors
npm run type-check

# Lint code
npm run lint

# Format code
npm run format
```

### Step 4: Test Lambda Handlers

```bash
# Run unit tests
npm test

# Test individual handler
npm test src/handlers/chat_handler.test.ts

# View coverage
npm run test:coverage
```

### Step 5: Package for Lambda

```bash
# Create deployment package
npm run package

# This creates:
# - dist/handlers/chat_handler.js
# - dist/handlers/upload_handler.js
# - dist/handlers/workflow_handler.js
# - dist/handlers/conversation_handler.js
# - dist/handlers/approval_handler.js
```

### Step 6: Upload to S3

```bash
# Create code bucket if it doesn't exist
aws s3 mb s3://lambda-source-code-dev --region us-east-1

# Upload compiled code
aws s3 cp dist/handlers s3://lambda-source-code-dev/legal-assistant/ --recursive

# Verify upload
aws s3 ls s3://lambda-source-code-dev/legal-assistant/
```

---

## Frontend Implementation

### Step 1: Setup Frontend Project

```bash
cd frontend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Edit environment
vim .env.local
```

### Step 2: Environment Configuration

Edit `frontend/.env.local`:

```bash
VITE_API_URL=http://localhost:3001
VITE_API_TIMEOUT=30000
VITE_LOG_LEVEL=debug
```

(After deployment, update to your API Gateway URL)

### Step 3: Development Server

```bash
# Start development server
npm run dev

# Navigate to http://localhost:3000
# HMR enabled - changes auto-reload
```

### Step 4: Build for Production

```bash
# Compile TypeScript
npm run type-check

# Lint code
npm run lint

# Format code
npm run format

# Build production bundle
npm run build

# Preview production build
npm run preview
```

### Step 5: Update API Endpoint

After deploying infrastructure, update frontend API URL:

```bash
# Get API endpoint from CloudFormation output
ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name legal-assistant-apigateway-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text)

# Update .env.production with API endpoint
echo "VITE_API_URL=$ENDPOINT" > frontend/.env.production
```

---

## Infrastructure Deployment

### Step 1: Validate Infrastructure

```bash
cd infrastructure

# Validate all CloudFormation templates
./deploy.sh dev validate

# Expected output: All templates are valid
```

### Step 2: Deploy to Dev Environment

```bash
# Deploy all stacks (will prompt for Bedrock IDs)
./deploy.sh dev deploy

# Or set environment variables first
export BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
export BEDROCK_AGENT_L2_ID=M2UVNPKGGH
export BEDROCK_KB_ID=3PNBO55YYV
./deploy.sh dev deploy

# Wait for deployment to complete (5-10 minutes)
```

### Step 3: Validate Deployment

```bash
# Run validation tests
./validate.sh dev

# Check:
# ✓ DynamoDB tables exist
# ✓ S3 buckets accessible
# ✓ Lambda functions deployed
# ✓ API Gateway responding
# ✓ IAM roles configured
```

### Step 4: Get API Endpoint

```bash
# Extract API endpoint
ENDPOINT=$(./scripts/get-api-endpoint.sh dev)
echo "API Endpoint: $ENDPOINT"

# This is what you'll use in frontend .env
```

---

## Integration Testing

### Step 1: Test Backend Locally

```bash
cd backend

# Run with local environment
npm run build
npm run test:integration

# Tests will check:
# - Bedrock agent connectivity
# - DynamoDB table access
# - S3 bucket operations
# - Lambda handler logic
```

### Step 2: Test API Endpoints

```bash
# Using the API endpoint from infrastructure
API_ENDPOINT="https://your-api-endpoint.com"

# Test 1: Health check
curl $API_ENDPOINT/

# Test 2: Send message (requires valid payload)
curl -X POST $API_ENDPOINT/messages \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "test-123",
    "userId": "user-456",
    "messageContent": "Test message"
  }'

# Test 3: Upload document
curl -X POST $API_ENDPOINT/upload \
  -H "Content-Type: multipart/form-data" \
  -F "conversationId=test-123" \
  -F "matterId=matter-789" \
  -F "fileName=test.pdf" \
  -F "fileContent=@./test.pdf"

# Test 4: Get conversations
curl "$API_ENDPOINT/conversations?userId=user-456"

# Test 5: Get approval queue
curl "$API_ENDPOINT/approval-queue?status=PENDING"
```

### Step 3: Test Frontend Locally

```bash
cd frontend

# Start dev server
npm run dev

# Open http://localhost:3000

# Manual tests:
# 1. Create new conversation
# 2. Send message
# 3. Upload document
# 4. Check message history
# 5. View approvals
```

### Step 4: E2E Testing

```bash
# Using Playwright (optional setup)
npm install -D @playwright/test

# Create tests/chat.spec.ts
# Run: npx playwright test

# Or manual E2E:
# 1. Create conversation
# 2. Send message
# 3. Receive response
# 4. Upload document
# 5. Check citations
# 6. View approval queue
# 7. Approve item
```

---

## Deployment to Production

### Step 1: Pre-Deployment Checklist

- [ ] Backend unit tests passing
- [ ] Frontend builds without errors
- [ ] All environment variables configured
- [ ] Infrastructure validated on dev
- [ ] API endpoints tested
- [ ] Documentation updated
- [ ] Git commits pushed
- [ ] Code reviewed

### Step 2: Deploy Infrastructure to Staging

```bash
cd infrastructure

# Deploy to staging environment
./deploy.sh staging deploy

# Validate
./validate.sh staging

# Get staging endpoint
./scripts/get-api-endpoint.sh staging
```

### Step 3: Deploy Backend to Staging

```bash
cd backend

# Build
npm run build
npm run package

# Upload
aws s3 cp dist/handlers s3://lambda-source-code-staging/legal-assistant/ --recursive

# CloudFormation will automatically pick up new code
```

### Step 4: Deploy Frontend to Staging

```bash
cd frontend

# Update environment
ENDPOINT=$(cd ../infrastructure && ./scripts/get-api-endpoint.sh staging)
echo "VITE_API_URL=$ENDPOINT" > .env.production

# Build
npm run build

# Upload to S3 (or CDN/hosting)
aws s3 sync dist s3://frontend-staging-bucket/ --delete

# Verify
curl https://staging.yourdomain.com
```

### Step 5: Smoke Test Staging

```bash
# Test critical paths:
# 1. Send message through chat interface
# 2. Upload document
# 3. Check Bedrock integration
# 4. Verify database operations
# 5. Test approvals flow
```

### Step 6: Deploy to Production

```bash
cd infrastructure

# Deploy to production
./deploy.sh prod deploy

# Validate
./validate.sh prod

# Announcement: Production deployment starting
```

### Step 7: Monitor Production

```bash
# Watch CloudWatch logs
aws logs tail /aws/lambda/ChatMessageHandler-prod --follow

# Monitor metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%S) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%S) \
  --period 300 \
  --statistics Average,Maximum
```

---

## Troubleshooting

### Backend Issues

**Problem: Bedrock invocation fails with 403**
```
Solution: Check IAM role has bedrock:InvokeModel and streaming permissions
aws iam get-role-policy --role-name LambdaExecutionRole-LegalAssistant --policy-name LambdaBedrockPolicy
```

**Problem: DynamoDB table not found**
```
Solution: Verify table exists and environment variable is correct
aws dynamodb list-tables --region us-east-1
```

**Problem: S3 bucket access denied**
```
Solution: Check bucket policy and Lambda role permissions
aws s3api get-bucket-policy --bucket aws-law-vpc-documents-dev
```

### Frontend Issues

**Problem: API requests return CORS error**
```
Solution: Check API Gateway CORS configuration
Lambda handlers should return proper CORS headers:
'Access-Control-Allow-Origin': '*'
'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
```

**Problem: Components not loading**
```
Solution: Check API endpoint in .env
console.log(import.meta.env.VITE_API_URL)
```

**Problem: State not updating**
```
Solution: Verify Zustand store mutations and selectors
Check browser console for errors
```

### Infrastructure Issues

**Problem: Stack update failed**
```
Solution: Check CloudFormation events
aws cloudformation describe-stack-events --stack-name legal-assistant-lambda-dev | head -20
```

**Problem: Lambda function has old code**
```
Solution: Re-upload code and update Lambda
aws s3 cp dist/handlers s3://lambda-source-code-dev/legal-assistant/ --recursive
aws lambda update-function-code --function-name ChatMessageHandler-dev --s3-bucket lambda-source-code-dev --s3-key legal-assistant/chat_handler.js
```

---

## Git Workflow

### Development Branches

```bash
# Work on separate branches
git checkout -b agent/backend
# or
git checkout -b agent/frontend

# Make changes
git add .
git commit -m "feat: implement feature"

# Create pull request
git push origin agent/backend
gh pr create

# After review and merge
git checkout master
git pull origin master
```

### Merging to Master

```bash
# After feature complete on branch
git checkout master
git pull origin master
git merge agent/backend

# Resolve conflicts if needed
# Test merged code
git push origin master
```

---

## Deployment Scripts

### Utility Scripts

Create `infrastructure/scripts/get-api-endpoint.sh`:

```bash
#!/bin/bash
ENVIRONMENT=${1:-dev}
STACK_NAME="legal-assistant-apigateway-$ENVIRONMENT"

aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text
```

---

## Monitoring & Metrics

### CloudWatch Dashboard

```bash
# Create custom dashboard
aws cloudwatch put-dashboard \
  --dashboard-name LegalAssistant-Prod \
  --dashboard-body file://dashboard-config.json
```

### Alert Configuration

```bash
# Setup SNS topic for alerts
aws sns create-topic --name legal-assistant-alerts

# Create alarm for Lambda errors
aws cloudwatch put-metric-alarm \
  --alarm-name LambdaErrors \
  --alarm-description "Alert on Lambda function errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold
```

---

## Security Best Practices

### Before Production Deployment

- [ ] Enable VPC endpoints for private S3/DynamoDB access
- [ ] Configure KMS encryption for sensitive data
- [ ] Enable CloudTrail for audit logging
- [ ] Setup WAF rules for API Gateway
- [ ] Configure rate limiting
- [ ] Enable API keys/authentication
- [ ] Setup SSL/TLS certificates
- [ ] Enable DynamoDB point-in-time recovery
- [ ] Configure S3 versioning and MFA delete
- [ ] Setup backup and disaster recovery

### Ongoing Security

- [ ] Regular security audits
- [ ] Dependency updates
- [ ] Access reviews
- [ ] Firewall rule reviews
- [ ] Encryption key rotation
- [ ] Log analysis and monitoring

---

## Performance Tuning

### Lambda Optimization

- Increase memory allocation for faster CPU
- Use reserved concurrency for predictable load
- Implement caching for Bedrock responses
- Batch DynamoDB operations where possible

### DynamoDB Optimization

- Monitor consumed capacity
- Consider GSI projections to reduce queries
- Enable DynamoDB Accelerator (DAX) for caching
- Archive old data to S3

### S3 Optimization

- Enable S3 Transfer Acceleration
- Use multipart uploads for large files
- Implement lifecycle policies
- Enable CloudFront CDN for frequent access

---

## Rollback Procedures

### If Deployment Fails

```bash
# CloudFormation auto-rollback (if enabled)
# Or manual rollback
aws cloudformation cancel-update-stack --stack-name legal-assistant-lambda-dev

# Or delete and redeploy previous version
aws cloudformation delete-stack --stack-name legal-assistant-lambda-dev
```

### If Code Has Bugs

```bash
# Revert code in S3
aws s3 cp s3://lambda-source-code-backup/chat_handler.js s3://lambda-source-code-dev/legal-assistant/

# Update Lambda
aws lambda update-function-code \
  --function-name ChatMessageHandler-dev \
  --s3-bucket lambda-source-code-dev \
  --s3-key legal-assistant/chat_handler.js
```

---

## Completion Checklist

- [ ] Backend implemented and tested
- [ ] Frontend implemented and tested
- [ ] Infrastructure deployed to dev
- [ ] All APIs responding correctly
- [ ] Bedrock agents working
- [ ] DynamoDB tables populated
- [ ] S3 buckets operational
- [ ] Frontend connects to backend
- [ ] E2E tests passing
- [ ] Documentation complete
- [ ] Staging deployment successful
- [ ] Production deployment successful
- [ ] Monitoring configured
- [ ] Alerts active
- [ ] Team trained on operations
- [ ] Disaster recovery tested

---

## Support & Troubleshooting

For detailed information, see:
- [Bedrock Agent Setup](./docs/BEDROCK_AGENT_SETUP.md)
- [Infrastructure Guide](./infrastructure/DEPLOYMENT_GUIDE.md)
- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)
- [API Contracts](./docs/API_CONTRACTS.md)
