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
        console.error("QA operation claim rejected");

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
