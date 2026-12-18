import { kvs } from "@forge/kvs";
import { createHash, randomUUID } from "node:crypto";

const PREFIX = "allertrace:specification-lock:v1:";

export function generateRegistryLockKey(
    supplierId,
    ingredientId
) {
    const identity = JSON.stringify([
        supplierId.trim().toUpperCase(),
        ingredientId.trim().toUpperCase()
    ]);

    return PREFIX + createHash("sha256")
        .update(identity)
        .digest("hex");
}

export async function claimRegistryLock(
    supplierId,
    ingredientId
) {
    const key = generateRegistryLockKey(
        supplierId,
        ingredientId
    );

    const executionId = randomUUID();

    try {
        await kvs.set(
            key,
            {
                executionId,
                claimedAt: new Date().toISOString()
            },
            {
                keyPolicy: "FAIL_IF_EXISTS"
            }
        );

        return {
            success: true,
            status: "REGISTRY_LOCK_ACQUIRED",
            key,
            executionId
        };

    } catch {
        return {
            success: false,
            status: "REGISTRY_LOCK_UNAVAILABLE",
            message:
                "Another registration may be running, " +
                "or the registry requires reconciliation."
        };
    }
}

export async function releaseRegistryLock(claim) {
    if (
        claim?.success !== true ||
        typeof claim.key !== "string" ||
        !claim.key.startsWith(PREFIX)
    ) {
        return {
            success: false,
            status: "INVALID_REGISTRY_LOCK"
        };
    }

    try {
        const current = await kvs.get(claim.key);

        if (
            !current ||
            current.executionId !== claim.executionId
        ) {
            return {
                success: false,
                status: "REGISTRY_LOCK_OWNERSHIP_MISMATCH"
            };
        }

        await kvs.delete(claim.key);

        return {
            success: true,
            status: "REGISTRY_LOCK_RELEASED"
        };

    } catch {
        return {
            success: false,
            status: "REGISTRY_LOCK_RELEASE_FAILED"
        };
    }
}
