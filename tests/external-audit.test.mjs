import test from "node:test";
import assert from "node:assert/strict";

import {
    redactExternalAuditEvent
} from "../src/external-audit.js";

const event = {
    eventId: "TEST-EVENT",
    actorAccountId: "TEST-ACCOUNT",
    executionId: "TEST-EXECUTION",
    operation: "register-specification-change",
    foodSafetyApproval: false
};

test("Actor identifier is removed", () => {
    const result = redactExternalAuditEvent(event);

    assert.equal(
        Object.hasOwn(result, "actorAccountId"),
        false
    );
});

test("Operational evidence is preserved", () => {
    const result = redactExternalAuditEvent(event);

    assert.equal(result.eventId, event.eventId);
    assert.equal(result.executionId, event.executionId);
    assert.equal(result.operation, event.operation);
    assert.equal(result.foodSafetyApproval, false);
});

test("Original audit record is not modified", () => {
    redactExternalAuditEvent(event);

    assert.equal(
        event.actorAccountId,
        "TEST-ACCOUNT"
    );
});

test("Historical records without actors remain valid", () => {
    const historical = {
        eventId: "OLD-EVENT",
        operation: "analyze-supplier-change"
    };

    assert.deepEqual(
        redactExternalAuditEvent(historical),
        historical
    );
});
