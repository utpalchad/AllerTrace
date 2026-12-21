import { authorizeDashboardWrite } from "./write-authorization.js";
import { prepareConfirmation, consumeConfirmation } from "./confirmation.js";
import { initializeManufacturingDataset } from "./allertrace-mcp.js";
import { getStoredDataset } from "./storage.js";
import { safeRecordAuditEvent } from "./audit.js";

const OPERATION = "initialize-dataset";
const REQUEST_TYPE = "DEMO_INITIALIZATION_V1";

const SAFETY = Object.freeze({
    foodSafetyApproval: false,
    productReleaseAuthorized: false
});

export async function prepareDatasetInitialization(payload, context) {
    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return {
                success: false,
                status: access.status,
                ...SAFETY
            };
        }

        const existing = await getStoredDataset();

        if (existing) {
            return {
                success: true,
                status: "DATASET_ALREADY_EXISTS",
                recordsWritten: false,
                confirmationRequired: false,
                ...SAFETY
            };
        }

        const confirmation = await prepareConfirmation(
            OPERATION,
            {
                requestType: REQUEST_TYPE,
                projectKey: access.projectKey
            },
            context
        );

        if (!confirmation.success) {
            return confirmation;
        }

        return {
            ...confirmation,
            status: "DATASET_INITIALIZATION_PREPARED",
            dataMode: "PERSISTENT_DEMO_DATA",
            confirmationRequired: true,
            recordsWritten: false,
            existingRecordsWillBeOverwritten: false,
            message: "Initialize the fictional AllerTrace manufacturing dataset.",
            ...SAFETY
        };

    } catch {
        return {
            success: false,
            status: "INITIALIZATION_PREPARATION_FAILED",
            ...SAFETY
        };
    }
}

export async function executeDatasetInitialization(payload, context) {
    try {
        const access = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (!access.allowed) {
            return {
                success: false,
                status: access.status,
                ...SAFETY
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
                status: "INVALID_CONFIRMATION_REQUEST",
                ...SAFETY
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

        if (
            confirmation.payload?.requestType !== REQUEST_TYPE ||
            confirmation.payload?.projectKey !== access.projectKey
        ) {
            return {
                success: false,
                status: "INVALID_INITIALIZATION_PLAN",
                ...SAFETY
            };
        }

        const finalAccess = await authorizeDashboardWrite(
            OPERATION,
            context
        );

        if (
            !finalAccess.allowed ||
            finalAccess.projectKey !== confirmation.payload.projectKey
        ) {
            return {
                success: false,
                status: finalAccess.status,
                ...SAFETY
            };
        }

        const result = await initializeManufacturingDataset({
            confirmInitialization: true
        });

        const audit = await safeRecordAuditEvent({
            operation: OPERATION,
            outcome: result.success ? "SUCCESS" : "FAILED",
            actorAccountId: context.accountId,
            executionChannel: "JIRA_DASHBOARD",
            status: result.status
        });

        return {
            ...result,
            audit,
            confirmationConsumed: true,
            existingRecordsOverwritten: false,
            jiraIssuesCreated: 0,
            ...SAFETY
        };

    } catch {
        return {
            success: false,
            status: "INITIALIZATION_EXECUTION_FAILED",
            ...SAFETY
        };
    }
}
