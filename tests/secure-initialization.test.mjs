import test from "node:test";
import assert from "node:assert/strict";

import {
    prepareDatasetInitialization,
    executeDatasetInitialization
} from "../src/secure-initialization.js";

test("Unauthenticated initialization preparation denied", async () => {
    const result = await prepareDatasetInitialization({}, {});

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
    assert.equal(result.foodSafetyApproval, false);
    assert.equal(result.productReleaseAuthorized, false);
});

test("Unauthenticated initialization execution denied", async () => {
    const result = await executeDatasetInitialization(
        { confirmationToken: "a".repeat(64) },
        {}
    );

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Anonymous initialization preparation denied", async () => {
    const result = await prepareDatasetInitialization(
        {},
        {
            accountId: "anonymous",
            accountType: "anonymous"
        }
    );

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Anonymous initialization execution denied", async () => {
    const result = await executeDatasetInitialization(
        { confirmationToken: "a".repeat(64) },
        {
            accountId: "anonymous",
            accountType: "anonymous"
        }
    );

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Client-supplied permissions cannot authorize initialization", async () => {
    const result = await prepareDatasetInitialization(
        {
            canInitializeDataset: true,
            confirmInitialization: true,
            administrator: true
        },
        {}
    );

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});
