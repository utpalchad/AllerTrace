import { createHash } from "node:crypto";
import { validateSpecificationInput } from "./specification-input.js";
import { authorizeDashboardWrite } from "./write-authorization.js";
import { prepareConfirmation } from "./confirmation.js";
import { getSpecificationHistory } from "./specifications.js";
import { analyzeSupplierChange } from "./allertrace-mcp.js";
import { generateQAPlanFingerprint } from "./secure-qa.js";

const OPERATION = "register-specification-change";

export function generateSpecificationFingerprint(
    input,
    analysis
) {
    return createHash("sha256")
        .update(JSON.stringify([
            input.supplierId,
            input.ingredientId,
            input.proposedVersion,
            input.newAllergens,
            input.sourceReference,
            generateQAPlanFingerprint(analysis)
        ]))
        .digest("hex");
}

export async function prepareSpecificationRegistration(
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

        const validation =
            validateSpecificationInput(payload);

        if (!validation.success) {
            return validation;
        }

        const input = validation.payload;

        const history = await getSpecificationHistory({
            supplierId: input.supplierId,
            ingredientId: input.ingredientId
        });

        if (!history.success) {
            return {
                success: false,
                status: "SPECIFICATION_HISTORY_UNAVAILABLE"
            };
        }

        if (
            input.proposedVersion ===
            history.currentSpecification.version
        ) {
            return {
                success: false,
                status: "BASELINE_VERSION_CONFLICT",
                message:
                    "Proposed version matches the current baseline."
            };
        }

        const existing = history.proposedRevisions.find(
            revision =>
                revision.proposedVersion ===
                input.proposedVersion
        );

        if (existing) {
            return {
                success: false,
                status: "PROPOSED_VERSION_ALREADY_EXISTS",
                message:
                    "This version is already registered.",
                revisionId: existing.revisionId
            };
        }

        const analysis = await analyzeSupplierChange({
            supplierId: input.supplierId,
            ingredientId: input.ingredientId,
            newAllergens: input.newAllergens
        });

        if (!analysis.success) {
            return {
                success: false,
                status: "SPECIFICATION_ANALYSIS_FAILED"
            };
        }

        if (
            history.datasetVersion !==
                analysis.datasetVersion ||
            history.currentSpecification.version !==
                analysis.specificationComparison.previousVersion
        ) {
            return {
                success: false,
                status: "BASELINE_CHANGED",
                message:
                    "The baseline changed. Prepare a new request."
            };
        }

        const planFingerprint =
            generateSpecificationFingerprint(
                input,
                analysis
            );

        const confirmation = await prepareConfirmation(
            OPERATION,
            {
                requestType: "SPECIFICATION_REGISTRATION_V1",
                input,
                planFingerprint
            },
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        return {
            success: true,
            status: "SPECIFICATION_REGISTRATION_PREPARED",

            supplier: history.supplier,
            ingredient: history.ingredient,
            datasetVersion: history.datasetVersion,

            currentSpecification:
                history.currentSpecification,

            proposedSpecification: {
                version: input.proposedVersion,
                allergens:
                    analysis.specificationComparison
                        .proposedAllergens,
                sourceReference: input.sourceReference,
                sourceVerified: false,
                active: false
            },

            addedAllergens:
                analysis.specificationComparison
                    .addedAllergens,

            removedAllergens:
                analysis.specificationComparison
                    .removedAllergens,

            impactSummary: analysis.impactSummary,

            affectedProducts:
                analysis.affectedProducts,

            requiredQAActions:
                analysis.requiredQAActions,

            planFingerprint,

            confirmationRequired: true,
            confirmationToken:
                confirmation.confirmationToken,

            expiresAt: confirmation.expiresAt,
            expiresInSeconds:
                confirmation.expiresInSeconds,

            recordsWritten: false,
            activeSpecificationModified: false,
            productLabelsModified: false,
            jiraIssuesCreated: 0,
            foodSafetyApproval: false,
            productReleaseAuthorized: false,

            safetyNotice:
                "Registration creates an unverified proposed " +
                "specification only. Human QA review is required."
        };

    } catch (error) {
        console.error(
            "Specification preparation failed"
        );

        return {
            success: false,
            status: "SPECIFICATION_PREPARATION_FAILED"
        };
    }
}

import { consumeConfirmation } from "./confirmation.js";
import { registerSpecificationChange } from "./specifications.js";
import {
    claimRegistryLock,
    releaseRegistryLock
} from "./specification-lock.js";
import { safeRecordAuditEvent } from "./audit.js";

export async function executeSpecificationRegistration(
    payload,
    context
) {
    let claim = null;
    let input = null;
    let result = null;
    let release = null;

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
            stored?.requestType !==
                "SPECIFICATION_REGISTRATION_V1" ||
            typeof stored.planFingerprint !== "string" ||
            !/^[a-f0-9]{64}$/.test(stored.planFingerprint)
        ) {
            return {
                success: false,
                status: "INVALID_SPECIFICATION_PLAN"
            };
        }

        const validation =
            validateSpecificationInput(stored.input);

        if (!validation.success) {
            return validation;
        }

        input = validation.payload;

        claim = await claimRegistryLock(
            input.supplierId,
            input.ingredientId
        );

        if (!claim.success) {
            return {
                success: false,
                status: claim.status,
                message: claim.message
            };
        }

        const history = await getSpecificationHistory({
            supplierId: input.supplierId,
            ingredientId: input.ingredientId
        });

        if (!history.success) {
            result = {
                success: false,
                status: "SPECIFICATION_HISTORY_UNAVAILABLE"
            };
        } else if (
            history.currentSpecification.version ===
                input.proposedVersion ||
            history.proposedRevisions.some(
                revision =>
                    revision.proposedVersion ===
                    input.proposedVersion
            )
        ) {
            result = {
                success: false,
                status: "SPECIFICATION_VERSION_CONFLICT"
            };
        } else {
            const analysis = await analyzeSupplierChange({
                supplierId: input.supplierId,
                ingredientId: input.ingredientId,
                newAllergens: input.newAllergens
            });

            if (
                !analysis.success ||
                history.datasetVersion !==
                    analysis.datasetVersion ||
                history.currentSpecification.version !==
                    analysis.specificationComparison
                        .previousVersion ||
                generateSpecificationFingerprint(
                    input,
                    analysis
                ) !== stored.planFingerprint
            ) {
                result = {
                    success: false,
                    status: "SPECIFICATION_PLAN_CHANGED"
                };
            } else {
                const finalAccess =
                    await authorizeDashboardWrite(
                        OPERATION,
                        context
                    );

                if (!finalAccess.allowed) {
                    result = {
                        success: false,
                        status: "WRITE_ACCESS_DENIED"
                    };
                } else {
                    result = await registerSpecificationChange({
                        ...input,
                        confirmRegistration: true
                    }, claim);
                }
            }
        }

    } catch {
        result = {
            success: false,
            status: "SPECIFICATION_EXECUTION_FAILED"
        };
    } finally {
        if (claim?.success) {
            release = await releaseRegistryLock(claim);
        }
    }

    const audit = await safeRecordAuditEvent({
        operation: OPERATION,
        outcome: result?.success === true
            ? "SUCCESS"
            : "FAILED",
        supplierId: input?.supplierId,
        ingredientId: input?.ingredientId,
        revisionId: result?.revision?.revisionId,
        actorAccountId: context?.accountId,
        executionId: claim?.executionId,
        executionChannel: "JIRA_DASHBOARD",
        status: result?.status ||
            "SPECIFICATION_EXECUTION_FAILED"
    });

    return {
        success:
            result?.success === true &&
            release?.success === true,

        status: release?.success === false
            ? "REGISTRY_RECONCILIATION_REQUIRED"
            : result?.status ||
                "SPECIFICATION_EXECUTION_FAILED",

        revision: result?.revision,
        recordsWritten: result?.recordsWritten ?? null,

        executionId: claim?.executionId,
        registryLockReleased: release?.success === true,

        audit,

        activeSpecificationModified: false,
        productLabelsModified: false,
        jiraIssuesCreated: 0,
        foodSafetyApproval: false,
        productReleaseAuthorized: false,

        safetyNotice:
            "Registration creates a proposed revision only. " +
            "Qualified human QA verification remains mandatory."
    };
}
