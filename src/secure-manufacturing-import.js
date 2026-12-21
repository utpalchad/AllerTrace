import {
    authorizeDashboardWrite
} from "./write-authorization.js";

import {
    prepareConfirmation,
    consumeConfirmation
} from "./confirmation.js";

import {
    fingerprintManufacturingDataset
} from "./manufacturing-fingerprint.js";

import {
    buildStagedDatasetRecord,
    getStagedDataset,
    saveStagedDataset
} from "./staged-dataset-storage.js";

import {
    convertManufacturingCSV
} from "./manufacturing-import.js";

import {
    safeRecordAuditEvent
} from "./audit.js";

const OPERATION = "stage-manufacturing-dataset";
const REQUEST_TYPE = "STAGED_DATASET_IMPORT_V1";

const SAFETY = Object.freeze({
    activeDatasetModified: false,
    jiraIssuesCreated: 0,
    foodSafetyApproval: false,
    productReleaseAuthorized: false
});

function failure(status) {
    return {
        success: false,
        status,
        ...SAFETY
    };
}

export async function prepareManufacturingImport(
    payload,
    context
) {
    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return failure(access.status);
        }

        const preview = convertManufacturingCSV(payload);

        if (!preview.success) {
            return preview;
        }

        const record = buildStagedDatasetRecord(
            preview.dataset,
            access.accountId,
            access.projectKey
        );

        const existing = await getStagedDataset(
            record.datasetId,
            access.projectKey
        );

        if (existing) {
            return {
                success: true,
                status: "STAGED_DATASET_ALREADY_EXISTS",
                datasetId: existing.datasetId,
                confirmationRequired: false,
                recordsWritten: false,
                ...SAFETY
            };
        }

        const confirmation = await prepareConfirmation(
            OPERATION,
            {
                requestType: REQUEST_TYPE,
                projectKey: access.projectKey,
                fingerprint: record.fingerprint
            },
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        return {
            ...confirmation,
            status: "STAGED_IMPORT_PREPARED",
            datasetId: record.datasetId,
            fingerprint: record.fingerprint,
            recordCounts: preview.recordCounts,
            dataset: record.dataset,
            confirmationRequired: true,
            recordsWritten: false,
            ...SAFETY
        };

    } catch {
        return failure("IMPORT_PREPARATION_FAILED");
    }
}

export async function executeManufacturingImport(
    payload,
    context
) {
    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return failure(access.status);
        }

        if (
            !payload ||
            typeof payload !== "object" ||
            Array.isArray(payload) ||
            Object.keys(payload).length !== 2 ||
            typeof payload.confirmationToken !== "string" ||
            !Object.hasOwn(payload, "files")
        ) {
            return failure("INVALID_IMPORT_REQUEST");
        }

        const preview = convertManufacturingCSV(
            payload.files
        );

        if (!preview.success) {
            return preview;
        }

        const fingerprint =
            fingerprintManufacturingDataset(preview.dataset);

        buildStagedDatasetRecord(
            preview.dataset,
            access.accountId,
            access.projectKey
        );

        const confirmation = await consumeConfirmation(
            OPERATION,
            payload.confirmationToken,
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        const plan = confirmation.payload;

        if (
            plan?.requestType !== REQUEST_TYPE ||
            plan?.projectKey !== access.projectKey ||
            plan?.fingerprint !== fingerprint
        ) {
            return failure("IMPORT_CONFIRMATION_MISMATCH");
        }

        const finalAccess = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (
            !finalAccess.allowed ||
            finalAccess.projectKey !== plan.projectKey ||
            finalAccess.accountId !== access.accountId
        ) {
            return failure("IMPORT_AUTHORIZATION_CHANGED");
        }

        const result = await saveStagedDataset(
            preview.dataset,
            finalAccess.accountId,
            finalAccess.projectKey,
            plan.fingerprint
        );

        const audit = await safeRecordAuditEvent({
            operation: OPERATION,
            outcome: result.success ? "SUCCESS" : "FAILED",
            actorAccountId: finalAccess.accountId,
            executionChannel: "JIRA_DASHBOARD",
            status: result.status
        });

        return {
            ...result,
            recordCounts: preview.recordCounts,
            confirmationConsumed: true,
            audit,
            ...SAFETY
        };

    } catch {
        return failure("IMPORT_EXECUTION_FAILED");
    }
}
