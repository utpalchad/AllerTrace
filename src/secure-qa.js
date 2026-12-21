import { createHash } from "node:crypto";
import { validateQAInput } from "./qa-input.js";
import { authorizeDashboardWrite } from "./write-authorization.js";
import { prepareConfirmation } from "./confirmation.js";
import { analyzeSupplierChange } from "./allertrace-mcp.js";

const OPERATION = "create-qa-issues";
const RECOVERY_OPERATION = "recover-qa-operation";

export function generateQAPlanFingerprint(analysis) {
    const plan = {
        datasetVersion: analysis.datasetVersion,
        supplier: analysis.supplier,
        ingredient: analysis.ingredient,
        specificationComparison:
            analysis.specificationComparison,
        affectedProducts: analysis.affectedProducts,
        requiredQAActions: analysis.requiredQAActions
    };

    return createHash("sha256")
        .update(JSON.stringify(plan))
        .digest("hex");
}

export async function prepareQACreation(
    payload,
    context
) {
    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return {
                success: false,
                status: access.status
            };
        }

        const validation = validateQAInput(payload);

        if (!validation.success) {
            return validation;
        }

        const normalized = validation.payload;

        const analysis = await analyzeSupplierChange(
            normalized
        );

        if (analysis.success !== true) {
            return {
                success: false,
                status: "QA_ANALYSIS_FAILED",
                message:
                    "Unable to verify the supplier change against stored records."
            };
        }

        const actions = analysis.requiredQAActions || [];

        if (
            analysis.status ===
                "NO_DECLARATION_CHANGE_DETECTED" ||
            actions.length === 0
        ) {
            return {
                success: true,
                status: "NO_CHANGE",
                confirmationRequired: false,
                proposedIssueCount: 0,
                jiraIssuesCreated: 0,
                foodSafetyApproval: false,
                productReleaseAuthorized: false
            };
        }

        const operationState = await inspectQAOperation(
            normalized,
            analysis.specificationComparison.previousVersion
        );

        if (!operationState.success) {
            return {
                success: false,
                status: operationState.status,
                confirmationRequired: false,
                jiraIssuesCreated: 0,
                foodSafetyApproval: false,
                productReleaseAuthorized: false
            };
        }

        const recoveryRequested = false;

        if (operationState.status !== "NOT_STARTED") {
            return {
                success: false,
                status: "QA_OPERATION_ALREADY_EXISTS",
                operationState,
                confirmationRequired: false,
                jiraIssuesCreated: 0,
                foodSafetyApproval: false,
                productReleaseAuthorized: false,
                message:
                    "An existing QA operation requires workflow verification."
            };
        }

        const planFingerprint =
            generateQAPlanFingerprint(analysis);

        const confirmation = await prepareConfirmation(
            OPERATION,
            {
                requestType: recoveryRequested
                    ? "QA_RECOVERY_V1"
                    : "QA_CREATION_V1",
                projectKey: access.projectKey,
                input: normalized,
                planFingerprint
            },
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        return {
            success: true,
            status: recoveryRequested
                ? "QA_RECOVERY_PREPARED"
                : "QA_CREATION_PREPARED",
            recoveryRequested,
            operationState,
            recoveryNotice: recoveryRequested
                ? "Existing Jira tasks must be checked before missing tasks can be created."
                : null,

            projectKey: access.projectKey,
            supplier: analysis.supplier,
            ingredient: analysis.ingredient,
            datasetVersion: analysis.datasetVersion,
            dataMode: analysis.dataMode,

            specificationComparison:
                analysis.specificationComparison,

            impactSummary: analysis.impactSummary,

            proposedIssueCount: actions.length,
            proposedActions: actions,

            planFingerprint,

            confirmationRequired: true,
            confirmationToken:
                confirmation.confirmationToken,

            expiresAt: confirmation.expiresAt,
            expiresInSeconds:
                confirmation.expiresInSeconds,

            jiraIssuesCreated: 0,
            businessOperationExecuted: false,
            foodSafetyApproval: false,
            productReleaseAuthorized: false,

            safetyNotice:
                "These are proposed QA review tasks only. " +
                "Qualified human QA review remains mandatory."
        };

    } catch (error) {
        console.error("QA preparation failed", error);

        return {
            success: false,
            status: "QA_PREPARATION_FAILED",
            message: "Unable to prepare QA tasks."
        };
    }
}

import { consumeConfirmation } from "./confirmation.js";
import { createQAIssues } from "./allertrace-mcp.js";
import {
    claimQAOperation,
    finalizeQAOperation,
    inspectQAOperation
} from "./qa-operation-lock.js";
import { safeRecordAuditEvent } from "./audit.js";

export async function executeQACreation(payload, context) {
    let claim = null;
    let input = null;
    let result;

    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return {
                success: false,
                status: access.status
            };
        }

        if (
            !payload ||
            typeof payload !== "object" ||
            Array.isArray(payload) ||
            Object.keys(payload).length !== 1 ||
            typeof payload.confirmationToken !== "string"
        ) {
            return {
                success: false,
                status: "INVALID_CONFIRMATION_REQUEST"
            };
        }

        const confirmation = await consumeConfirmation(
            OPERATION,
            payload.confirmationToken,
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        const stored = confirmation.payload;

        if (
            stored?.requestType !== "QA_CREATION_V1" ||
            stored.projectKey !== access.projectKey ||
            typeof stored.planFingerprint !== "string" ||
            !/^[a-f0-9]{64}$/.test(stored.planFingerprint)
        ) {
            return {
                success: false,
                status: "INVALID_CONFIRMATION_PLAN"
            };
        }

        const validation = validateQAInput(stored.input);

        if (!validation.success) {
            return validation;
        }

        input = validation.payload;

        const analysis = await analyzeSupplierChange(input);

        if (
            analysis.success !== true ||
            generateQAPlanFingerprint(analysis) !==
                stored.planFingerprint
        ) {
            return {
                success: false,
                status: "QA_PLAN_CHANGED",
                message: "Prepare and review a new QA plan."
            };
        }

        claim = await claimQAOperation(
            input,
            analysis.specificationComparison.previousVersion
        );

        if (!claim.success) {
            return claim;
        }

        const finalAccess = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (
            !finalAccess.allowed ||
            finalAccess.projectKey !== stored.projectKey
        ) {
            result = {
                success: false,
                status: "WRITE_ACCESS_DENIED"
            };
        } else {
            result = await createQAIssues(
                {
                    ...input,
                    confirmCreation: true
                },
                currentAnalysis =>
                    generateQAPlanFingerprint(currentAnalysis) ===
                    stored.planFingerprint
            );
        }

    } catch (error) {
        console.error("Secure QA execution failed");

        result = {
            success: false,
            status: "QA_EXECUTION_FAILED"
        };
    }

    const operationFinalization = claim?.success
        ? await finalizeQAOperation(claim, result)
        : null;

    const audit = await safeRecordAuditEvent({
        actorAccountId: context?.accountId,
        executionId: claim?.executionId,
        executionChannel: "JIRA_DASHBOARD",
        failedIssueCount: result.failedActionCount,
        operation: OPERATION,

        outcome: result.success === true
            ? "SUCCESS"
            : result.createdIssueCount > 0
                ? "PARTIAL_SUCCESS"
                : "FAILED",

        supplierId: input?.supplierId,
        ingredientId: input?.ingredientId,

        status: result.status || "QA_EXECUTION_FAILED",

        createdIssueCount: result.createdIssueCount,
        existingIssueCount: result.existingIssueCount
    });

    return {
        success: result.success === true &&
            operationFinalization?.success === true,

        status: operationFinalization?.success === false
            ? "RECONCILIATION_REQUIRED"
            : result.status || "QA_EXECUTION_FAILED",

        executionId: claim?.executionId,

        createdIssueCount: result.createdIssueCount ?? null,
        existingIssueCount: result.existingIssueCount ?? null,
        failedActionCount: result.failedActionCount ?? null,

        createdIssues: result.createdIssues || [],
        existingIssues: result.existingIssues || [],

        failedActions: (result.failedActions || []).map(
            action => ({
                actionId: action.actionId,
                message: "Jira task creation could not be completed."
            })
        ),

        operationFinalization,
        audit,

        foodSafetyApproval: false,
        productReleaseAuthorized: false,

        safetyNotice:
            "Jira task creation does not constitute food safety approval."
    };
}
