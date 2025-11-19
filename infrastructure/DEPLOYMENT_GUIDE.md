# Infrastructure Deployment Guide

Complete guide for deploying the Legal Assistant infrastructure using CloudFormation.

## 📋 Prerequisites

### Required
- **AWS CLI** (v2.0+)
- **AWS Account** with appropriate IAM permissions
- **Bedrock Agents & Knowledge Base** already created
- **Environment variables** set (optional but recommended)

### Recommended
- **jq** for JSON parsing
- **curl** for API testing

## 🚀 Quick Start

```bash
# 1. Navigate to infrastructure directory
cd infrastructure

# 2. Set environment variables
export AWS_REGION=us-east-1
export BEDROCK_AGENT_L1_ID=XEPW0R3T5Y
export BEDROCK_AGENT_L2_ID=M2UVNPKGGH
export BEDROCK_KB_ID=3PNBO55YYV

# 3. Deploy to dev environment
./deploy.sh dev deploy

# 4. Validate deployment
./validate.sh dev

# 5. Check API endpoint
aws cloudformation describe-stacks \
  --stack-name legal-assistant-apigateway-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text
```

## 📊 Stack Deployment Order

The scripts automatically deploy stacks in dependency order:

1. **DynamoDB** - Base data layer
2. **S3** - Document storage
3. **IAM** - Permissions
4. **Lambda** - Compute layer
5. **API Gateway** - REST interface
6. **Step Functions** - Orchestration

## 🔧 Deployment Commands

### Deploy to Environment

```bash
# Dev (default)
./deploy.sh dev deploy

# Staging
./deploy.sh staging deploy

# Production
./deploy.sh prod deploy
```

**What happens:**
1. Checks AWS CLI and credentials
2. Validates all CloudFormation templates
3. Creates/updates stacks in order
4. Waits for each stack to complete
5. Retrieves stack outputs
6. Provides API endpoint URL

### Validate Templates

```bash
./deploy.sh dev validate
```

Validates all YAML templates without creating resources.

### Check Stack Status

```bash
./deploy.sh dev describe
```

Shows deployment status of all stacks.

## ✅ Validation

### Run Full Validation Suite

```bash
./validate.sh dev
```

**Tests performed:**
- CloudFormation stack status
- DynamoDB table accessibility
- S3 bucket accessibility
- Lambda function existence
- IAM role existence
- Step Functions state machines
- API Gateway endpoint response
- Sample API endpoint tests

### Test Individual Components

```bash
# Test Lambda function directly
aws lambda invoke \
  --function-name ChatMessageHandler-dev \
  --payload '{"test": "data"}' \
  /tmp/response.json

# Test DynamoDB table
aws dynamodb describe-table \
  --table-name Conversations-dev

# Test S3 bucket
aws s3 ls s3://aws-law-vpc-documents-dev/
```

## 🧪 API Testing

### Get API Endpoint

```bash
API_ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name legal-assistant-apigateway-dev \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
  --output text)

echo $API_ENDPOINT
```

### Test Endpoints

```bash
# Health check
curl $API_ENDPOINT

# List conversations (requires userId parameter)
curl "$API_ENDPOINT/conversations?userId=test-user"

# Send message (test with sample data)
curl -X POST $API_ENDPOINT/messages \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "conv-123",
    "userId": "user-456",
    "matterId": "matter-789",
    "messageContent": "Summarize this contract",
    "intent": "summarize"
  }'

# Get approval queue
curl "$API_ENDPOINT/approval-queue"
```

## 🔄 Updates & Modifications

### Update a Single Stack

```bash
# Update Lambda stack only
./deploy.sh dev deploy

# Script detects existing stacks and uses update instead of create
```

### View Stack Events

```bash
# See what happened during deployment
aws cloudformation describe-stack-events \
  --stack-name legal-assistant-lambda-dev \
  --region us-east-1

# Filter for errors
aws cloudformation describe-stack-events \
  --stack-name legal-assistant-lambda-dev \
  --query "StackEvents[?ResourceStatus=='CREATE_FAILED']"
```

### Rollback Failed Stack

```bash
# CloudFormation automatically rolls back on failure
# To manually rollback:
aws cloudformation continue-update-rollback \
  --stack-name legal-assistant-lambda-dev
```

## 🗑️ Cleanup

### Delete All Resources

```bash
# Interactive (asks for confirmation)
./cleanup.sh dev

# Force delete (no confirmation)
./cleanup.sh dev --force
```

**⚠️ WARNING**: This is destructive and cannot be undone!

### Delete Single Stack Manually

```bash
aws cloudformation delete-stack \
  --stack-name legal-assistant-lambda-dev

# Wait for deletion
aws cloudformation wait stack-delete-complete \
  --stack-name legal-assistant-lambda-dev
```

### Keep Some Resources

To keep DynamoDB tables but delete API:

```bash
# Delete just API and Lambda stacks
aws cloudformation delete-stack --stack-name legal-assistant-apigateway-dev
aws cloudformation delete-stack --stack-name legal-assistant-lambda-dev

# Keep DynamoDB, S3, IAM intact
```

## 📊 Monitoring

### CloudWatch Logs

```bash
# View Lambda logs
aws logs tail /aws/lambda/ChatMessageHandler-dev --follow

# View API Gateway logs
aws logs tail /aws/apigateway/legal-assistant-dev --follow

# Get specific log entries
aws logs filter-log-events \
  --log-group-name /aws/lambda/ChatMessageHandler-dev \
  --start-time $(($(date +%s) * 1000 - 3600000))
```

### DynamoDB Metrics

```bash
# Check table size
aws dynamodb describe-table --table-name Messages-dev \
  --query 'Table.TableSizeBytes'

# Check item count
aws dynamodb describe-table --table-name Messages-dev \
  --query 'Table.ItemCount'

# Check consumed capacity
aws cloudwatch get-metric-statistics \
  --namespace AWS/DynamoDB \
  --metric-name ConsumedWriteCapacityUnits \
  --dimensions Name=TableName,Value=Messages-dev \
  --start-time 2025-01-01T00:00:00Z \
  --end-time 2025-01-02T00:00:00Z \
  --period 3600 \
  --statistics Sum
```

### API Gateway Metrics

```bash
# Get API request count
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name Count \
  --dimensions Name=ApiName,Value=legal-assistant-api-dev \
  --start-time 2025-01-01T00:00:00Z \
  --end-time 2025-01-02T00:00:00Z \
  --period 3600 \
  --statistics Sum

# Get error count
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApiGateway \
  --metric-name 4XXError \
  --dimensions Name=ApiName,Value=legal-assistant-api-dev \
  --start-time 2025-01-01T00:00:00Z \
  --end-time 2025-01-02T00:00:00Z \
  --period 3600 \
  --statistics Sum
```

## 🐛 Troubleshooting

### Stack Creation Failed

```bash
# View detailed error messages
aws cloudformation describe-stack-resources \
  --stack-name legal-assistant-lambda-dev \
  --region us-east-1

# Check specific resource status
aws cloudformation describe-stack-resource \
  --stack-name legal-assistant-lambda-dev \
  --logical-resource-id ChatMessageHandler
```

### Lambda Function Not Working

```bash
# Check function configuration
aws lambda get-function-configuration \
  --function-name ChatMessageHandler-dev

# Check environment variables
aws lambda get-function-configuration \
  --function-name ChatMessageHandler-dev \
  --query 'Environment.Variables'

# Test invoke
aws lambda invoke \
  --function-name ChatMessageHandler-dev \
  --payload '{"test": "event"}' \
  /tmp/out.json \
  && cat /tmp/out.json
```

### DynamoDB Issues

```bash
# Check if table exists
aws dynamodb describe-table --table-name Messages-dev

# Check table TTL configuration
aws dynamodb describe-time-to-live --table-name AuditLog-dev

# Check table encryption
aws dynamodb describe-table --table-name Messages-dev \
  --query 'Table.SSEDescription'
```

### API Gateway Issues

```bash
# List all APIs
aws apigateway get-rest-apis

# Get API details
aws apigateway get-rest-api --rest-api-id <api-id>

# List deployed stages
aws apigateway get-stages --rest-api-id <api-id>

# Get stage variables
aws apigateway get-stage --rest-api-id <api-id> --stage-name dev
```

## 💰 Cost Management

### Estimate Costs

```bash
# DynamoDB on-demand pricing: $0.00000125 per RCU, $0.00000625 per WCU
# Estimate: 100 messages/day = ~500 WCU/month = $3.13/month

# Lambda pricing: $0.0000002 per invocation, $0.0000166667 per GB-second
# Estimate: 10k invocations/day = $2.00/month

# API Gateway: $3.50 per million API calls
# Estimate: 300k calls/month = $1.05/month

# S3: $0.023 per GB/month
# Estimate: 10 GB = $0.23/month
```

### Reduce Costs

1. **DynamoDB**: Switch to provisioned capacity if usage is predictable
2. **Lambda**: Reduce memory/timeout if not needed
3. **API Gateway**: Enable caching for frequently accessed endpoints
4. **S3**: Move old documents to Glacier storage class
5. **CloudWatch**: Reduce log retention from 30 days to 7 days

## 🔐 Security Best Practices

1. **IAM**: Regularly audit IAM roles and permissions
2. **Encryption**: Enable encryption at rest (already done)
3. **Logging**: Monitor CloudWatch logs for suspicious activity
4. **Backups**: DynamoDB point-in-time recovery is enabled
5. **VPC**: Can add VPC configuration for network isolation
6. **Secrets**: Store sensitive data in AWS Secrets Manager

## 📈 Scaling

### Scale DynamoDB
- Monitor CloudWatch metrics
- If exceeding capacity, Lambda will throttle
- Scale up by increasing provisioned capacity or switch to on-demand

### Scale Lambda
- Automatic scaling: CloudWatch triggers concurrent invocations
- Increase memory to improve performance
- Consider Lambda@Edge for API Gateway

### Scale API Gateway
- Handles unlimited requests automatically
- Regional deployment (can add CloudFront for global distribution)

## 🚚 Production Deployment

### Pre-Deployment Checklist

- [ ] Test all templates on dev environment
- [ ] Run validation script and confirm all tests pass
- [ ] Review CloudFormation change set before applying
- [ ] Backup DynamoDB data (if upgrading)
- [ ] Have rollback plan ready
- [ ] Schedule deployment during low-traffic window
- [ ] Notify stakeholders of maintenance window
- [ ] Document changes in version control

### Deployment Steps

```bash
# 1. Review changes
./deploy.sh prod

# 2. Create changeset first (safer for production)
aws cloudformation create-change-set \
  --stack-name legal-assistant-prod \
  --template-body file://templates/lambda.yaml \
  --change-set-name lambda-update-$(date +%s)

# 3. Review changeset
aws cloudformation describe-change-set \
  --stack-name legal-assistant-prod \
  --change-set-name <change-set-name>

# 4. Execute changeset
aws cloudformation execute-change-set \
  --stack-name legal-assistant-prod \
  --change-set-name <change-set-name>

# 5. Monitor deployment
./validate.sh prod
```

### Post-Deployment

- [ ] Verify all endpoints working
- [ ] Check CloudWatch logs for errors
- [ ] Monitor metrics for anomalies
- [ ] Test critical workflows
- [ ] Confirm data integrity
- [ ] Document deployment in change log

## 📝 Version Control

All infrastructure changes should be committed to git:

```bash
# After making changes
git add infrastructure/
git commit -m "Update infrastructure: [description]"
git push origin agent/infrastructure
```

## 🤝 Support

For issues or questions:
1. Check troubleshooting section above
2. Review CloudFormation console for detailed errors
3. Check AWS documentation
4. Contact AWS Support for account-level issues
