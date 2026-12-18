import test from "node:test";
import assert from "node:assert/strict";

import {
    registerSpecificationChange
} from "../src/specifications.js";

const payload = {
    supplierId: "SUP-104",
    ingredientId: "ING-104",
    proposedVersion: "1.5",
    newAllergens: "milk, sesame, peanuts",
    sourceReference: "TEST-SPEC",
    confirmRegistration: true
};

test("Direct registration without a lock is rejected", async () => {
    const result = await registerSpecificationChange(payload);

    assert.equal(result.success, false);
    assert.equal(result.status, "REGISTRY_LOCK_REQUIRED");
    assert.equal(result.recordsWritten, false);
});

test("Invalid registry claim is rejected", async () => {
    const result = await registerSpecificationChange(
        payload,
        { success: true }
    );

    assert.equal(result.success, false);
    assert.equal(result.recordsWritten, false);
});
