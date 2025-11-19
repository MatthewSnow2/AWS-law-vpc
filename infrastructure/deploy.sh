#!/bin/bash

################################################################################
# Legal Assistant Infrastructure Deployment Script
#
# Purpose: Deploy all CloudFormation stacks in correct order with proper
#          parameter passing and validation
#
# Usage: ./deploy.sh [environment] [action]
#   environment: dev | staging | prod (default: dev)
#   action: deploy | validate | describe (default: deploy)
#
# Examples:
#   ./deploy.sh dev deploy
#   ./deploy.sh prod validate
#   ./deploy.sh staging describe
#
################################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-dev}
ACTION=${2:-deploy}
REGION=${AWS_REGION:-us-east-1}
TEMPLATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/templates" && pwd)"
SCRIPTS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Stack names
DYNAMODB_STACK="legal-assistant-dynamodb-${ENVIRONMENT}"
S3_STACK="legal-assistant-s3-${ENVIRONMENT}"
IAM_STACK="legal-assistant-iam-${ENVIRONMENT}"
LAMBDA_STACK="legal-assistant-lambda-${ENVIRONMENT}"
APIGATEWAY_STACK="legal-assistant-apigateway-${ENVIRONMENT}"
STEPFUNCTIONS_STACK="legal-assistant-stepfunctions-${ENVIRONMENT}"

# Stack order for deployment (dependencies)
STACKS=(
    "$DYNAMODB_STACK"
    "$S3_STACK"
    "$IAM_STACK"
    "$LAMBDA_STACK"
    "$APIGATEWAY_STACK"
    "$STEPFUNCTIONS_STACK"
)

# Parameters (some will be fetched from AWS)
BEDROCK_AGENT_L1_ID="${BEDROCK_AGENT_L1_ID:-XEPW0R3T5Y}"
BEDROCK_AGENT_L2_ID="${BEDROCK_AGENT_L2_ID:-M2UVNPKGGH}"
BEDROCK_KB_ID="${BEDROCK_KB_ID:-3PNBO55YYV}"
CODE_SOURCE_BUCKET="${CODE_SOURCE_BUCKET:-lambda-source-code-${ENVIRONMENT}}"
BUCKET_PREFIX="${BUCKET_PREFIX:-aws-law-vpc}"

################################################################################
# Utility Functions
################################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_header() {
    echo ""
    echo "================================================================================"
    echo "$1"
    echo "================================================================================"
}

# Check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"

    # Check AWS CLI
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed"
        exit 1
    fi
    log_success "AWS CLI found: $(aws --version)"

    # Check AWS credentials
    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials are not configured"
        exit 1
    fi

    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    CURRENT_USER=$(aws sts get-caller-identity --query Arn --output text)
    log_success "AWS Account: $ACCOUNT_ID"
    log_success "Current User: $CURRENT_USER"

    # Check jq for JSON parsing
    if ! command -v jq &> /dev/null; then
        log_warning "jq is not installed (optional, for better JSON parsing)"
    fi

    # Verify templates exist
    if [ ! -d "$TEMPLATE_DIR" ]; then
        log_error "Template directory not found: $TEMPLATE_DIR"
        exit 1
    fi

    for stack_file in dynamodb.yaml s3.yaml iam.yaml lambda.yaml apigateway.yaml stepfunctions.yaml; do
        if [ ! -f "$TEMPLATE_DIR/$stack_file" ]; then
            log_error "Template not found: $TEMPLATE_DIR/$stack_file"
            exit 1
        fi
    done
    log_success "All templates found"
}

# Validate CloudFormation templates
validate_templates() {
    print_header "Validating CloudFormation Templates"

    for template in dynamodb.yaml s3.yaml iam.yaml lambda.yaml apigateway.yaml stepfunctions.yaml; do
        log_info "Validating $template..."
        if aws cloudformation validate-template \
            --template-body "file://$TEMPLATE_DIR/$template" \
            --region "$REGION" &> /dev/null; then
            log_success "$template is valid"
        else
            log_error "$template validation failed"
            exit 1
        fi
    done
}

# Get stack output by key
get_stack_output() {
    local stack_name=$1
    local output_key=$2

    aws cloudformation describe-stacks \
        --stack-name "$stack_name" \
        --region "$REGION" \
        --query "Stacks[0].Outputs[?OutputKey=='$output_key'].OutputValue" \
        --output text 2>/dev/null || echo ""
}

# Check if stack exists
stack_exists() {
    local stack_name=$1
    aws cloudformation describe-stacks \
        --stack-name "$stack_name" \
        --region "$REGION" &> /dev/null
}

# Deploy a single stack
deploy_stack() {
    local stack_name=$1
    local template_file=$2
    local parameters=$3

    log_info "Deploying stack: $stack_name"

    if stack_exists "$stack_name"; then
        log_warning "Stack already exists, updating..."
        aws cloudformation update-stack \
            --stack-name "$stack_name" \
            --template-body "file://$template_file" \
            --parameters $parameters \
            --capabilities CAPABILITY_NAMED_IAM \
            --region "$REGION" || {
                if grep -q "No updates are to be performed" <<< "$?"; then
                    log_info "No updates required for stack"
                else
                    log_error "Failed to update stack"
                    return 1
                fi
            }
    else
        aws cloudformation create-stack \
            --stack-name "$stack_name" \
            --template-body "file://$template_file" \
            --parameters $parameters \
            --capabilities CAPABILITY_NAMED_IAM \
            --region "$REGION" || {
                log_error "Failed to create stack"
                return 1
            }
    fi

    # Wait for stack to complete
    log_info "Waiting for stack to reach final state..."
    aws cloudformation wait stack-create-complete \
        --stack-name "$stack_name" \
        --region "$REGION" 2>/dev/null || \
    aws cloudformation wait stack-update-complete \
        --stack-name "$stack_name" \
        --region "$REGION" 2>/dev/null || {
        log_error "Stack deployment failed or timed out"
        return 1
    }

    log_success "Stack deployed successfully: $stack_name"
}

# Deploy all stacks in order
deploy_all_stacks() {
    print_header "Deploying CloudFormation Stacks (${ENVIRONMENT})"

    # 1. Deploy DynamoDB
    deploy_stack \
        "$DYNAMODB_STACK" \
        "$TEMPLATE_DIR/dynamodb.yaml" \
        "ParameterKey=Environment,ParameterValue=$ENVIRONMENT"

    # 2. Deploy S3
    deploy_stack \
        "$S3_STACK" \
        "$TEMPLATE_DIR/s3.yaml" \
        "ParameterKey=Environment,ParameterValue=$ENVIRONMENT \
         ParameterKey=BucketPrefix,ParameterValue=$BUCKET_PREFIX"

    # 3. Get outputs from DynamoDB and S3, then deploy IAM
    log_info "Fetching stack outputs for IAM parameters..."
    DYNAMODB_ARN=$(get_stack_output "$DYNAMODB_STACK" "AllTablesArns")
    DOCUMENTS_BUCKET_ARN=$(get_stack_output "$S3_STACK" "DocumentsBucketArn")

    if [ -z "$DYNAMODB_ARN" ] || [ -z "$DOCUMENTS_BUCKET_ARN" ]; then
        log_error "Failed to retrieve required stack outputs"
        exit 1
    fi

    deploy_stack \
        "$IAM_STACK" \
        "$TEMPLATE_DIR/iam.yaml" \
        "ParameterKey=DynamoDBTablesArn,ParameterValue='$DYNAMODB_ARN' \
         ParameterKey=DocumentsBucketArn,ParameterValue='$DOCUMENTS_BUCKET_ARN' \
         ParameterKey=BedrockAgentL1Id,ParameterValue=$BEDROCK_AGENT_L1_ID \
         ParameterKey=BedrockAgentL2Id,ParameterValue=$BEDROCK_AGENT_L2_ID \
         ParameterKey=BedrockKnowledgeBaseId,ParameterValue=$BEDROCK_KB_ID"

    # 4. Get IAM role ARN, then deploy Lambda
    LAMBDA_ROLE_ARN=$(get_stack_output "$IAM_STACK" "LambdaExecutionRoleArn")
    CONVERSATIONS_TABLE=$(get_stack_output "$DYNAMODB_STACK" "ConversationsTableName")
    MESSAGES_TABLE=$(get_stack_output "$DYNAMODB_STACK" "MessagesTableName")
    DOCUMENTS_TABLE=$(get_stack_output "$DYNAMODB_STACK" "DocumentsTableName")
    APPROVAL_QUEUE_TABLE=$(get_stack_output "$DYNAMODB_STACK" "ApprovalQueueTableName")
    WORKFLOWS_TABLE=$(get_stack_output "$DYNAMODB_STACK" "WorkflowsTableName")
    DOCUMENTS_BUCKET=$(get_stack_output "$S3_STACK" "DocumentsBucketName")

    deploy_stack \
        "$LAMBDA_STACK" \
        "$TEMPLATE_DIR/lambda.yaml" \
        "ParameterKey=Environment,ParameterValue=$ENVIRONMENT \
         ParameterKey=LambdaExecutionRoleArn,ParameterValue='$LAMBDA_ROLE_ARN' \
         ParameterKey=ConversationsTableName,ParameterValue=$CONVERSATIONS_TABLE \
         ParameterKey=MessagesTableName,ParameterValue=$MESSAGES_TABLE \
         ParameterKey=DocumentsTableName,ParameterValue=$DOCUMENTS_TABLE \
         ParameterKey=ApprovalQueueTableName,ParameterValue=$APPROVAL_QUEUE_TABLE \
         ParameterKey=WorkflowsTableName,ParameterValue=$WORKFLOWS_TABLE \
         ParameterKey=DocumentsBucketName,ParameterValue=$DOCUMENTS_BUCKET \
         ParameterKey=BedrockAgentL1Id,ParameterValue=$BEDROCK_AGENT_L1_ID \
         ParameterKey=BedrockAgentL2Id,ParameterValue=$BEDROCK_AGENT_L2_ID \
         ParameterKey=BedrockKnowledgeBaseId,ParameterValue=$BEDROCK_KB_ID \
         ParameterKey=CodeSourceBucket,ParameterValue=$CODE_SOURCE_BUCKET"

    # 5. Get Lambda ARNs, then deploy API Gateway
    DOCUMENT_UPLOAD_HANDLER_ARN=$(get_stack_output "$LAMBDA_STACK" "DocumentUploadHandlerArn")
    CHAT_MESSAGE_HANDLER_ARN=$(get_stack_output "$LAMBDA_STACK" "ChatMessageHandlerArn")
    WORKFLOW_STATUS_HANDLER_ARN=$(get_stack_output "$LAMBDA_STACK" "WorkflowStatusHandlerArn")
    CONVERSATION_LIST_HANDLER_ARN=$(get_stack_output "$LAMBDA_STACK" "ConversationListHandlerArn")
    APPROVAL_QUEUE_HANDLER_ARN=$(get_stack_output "$LAMBDA_STACK" "ApprovalQueueHandlerArn")
    API_GATEWAY_ROLE_ARN=$(get_stack_output "$IAM_STACK" "APIGatewayCloudWatchRoleArn")

    deploy_stack \
        "$APIGATEWAY_STACK" \
        "$TEMPLATE_DIR/apigateway.yaml" \
        "ParameterKey=Environment,ParameterValue=$ENVIRONMENT \
         ParameterKey=DocumentUploadHandlerArn,ParameterValue='$DOCUMENT_UPLOAD_HANDLER_ARN' \
         ParameterKey=ChatMessageHandlerArn,ParameterValue='$CHAT_MESSAGE_HANDLER_ARN' \
         ParameterKey=WorkflowStatusHandlerArn,ParameterValue='$WORKFLOW_STATUS_HANDLER_ARN' \
         ParameterKey=ConversationListHandlerArn,ParameterValue='$CONVERSATION_LIST_HANDLER_ARN' \
         ParameterKey=ApprovalQueueHandlerArn,ParameterValue='$APPROVAL_QUEUE_HANDLER_ARN' \
         ParameterKey=APIGatewayCloudWatchRoleArn,ParameterValue='$API_GATEWAY_ROLE_ARN'"

    # 6. Deploy Step Functions
    deploy_stack \
        "$STEPFUNCTIONS_STACK" \
        "$TEMPLATE_DIR/stepfunctions.yaml" \
        "ParameterKey=Environment,ParameterValue=$ENVIRONMENT \
         ParameterKey=StepFunctionsExecutionRoleArn,ParameterValue='$(get_stack_output "$IAM_STACK" "StepFunctionsExecutionRoleArn")' \
         ParameterKey=ChatMessageHandlerArn,ParameterValue='$CHAT_MESSAGE_HANDLER_ARN' \
         ParameterKey=DocumentUploadHandlerArn,ParameterValue='$DOCUMENT_UPLOAD_HANDLER_ARN' \
         ParameterKey=WorkflowsTableName,ParameterValue=$WORKFLOWS_TABLE \
         ParameterKey=ConversationsTableName,ParameterValue=$CONVERSATIONS_TABLE \
         ParameterKey=ApprovalQueueTableName,ParameterValue=$APPROVAL_QUEUE_TABLE"

    log_success "All stacks deployed successfully!"
}

# Describe all stacks
describe_stacks() {
    print_header "Stack Status (${ENVIRONMENT})"

    for stack_name in "${STACKS[@]}"; do
        if stack_exists "$stack_name"; then
            STATUS=$(aws cloudformation describe-stacks \
                --stack-name "$stack_name" \
                --region "$REGION" \
                --query 'Stacks[0].StackStatus' \
                --output text)
            log_info "$stack_name: $STATUS"
        else
            log_warning "$stack_name: NOT_DEPLOYED"
        fi
    done
}

# Print deployment summary
print_summary() {
    print_header "Deployment Summary (${ENVIRONMENT})"

    if stack_exists "$APIGATEWAY_STACK"; then
        API_ENDPOINT=$(get_stack_output "$APIGATEWAY_STACK" "ApiEndpoint")
        log_success "API Endpoint: $API_ENDPOINT"
    fi

    log_info "Stack Names:"
    for stack_name in "${STACKS[@]}"; do
        echo "  - $stack_name"
    done

    log_info "Region: $REGION"
    log_info "Account ID: $ACCOUNT_ID"
}

################################################################################
# Main Script
################################################################################

main() {
    print_header "Legal Assistant Infrastructure Deployment"

    log_info "Environment: $ENVIRONMENT"
    log_info "Region: $REGION"
    log_info "Action: $ACTION"
    log_info "Template Directory: $TEMPLATE_DIR"

    case "$ACTION" in
        deploy)
            check_prerequisites
            validate_templates
            deploy_all_stacks
            print_summary
            ;;
        validate)
            check_prerequisites
            validate_templates
            log_success "All templates validated successfully"
            ;;
        describe)
            describe_stacks
            ;;
        *)
            log_error "Unknown action: $ACTION"
            echo "Valid actions: deploy, validate, describe"
            exit 1
            ;;
    esac
}

# Run main function
main
