
import { kvs, WhereConditions } from "@forge/kvs";
import { randomUUID } from "node:crypto";

const AUDIT_PREFIX = "allertrace:audit:v1:";

function cleanText(value, maxLength = 200) {
    return String(value ?? "")
        .trim()
        .slice(0, maxLength);
}

export async function recordAuditEvent(event = {}) {
    const timestamp = new Date().toISOString();
    const eventId = randomUUID();

    const auditEvent = {
        schemaVersion: 1,
        eventId,
        timestamp,

        operation: cleanText(event.operation),
        outcome: cleanText(event.outcome),

        supplierId: cleanText(event.supplierId).toUpperCase(),
        ingredientId: cleanText(event.ingredientId).toUpperCase(),
        revisionId: cleanText(event.revisionId),

        actorAccountId: cleanText(event.actorAccountId),
        executionId: cleanText(event.executionId),
        executionChannel: cleanText(event.executionChannel) || "UNSPECIFIED",

        details: {
            status: cleanText(event.status),

            affectedProductCount:
                Number(event.affectedProductCount) || 0,

            requiredQAActionCount:
                Number(event.requiredQAActionCount) || 0,

            createdIssueCount:
                Number(event.createdIssueCount) || 0,

            existingIssueCount:
                Number(event.existingIssueCount) || 0,

            failedIssueCount:
                Number(event.failedIssueCount) || 0
        },

        dataMode: "PERSISTENT_DEMO_DATA",
        foodSafetyApproval: false
    };

    const key = `${AUDIT_PREFIX}${timestamp}:${eventId}`;

    await kvs.set(key, auditEvent);

    return {
        recorded: true,
        eventId,
        timestamp
    };
}

export async function safeRecordAuditEvent(event = {}) {
    try {
        return await recordAuditEvent(event);
    } catch (error) {
        console.error(
            "AllerTrace audit write failed:",
            error.message
        );

        return {
            recorded: false,
            status: "AUDIT_WRITE_FAILED"
        };
    }
}

export async function getAuditHistory(payload = {}) {
    try {
        const supplierId = cleanText(
            payload.supplierId
        ).toUpperCase();

        const ingredientId = cleanText(
            payload.ingredientId
        ).toUpperCase();

        const operation = cleanText(payload.operation);

        const limit = Number(payload.limit ?? 20);

        if (
            !Number.isInteger(limit) ||
            limit < 1 ||
            limit > 100
        ) {
            throw new Error(
                "Limit must be an integer between 1 and 100."
            );
        }

        let cursor;
        let pagesScanned = 0;
        let scannedEvents = 0;

        const matches = [];

        do {
            let query = kvs.query()
                .where(
                    "key",
                    WhereConditions.beginsWith(AUDIT_PREFIX)
                )
                .limit(100);

            if (cursor) {
                query = query.cursor(cursor);
            }

            const page = await query.getMany();

            pagesScanned++;

            for (const item of page.results || []) {
                scannedEvents++;

                const event = item.value;

                if (!event || event.schemaVersion !== 1) {
                    continue;
                }

                if (
                    supplierId &&
                    event.supplierId !== supplierId
                ) {
                    continue;
                }

                if (
                    ingredientId &&
                    event.ingredientId !== ingredientId
                ) {
                    continue;
                }

                if (
                    operation &&
                    event.operation !== operation
                ) {
                    continue;
                }

                matches.push(event);
            }

            cursor = page.nextCursor;

        } while (cursor && pagesScanned < 10);

        matches.sort(
            (a, b) =>
                b.timestamp.localeCompare(a.timestamp)
        );

        const events = matches.slice(0, limit);

        return {
            success: true,
            tool: "get-audit-history",
            mode: "READ_ONLY",

            storageProvider: "ATLASSIAN_FORGE_KVS",
            dataMode: "PERSISTENT_DEMO_DATA",

            filters: {
                supplierId,
                ingredientId,
                operation
            },

            scannedEvents,
            pagesScanned,

            matchingEvents: matches.length,
            returnedEvents: events.length,

            scanComplete: !cursor,

            resultsTruncated:
                Boolean(cursor) || matches.length > limit,

            events,

            recordsModified: false,
            foodSafetyApproval: false,

            safetyNotice:
                "Operational audit records are not proof " +
                "of regulatory compliance or food safety approval."
        };

    } catch (error) {
        return {
            success: false,
            tool: "get-audit-history",
            status: "AUDIT_RETRIEVAL_FAILED",
            error: error.message
        };
    }
}
