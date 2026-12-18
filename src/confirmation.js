import { kvs } from "@forge/kvs";
import { randomBytes, createHash } from "node:crypto";
import { authorizeDashboardWrite } from "./write-authorization.js";

const TOKEN_TTL_MS = 5 * 60 * 1000;
const PREFIX = "allertrace:confirmation:v1:";

function tokenKey(token) {
    return PREFIX + createHash("sha256")
        .update(token)
        .digest("hex");
}

export async function prepareConfirmation(
    operation,
    payload,
    context
) {
    const access = await authorizeDashboardWrite(
        operation,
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
        Array.isArray(payload)
    ) {
        return {
            success: false,
            status: "INVALID_PAYLOAD"
        };
    }

    try {
        const serialized = JSON.stringify(payload);

        if (Buffer.byteLength(serialized, "utf8") > 8192) {
            return {
                success: false,
                status: "PAYLOAD_TOO_LARGE"
            };
        }

        const token = randomBytes(32).toString("hex");
        const now = Date.now();

        const record = {
            schemaVersion: 1,
            operation,
            accountId: access.accountId,
            payload: JSON.parse(serialized),
            createdAt: now,
            expiresAt: now + TOKEN_TTL_MS
        };

        await kvs.set(tokenKey(token), record, {
            keyPolicy: "FAIL_IF_EXISTS",
            ttl: {
                unit: "MINUTES",
                value: 5
            }
        });

        return {
            success: true,
            status: "CONFIRMATION_PREPARED",
            operation,
            confirmationToken: token,
            expiresAt: new Date(
                record.expiresAt
            ).toISOString(),
            expiresInSeconds: TOKEN_TTL_MS / 1000,
            businessOperationExecuted: false,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch (error) {
        console.error("Confirmation preparation failed", error);

        return {
            success: false,
            status: "CONFIRMATION_PREPARATION_FAILED"
        };
    }
}

export async function validateConfirmation(
    operation,
    token,
    context
) {
    const access = await authorizeDashboardWrite(
        operation,
        context
    );

    if (!access.allowed) {
        return {
            success: false,
            status: access.status
        };
    }

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return {
            success: false,
            status: "INVALID_CONFIRMATION_TOKEN"
        };
    }

    try {
        const record = await kvs.get(tokenKey(token));

        if (
            !record ||
            record.schemaVersion !== 1
        ) {
            return {
                success: false,
                status: "CONFIRMATION_NOT_FOUND"
            };
        }

        if (
            record.accountId !== access.accountId ||
            record.operation !== operation
        ) {
            return {
                success: false,
                status: "CONFIRMATION_ACCESS_DENIED"
            };
        }

        if (
            !Number.isFinite(record.expiresAt) ||
            Date.now() >= record.expiresAt
        ) {
            return {
                success: false,
                status: "CONFIRMATION_EXPIRED"
            };
        }

        return {
            success: true,
            status: "CONFIRMATION_VALID",
            operation: record.operation,
            payload: record.payload
        };

    } catch (error) {
        console.error("Confirmation validation failed", error);

        return {
            success: false,
            status: "CONFIRMATION_VALIDATION_FAILED"
        };
    }
}


export async function consumeConfirmation(
    operation,
    token,
    context
) {
    const validation = await validateConfirmation(
        operation,
        token,
        context
    );

    if (validation.success !== true) {
        return validation;
    }

    const claimKey = tokenKey(token) + ":consumed";

    try {
        await kvs.set(
            claimKey,
            {
                operation,
                consumedAt: Date.now()
            },
            {
                keyPolicy: "FAIL_IF_EXISTS",
                ttl: {
                    unit: "DAYS",
                    value: 1
                }
            }
        );

        const recheck = await validateConfirmation(
            operation,
            token,
            context
        );

        if (recheck.success !== true) {
            return recheck;
        }

        return {
            success: true,
            status: "CONFIRMATION_CONSUMED",
            operation: recheck.operation,
            payload: recheck.payload,
            confirmationConsumed: true,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch (error) {
        console.error("Confirmation claim failed");

        return {
            success: false,
            status: "CONFIRMATION_CLAIM_REJECTED",
            message:
                "Confirmation was already consumed or could not be claimed.",
            confirmationConsumed: false
        };
    }
}