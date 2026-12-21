import test from "node:test";
import assert from "node:assert/strict";

import {
    prepareManufacturingImport,
    executeManufacturingImport
} from "../src/secure-manufacturing-import.js";

test("Unauthenticated import preparation denied", async () => {
    const result = await prepareManufacturingImport({}, {});

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Unauthenticated import execution denied", async () => {
    const result = await executeManufacturingImport({}, {});

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Anonymous import preparation denied", async () => {
    const result = await prepareManufacturingImport(
        {},
        { accountId: "anonymous" }
    );

    assert.equal(result.success, false);
});

test("Anonymous import execution denied", async () => {
    const result = await executeManufacturingImport(
        {},
        { accountId: "anonymous" }
    );

    assert.equal(result.success, false);
});

test("Client supplied permissions cannot authorize imports", async () => {
    const result = await prepareManufacturingImport(
        {
            canInitializeDataset: true,
            authenticated: true,
            admin: true
        },
        {}
    );

    assert.equal(result.success, false);
    assert.equal(result.status, "WRITE_ACCESS_DENIED");
});

test("Denied import never authorizes product release", async () => {
    const result = await executeManufacturingImport({}, {});

    assert.equal(result.foodSafetyApproval, false);
    assert.equal(result.productReleaseAuthorized, false);
    assert.equal(result.activeDatasetModified, false);
    assert.equal(result.jiraIssuesCreated, 0);
});
