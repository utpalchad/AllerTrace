import { getAuditHistory } from "./audit.js";

export function redactExternalAuditEvent(event) {
    const {
        actorAccountId,
        ...publicEvent
    } = event;

    return publicEvent;
}

export async function getExternalAuditHistory(payload = {}) {
    const result = await getAuditHistory(payload);

    if (result.success !== true) {
        return {
            success: false,
            tool: "get-audit-history",
            status: result.status ||
                "AUDIT_RETRIEVAL_FAILED"
        };
    }

    return {
        ...result,
        events: result.events.map(
            redactExternalAuditEvent
        ),
        actorIdentifiersRedacted: true
    };
}
