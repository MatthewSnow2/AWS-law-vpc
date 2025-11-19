#!/bin/bash

################################################################################
# Legal Assistant Infrastructure Cleanup Script
#
# Purpose: Safely remove all CloudFormation stacks and AWS resources
#          WARNING: This is destructive and cannot be easily undone!
#
# Usage: ./cleanup.sh [environment] [--force]
#   environment: dev | staging | prod (default: dev)
#   --force: Skip confirmation prompts
#
# Examples:
#   ./cleanup.sh dev
#   ./cleanup.sh prod --force
#
################################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
ENVIRONMENT=${1:-dev}
FORCE=${2:-}
REGION=${AWS_REGION:-us-east-1}

# Stack names (order matters - deploy in reverse order)
STEPFUNCTIONS_STACK="legal-assistant-stepfunctions-${ENVIRONMENT}"
APIGATEWAY_STACK="legal-assistant-apigateway-${ENVIRONMENT}"
LAMBDA_STACK="legal-assistant-lambda-${ENVIRONMENT}"
IAM_STACK="legal-assistant-iam-${ENVIRONMENT}"
S3_STACK="legal-assistant-s3-${ENVIRONMENT}"
DYNAMODB_STACK="legal-assistant-dynamodb-${ENVIRONMENT}"

# Stack order for deletion (reverse of deployment)
STACKS=(
    "$STEPFUNCTIONS_STACK"
    "$APIGATEWAY_STACK"
    "$LAMBDA_STACK"
    "$IAM_STACK"
    "$S3_STACK"
    "$DYNAMODB_STACK"
)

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

# Confirm action
confirm() {
    if [ "$FORCE" = "--force" ]; then
        return 0
    fi

    local prompt="$1"
    read -p "$(echo -e ${YELLOW}${prompt}${NC}) (yes/no): " -r
    [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]
}

# Check if stack exists
stack_exists() {
    local stack_name=$1
    aws cloudformation describe-stacks \
        --stack-name "$stack_name" \
        --region "$REGION" &> /dev/null
}

# Delete CloudFormation stack
delete_stack() {
    local stack_name=$1

    if ! stack_exists "$stack_name"; then
        log_info "Stack does not exist: $stack_name"
        return 0
    fi

    log_info "Deleting stack: $stack_name"

    aws cloudformation delete-stack \
        --stack-name "$stack_name" \
        --region "$REGION"

    # Wait for deletion to complete
    log_info "Waiting for stack deletion..."
    aws cloudformation wait stack-delete-complete \
        --stack-name "$stack_name" \
        --region "$REGION" 2>/dev/null || {
        log_warning "Stack deletion may still be in progress: $stack_name"
        return 1
    }

    log_success "Stack deleted: $stack_name"
}

# Empty S3 buckets before deletion
empty_s3_buckets() {
    print_header "Emptying S3 Buckets"

    BUCKET_NAMES=(
        "aws-law-vpc-documents-${ENVIRONMENT}"
        "aws-law-vpc-logs-${ENVIRONMENT}"
        "lambda-source-code-${ENVIRONMENT}"
    )

    for bucket in "${BUCKET_NAMES[@]}"; do
        if aws s3 ls "s3://$bucket" --region "$REGION" &> /dev/null; then
            log_info "Emptying bucket: $bucket"
            aws s3 rm "s3://$bucket" --recursive --region "$REGION" || {
                log_warning "Failed to empty bucket: $bucket (it may not exist yet)"
            }
            log_success "Bucket emptied: $bucket"
        fi
    done
}

# Delete CloudFormation stacks
delete_stacks() {
    print_header "Deleting CloudFormation Stacks"

    for stack_name in "${STACKS[@]}"; do
        delete_stack "$stack_name"
    done
}

# Delete IAM roles (CloudFormation should handle this)
cleanup_iam_roles() {
    print_header "Checking IAM Roles Cleanup"

    ROLES=(
        "LambdaExecutionRole-LegalAssistant"
        "StepFunctionsExecutionRole-LegalAssistant"
        "APIGatewayCloudWatchRole-LegalAssistant"
    )

    for role in "${ROLES[@]}"; do
        if aws iam get-role --role-name "$role" --query 'Role.RoleName' --output text &> /dev/null; then
            log_warning "Role still exists (should be deleted by CloudFormation): $role"
        fi
    done
}

# Delete DynamoDB backups if present
cleanup_dynamodb_backups() {
    print_header "Checking DynamoDB Backups"

    # List backups for audit log table
    BACKUPS=$(aws dynamodb list-backups \
        --table-name "AuditLog-${ENVIRONMENT}" \
        --region "$REGION" \
        --query 'BackupSummaries[?Status==`AVAILABLE`].BackupArn' \
        --output text 2>/dev/null || echo "")

    if [ -n "$BACKUPS" ]; then
        log_warning "Found DynamoDB backups - these will need to be deleted manually if desired"
        echo "$BACKUPS"
    fi
}

# Print cleanup summary
print_cleanup_summary() {
    print_header "Cleanup Summary"

    log_info "Environment: $ENVIRONMENT"
    log_info "Region: $REGION"

    log_warning "The following resources have been scheduled for deletion:"
    for stack_name in "${STACKS[@]}"; do
        echo "  - $stack_name"
    done

    log_warning "Additional manual cleanup may be required for:"
    echo "  - S3 buckets and their contents"
    echo "  - DynamoDB backups (if any)"
    echo "  - CloudWatch log groups"
    echo "  - Bedrock agents and knowledge base (not managed by CloudFormation)"
}

# Final warning
final_warning() {
    print_header "⚠️  FINAL WARNING ⚠️"

    cat << EOF
${RED}This operation will DELETE the following for ENVIRONMENT: ${ENVIRONMENT}${NC}

1. All CloudFormation stacks and their resources
2. DynamoDB tables and all data
3. S3 buckets and all objects
4. Lambda functions and layer versions
5. API Gateway (all endpoints)
6. Step Functions state machines
7. IAM roles and policies
8. CloudWatch log groups

${YELLOW}This action CANNOT be easily undone!${NC}

The following will NOT be automatically deleted:
- Bedrock agents (L1, L2)
- Bedrock knowledge base
- Any manual S3 buckets or other resources created outside CloudFormation

EOF
}

################################################################################
# Main Script
################################################################################

main() {
    print_header "Legal Assistant Infrastructure Cleanup"

    log_info "Environment: $ENVIRONMENT"
    log_info "Region: $REGION"
    log_info "Force Mode: ${FORCE:-disabled}"

    # Check prerequisites
    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI is not installed"
        exit 1
    fi

    # Final warning
    final_warning

    if [ "$FORCE" != "--force" ]; then
        if ! confirm "Do you want to proceed with cleanup?"; then
            log_info "Cleanup cancelled"
            exit 0
        fi

        if ! confirm "Are you ABSOLUTELY SURE? This will delete ALL data and cannot be undone!"; then
            log_info "Cleanup cancelled"
            exit 0
        fi
    else
        log_warning "Force mode enabled - skipping confirmation prompts"
    fi

    # Execute cleanup
    empty_s3_buckets
    delete_stacks
    cleanup_iam_roles
    cleanup_dynamodb_backups

    print_cleanup_summary

    log_success "Cleanup process completed!"
    log_info "Note: Some resources may take additional time to fully delete"
}

# Run main function
main
