import { kvs } from "@forge/kvs";
import { createHash, randomUUID } from "node:crypto";

const PREFIX = "allertrace:qa-operation:v1:";

export function generateQAOperationKey(
    payload,
    previousVersion
) {
    const identity = {
        supplierId: payload.supplierId,
        ingredientId: payload.ingredientId,
        newAllergens: payload.newAllergens,
        previousVersion
    };

    return PREFIX + createHash("sha256")
        .update(JSON.stringify(identity))
        .digest("hex");
}

export async function claimQAOperation(
    payload,
    previousVersion
) {
    const key = generateQAOperationKey(
        payload,
        previousVersion
    );

    const executionId = randomUUID();

    try {
        await kvs.set(
            key,
            {
                executionId,
                status: "IN_PROGRESS",
                claimedAt: new Date().toISOString()
            },
            {
                keyPolicy: "FAIL_IF_EXISTS"
            }
        );

        return {
            success: true,
            status: "QA_OPERATION_CLAIMED",
            key,
            executionId
        };

    } catch (error) {
        console.error("QA operation claim rejected", {
            errorName: String(error?.name || "UnknownError"),
            errorCode: String(error?.code || "UNKNOWN")
                .replace(/[^a-zA-Z0-9_-]/g, "")
                .slice(0, 80),
            httpStatus: Number(error?.statusCode || error?.status) || null,
            keyLength: key.length
        });

        return {
            success: false,
            status: "QA_OPERATION_BLOCKED",
            message:
                "This QA operation may already be running or require reconciliation."
        };
    }
}

export async function finalizeQAOperation(
    claim,
    result
) {
    if (
        !claim ||
        claim.success !== true ||
        typeof claim.key !== "string" ||
        !claim.key.startsWith(PREFIX)
    ) {
        return {
            success: false,
            status: "INVALID_OPERATION_CLAIM"
        };
    }

    try {
        const current = await kvs.get(claim.key);

        if (
            !current ||
            current.executionId !== claim.executionId ||
            current.status !== "IN_PROGRESS"
        ) {
            return {
                success: false,
                status: "OPERATION_OWNERSHIP_MISMATCH"
            };
        }

        await kvs.set(claim.key, {
            ...current,

            status: result.success === true
                ? "COMPLETED"
                : "RECONCILIATION_REQUIRED",

            completedAt: new Date().toISOString(),

            createdIssueCount:
                result.createdIssueCount || 0,

            existingIssueCount:
                result.existingIssueCount || 0,

            failedActionCount:
                result.failedActionCount || 0
        });

        return {
            success: true,
            status: "QA_OPERATION_FINALIZED"
        };

    } catch (error) {
        console.error("QA operation finalization failed");

        return {
            success: false,
            status: "OPERATION_FINALIZATION_FAILED"
        };
    }
}


export async function inspectQAOperation(
    payload,
    previousVersion
) {
    try {
        const key = generateQAOperationKey(
            payload,
            previousVersion
        );

        const record = await kvs.get(key);

        if (record === undefined || record === null) {
            return {
                success: true,
                status: "NOT_STARTED",
                recoveryEligible: false,
                recordsModified: false
            };
        }

        const validStates = [
            "IN_PROGRESS",
            "COMPLETED",
            "RECONCILIATION_REQUIRED"
        ];

        if (
            typeof record.executionId !== "string" ||
            !validStates.includes(record.status)
        ) {
            return {
                success: false,
                status: "INVALID_OPERATION_RECORD",
                recoveryEligible: false,
                recordsModified: false
            };
        }

        const recovery = await kvs.get(key + ":recovery");

        if (recovery !== undefined && recovery !== null) {
            if (
                typeof recovery.executionId !== "string" ||
                recovery.originalExecutionId !== record.executionId ||
                record.status !== "RECONCILIATION_REQUIRED" ||
                !validStates.includes(recovery.status)
            ) {
                return {
                    success: false,
                    status: "INVALID_RECOVERY_RECORD",
                    recoveryEligible: false,
                    recordsModified: false
                };
            }

            return {
                success: true,
                status: recovery.status === "COMPLETED"
                    ? "RECOVERED"
                    : recovery.status === "IN_PROGRESS"
                        ? "RECOVERY_IN_PROGRESS"
                        : "RECOVERY_FAILED",
                originalStatus: record.status,
                claimedAt: recovery.claimedAt || null,
                completedAt: recovery.completedAt || null,
                createdIssueCount:
                    recovery.createdIssueCount ?? null,
                existingIssueCount:
                    recovery.existingIssueCount ?? null,
                failedActionCount:
                    recovery.failedActionCount ?? null,
                recoveryEligible: false,
                recordsModified: false
            };
        }

        return {
            success: true,
            status: record.status,
            claimedAt: record.claimedAt || null,
            completedAt: record.completedAt || null,
            createdIssueCount:
                record.createdIssueCount ?? null,
            existingIssueCount:
                record.existingIssueCount ?? null,
            failedActionCount:
                record.failedActionCount ?? null,
            recoveryEligible:
                record.status === "RECONCILIATION_REQUIRED",
            recordsModified: false
        };

    } catch (error) {
        console.error("QA operation inspection failed");

        return {
            success: false,
            status: "OPERATION_INSPECTION_FAILED",
            recoveryEligible: false,
            recordsModified: false
        };
    }
}


export async function claimQARecovery(
    payload,
    previousVersion
) {
    try {
        const key = generateQAOperationKey(
            payload,
            previousVersion
        );

        const original = await kvs.get(key);

        if (
            !original ||
            original.status !== "RECONCILIATION_REQUIRED" ||
            typeof original.executionId !== "string"
        ) {
            return {
                success: false,
                status: "QA_RECOVERY_NOT_ELIGIBLE"
            };
        }

        const recoveryKey = key + ":recovery";
        const executionId = randomUUID();

        await kvs.set(
            recoveryKey,
            {
                executionId,
                originalExecutionId: original.executionId,
                status: "IN_PROGRESS",
                claimedAt: new Date().toISOString()
            },
            {
                keyPolicy: "FAIL_IF_EXISTS"
            }
        );

        const current = await kvs.get(key);

        if (
            !current ||
            current.executionId !== original.executionId ||
            current.status !== "RECONCILIATION_REQUIRED"
        ) {
            return {
                success: false,
                status: "QA_RECOVERY_STATE_CHANGED"
            };
        }

        return {
            success: true,
            status: "QA_RECOVERY_CLAIMED",
            key: recoveryKey,
            executionId,
            originalExecutionId: original.executionId,
            recovery: true
        };

    } catch (error) {
        console.error("QA recovery claim rejected");

        return {
            success: false,
            status: "QA_RECOVERY_CLAIM_REJECTED"
        };
    }
}
