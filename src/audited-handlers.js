import { checkOperationAccess } from "./security.js";
import {
    analyzeSupplierChange,
    createQAIssues,
    simulateAllergenChange,
    validateQAWorkflow,
    initializeManufacturingDataset
} from "./allertrace-mcp.js";

import {
    registerSpecificationChange
} from "./specifications.js";

import {
    safeRecordAuditEvent
} from "./audit.js";


const REJECTED_STATUSES = new Set([
    "CONFIRMATION_REQUIRED",
    "VERSION_CONFLICT",
    "WRITE_ACCESS_RESTRICTED"
]);


function getOutcome(result) {
    if (REJECTED_STATUSES.has(result.status)) {
        return "REJECTED";
    }

    if (result.success !== true) {
        return "FAILED";
    }

    if (
        Number(result.failedActionCount) > 0 ||
        Number(
            result.workflowSummary?.verificationFailedActions
        ) > 0
    ) {
        return "PARTIAL_SUCCESS";
    }

    return "SUCCESS";
}


function withAudit(operation, handler) {
    return async function auditedHandler(
        payload = {},
        context
    ) {
        let result;

        try {
            const access = checkOperationAccess(operation);

            if (!access.allowed) {
                result = {
                    success: false,
                    status: access.status,
                    message: access.reason,
                    recordsModified: false,
                    jiraIssuesCreated: 0,
                    foodSafetyApproval: false,
                    productReleaseAuthorized: false
                };
            } else {
                result = await handler(payload, context);
            }
        } catch (error) {
            result = {
                success: false,
                status: "OPERATION_FAILED",
                error: error.message
            };
        }

        const audit = await safeRecordAuditEvent({
            operation,

            outcome: getOutcome(result),

            supplierId:
                result.supplier?.id ||
                result.revision?.supplierId ||
                payload.supplierId,

            ingredientId:
                result.ingredient?.id ||
                result.revision?.ingredientId ||
                payload.ingredientId,

            revisionId:
                result.revision?.revisionId,

            status:
                result.status ||
                result.workflowStatus ||
                (result.success ? "SUCCESS" : "FAILED"),

            affectedProductCount:
                result.impactSummary?.affectedProductCount,

            requiredQAActionCount:
                result.impactSummary?.openQAActionCount ??
                result.workflowSummary?.totalRequiredActions,

            createdIssueCount:
                result.createdIssueCount,

            existingIssueCount:
                result.existingIssueCount
        });

        return {
            ...result,
            audit
        };
    };
}


export const auditedAnalyzeSupplierChange = withAudit(
    "analyze-supplier-change",
    analyzeSupplierChange
);


export const auditedCreateQAIssues = withAudit(
    "create-qa-issues",
    createQAIssues
);


export const auditedSimulateAllergenChange = withAudit(
    "simulate-allergen-change",
    simulateAllergenChange
);


export const auditedValidateQAWorkflow = withAudit(
    "validate-qa-workflow",
    validateQAWorkflow
);


export const auditedInitializeDataset = withAudit(
    "initialize-dataset",
    initializeManufacturingDataset
);


export const auditedRegisterSpecificationChange = withAudit(
    "register-specification-change",
    registerSpecificationChange
);
