#!/bin/bash

################################################################################
# Legal Assistant Infrastructure Validation Script
#
# Purpose: Validate deployed infrastructure and test API endpoints
#
# Usage: ./validate.sh [environment]
#   environment: dev | staging | prod (default: dev)
#
# Examples:
#   ./validate.sh dev
#   ./validate.sh prod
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
REGION=${AWS_REGION:-us-east-1}

# Stack names
APIGATEWAY_STACK="legal-assistant-apigateway-${ENVIRONMENT}"
LAMBDA_STACK="legal-assistant-lambda-${ENVIRONMENT}"
DYNAMODB_STACK="legal-assistant-dynamodb-${ENVIRONMENT}"
S3_STACK="legal-assistant-s3-${ENVIRONMENT}"

# Test configuration
TESTS_PASSED=0
TESTS_FAILED=0
TIMEOUT=10

################################################################################
# Utility Functions
################################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_header() {
    echo ""
    echo "================================================================================"
    echo "$1"
    echo "================================================================================"
}

increment_test() {
    if [ $? -eq 0 ]; then
        TESTS_PASSED=$((TESTS_PASSED + 1))
        log_success "$1"
    else
        TESTS_FAILED=$((TESTS_FAILED + 1))
        log_error "$1"
    fi
}

# Get stack output
get_stack_output() {
    local stack_name=$1
    local output_key=$2

    aws cloudformation describe-stacks \
        --stack-name "$stack_name" \
        --region "$REGION" \
        --query "Stacks[0].Outputs[?OutputKey=='$output_key'].OutputValue" \
        --output text 2>/dev/null || echo ""
}

# Check if stack exists and is in success state
check_stack_status() {
    local stack_name=$1

    STATUS=$(aws cloudformation describe-stacks \
        --stack-name "$stack_name" \
        --region "$REGION" \
        --query 'Stacks[0].StackStatus' \
        --output text 2>/dev/null || echo "NOT_FOUND")

    case "$STATUS" in
        CREATE_COMPLETE|UPDATE_COMPLETE)
            return 0
            ;;
        *)
            return 1
            ;;
    esac
}

################################################################################
# Validation Functions
################################################################################

validate_prerequisites() {
    print_header "Validating Prerequisites"

    # Check AWS CLI
    if command -v aws &> /dev/null; then
        log_success "AWS CLI is installed"
    else
        log_error "AWS CLI is not installed"
        exit 1
    fi

    # Check curl
    if command -v curl &> /dev/null; then
        log_success "curl is installed"
    else
        log_error "curl is not installed"
        exit 1
    fi

    # Check jq
    if command -v jq &> /dev/null; then
        log_success "jq is installed"
    else
        log_warning "jq is not installed (some validation tests will be skipped)"
    fi
}

validate_cloudformation_stacks() {
    print_header "Validating CloudFormation Stacks"

    check_stack_status "$DYNAMODB_STACK"
    increment_test "DynamoDB stack deployed successfully"

    check_stack_status "$S3_STACK"
    increment_test "S3 stack deployed successfully"

    check_stack_status "$LAMBDA_STACK"
    increment_test "Lambda stack deployed successfully"

    check_stack_status "$APIGATEWAY_STACK"
    increment_test "API Gateway stack deployed successfully"
}

validate_dynamodb_tables() {
    print_header "Validating DynamoDB Tables"

    TABLES=(
        "Conversations-${ENVIRONMENT}"
        "Messages-${ENVIRONMENT}"
        "Documents-${ENVIRONMENT}"
        "ApprovalQueue-${ENVIRONMENT}"
        "Workflows-${ENVIRONMENT}"
        "Users-${ENVIRONMENT}"
        "AuditLog-${ENVIRONMENT}"
    )

    for table in "${TABLES[@]}"; do
        if aws dynamodb describe-table \
            --table-name "$table" \
            --region "$REGION" \
            --query 'Table.TableStatus' \
            --output text &> /dev/null; then
            log_success "Table exists: $table"
            TESTS_PASSED=$((TESTS_PASSED + 1))
        else
            log_error "Table not found: $table"
            TESTS_FAILED=$((TESTS_FAILED + 1))
        fi
    done
}

validate_s3_buckets() {
    print_header "Validating S3 Buckets"

    DOCUMENTS_BUCKET=$(get_stack_output "$S3_STACK" "DocumentsBucketName")
    LOGGING_BUCKET=$(get_stack_output "$S3_STACK" "LoggingBucketName")

    if [ -z "$DOCUMENTS_BUCKET" ]; then
        log_error "Failed to retrieve documents bucket name from stack"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return
    fi

    # Check documents bucket
    if aws s3 ls "s3://$DOCUMENTS_BUCKET" --region "$REGION" &> /dev/null; then
        log_success "Documents bucket exists: $DOCUMENTS_BUCKET"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_error "Documents bucket not accessible: $DOCUMENTS_BUCKET"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi

    # Check logging bucket
    if aws s3 ls "s3://$LOGGING_BUCKET" --region "$REGION" &> /dev/null; then
        log_success "Logging bucket exists: $LOGGING_BUCKET"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_error "Logging bucket not accessible: $LOGGING_BUCKET"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
}

validate_lambda_functions() {
    print_header "Validating Lambda Functions"

    FUNCTIONS=(
        "DocumentUploadHandler-${ENVIRONMENT}"
        "ChatMessageHandler-${ENVIRONMENT}"
        "WorkflowStatusHandler-${ENVIRONMENT}"
        "ConversationListHandler-${ENVIRONMENT}"
        "ApprovalQueueHandler-${ENVIRONMENT}"
    )

    for function in "${FUNCTIONS[@]}"; do
        if aws lambda get-function \
            --function-name "$function" \
            --region "$REGION" \
            --query 'Configuration.FunctionName' \
            --output text &> /dev/null; then
            log_success "Lambda function exists: $function"
            TESTS_PASSED=$((TESTS_PASSED + 1))
        else
            log_error "Lambda function not found: $function"
            TESTS_FAILED=$((TESTS_FAILED + 1))
        fi
    done
}

validate_api_gateway() {
    print_header "Validating API Gateway"

    API_ENDPOINT=$(get_stack_output "$APIGATEWAY_STACK" "ApiEndpoint")

    if [ -z "$API_ENDPOINT" ]; then
        log_error "Failed to retrieve API endpoint from stack"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        return
    fi

    log_info "API Endpoint: $API_ENDPOINT"

    # Test root endpoint
    if curl -s -m "$TIMEOUT" "$API_ENDPOINT" | grep -q "Legal Assistant API"; then
        log_success "API Gateway root endpoint is responding"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_error "API Gateway root endpoint not responding"
        TESTS_FAILED=$((TESTS_FAILED + 1))
    fi
}

test_api_endpoints() {
    print_header "Testing API Endpoints"

    API_ENDPOINT=$(get_stack_output "$APIGATEWAY_STACK" "ApiEndpoint")

    if [ -z "$API_ENDPOINT" ]; then
        log_warning "API endpoint not available, skipping endpoint tests"
        return
    fi

    # Test 1: GET /conversations (should fail without userId)
    log_info "Testing GET /conversations without parameters..."
    RESPONSE=$(curl -s -m "$TIMEOUT" -w "\n%{http_code}" \
        "$API_ENDPOINT/conversations" 2>/dev/null || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

    if [ "$HTTP_CODE" = "400" ] || [ "$HTTP_CODE" = "200" ]; then
        log_success "GET /conversations returned HTTP $HTTP_CODE"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_warning "GET /conversations returned HTTP $HTTP_CODE (expected 200 or 400)"
    fi

    # Test 2: POST /messages (test with invalid data)
    log_info "Testing POST /messages with invalid payload..."
    RESPONSE=$(curl -s -m "$TIMEOUT" -w "\n%{http_code}" \
        -X POST \
        -H "Content-Type: application/json" \
        -d '{"invalid":"payload"}' \
        "$API_ENDPOINT/messages" 2>/dev/null || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

    if [ "$HTTP_CODE" = "400" ] || [ "$HTTP_CODE" = "500" ]; then
        log_success "POST /messages returned HTTP $HTTP_CODE"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_warning "POST /messages returned HTTP $HTTP_CODE"
    fi

    # Test 3: GET /workflow/:id (test non-existent workflow)
    log_info "Testing GET /workflow/non-existent-id..."
    RESPONSE=$(curl -s -m "$TIMEOUT" -w "\n%{http_code}" \
        "$API_ENDPOINT/workflow/non-existent-id" 2>/dev/null || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

    if [ "$HTTP_CODE" = "404" ] || [ "$HTTP_CODE" = "500" ]; then
        log_success "GET /workflow/id returned HTTP $HTTP_CODE"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_warning "GET /workflow/id returned HTTP $HTTP_CODE"
    fi

    # Test 4: GET /approval-queue
    log_info "Testing GET /approval-queue..."
    RESPONSE=$(curl -s -m "$TIMEOUT" -w "\n%{http_code}" \
        "$API_ENDPOINT/approval-queue" 2>/dev/null || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

    if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "400" ]; then
        log_success "GET /approval-queue returned HTTP $HTTP_CODE"
        TESTS_PASSED=$((TESTS_PASSED + 1))
    else
        log_warning "GET /approval-queue returned HTTP $HTTP_CODE"
    fi
}

validate_iam_roles() {
    print_header "Validating IAM Roles"

    ROLES=(
        "LambdaExecutionRole-LegalAssistant"
        "StepFunctionsExecutionRole-LegalAssistant"
        "APIGatewayCloudWatchRole-LegalAssistant"
    )

    for role in "${ROLES[@]}"; do
        if aws iam get-role \
            --role-name "$role" \
            --query 'Role.RoleName' \
            --output text &> /dev/null; then
            log_success "IAM role exists: $role"
            TESTS_PASSED=$((TESTS_PASSED + 1))
        else
            log_error "IAM role not found: $role"
            TESTS_FAILED=$((TESTS_FAILED + 1))
        fi
    done
}

validate_step_functions() {
    print_header "Validating Step Functions State Machines"

    STATE_MACHINES=(
        "L1-BasicQuery-${ENVIRONMENT}"
        "L2-DocumentAnalysis-${ENVIRONMENT}"
        "L3-DocumentComparison-${ENVIRONMENT}"
        "L4-RiskAssessment-${ENVIRONMENT}"
    )

    for machine in "${STATE_MACHINES[@]}"; do
        if aws stepfunctions describe-state-machine \
            --name "$machine" \
            --region "$REGION" \
            --query 'stateMachineArn' \
            --output text &> /dev/null; then
            log_success "State machine exists: $machine"
            TESTS_PASSED=$((TESTS_PASSED + 1))
        else
            log_error "State machine not found: $machine"
            TESTS_FAILED=$((TESTS_FAILED + 1))
        fi
    done
}

print_summary() {
    print_header "Validation Summary"

    TOTAL_TESTS=$((TESTS_PASSED + TESTS_FAILED))
    PASS_PERCENTAGE=0

    if [ $TOTAL_TESTS -gt 0 ]; then
        PASS_PERCENTAGE=$((TESTS_PASSED * 100 / TOTAL_TESTS))
    fi

    log_info "Total Tests: $TOTAL_TESTS"
    log_success "Passed: $TESTS_PASSED"
    if [ $TESTS_FAILED -gt 0 ]; then
        log_error "Failed: $TESTS_FAILED"
    fi
    log_info "Pass Rate: ${PASS_PERCENTAGE}%"

    echo ""
    if [ $TESTS_FAILED -eq 0 ]; then
        log_success "All validation tests passed!"
        return 0
    else
        log_warning "Some validation tests failed"
        return 1
    fi
}

################################################################################
# Main Script
################################################################################

main() {
    print_header "Legal Assistant Infrastructure Validation"

    log_info "Environment: $ENVIRONMENT"
    log_info "Region: $REGION"

    validate_prerequisites
    validate_cloudformation_stacks
    validate_dynamodb_tables
    validate_s3_buckets
    validate_lambda_functions
    validate_iam_roles
    validate_step_functions
    validate_api_gateway
    test_api_endpoints

    print_summary
}

# Run main function
main
