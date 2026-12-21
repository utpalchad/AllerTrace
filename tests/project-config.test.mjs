import test from "node:test";
import assert from "node:assert/strict";

import {
    isValidProjectKey,
    configureQAProject,
    getProjectSetupStatus
} from "../src/project-config.js";

test("Existing ATQA project key accepted", () => {
    assert.equal(isValidProjectKey("ATQA"), true);
});

test("Alternative project key accepted", () => {
    assert.equal(isValidProjectKey("FOODQA"), true);
});

test("Empty project key rejected", () => {
    assert.equal(isValidProjectKey(""), false);
});

test("Lowercase project key rejected", () => {
    assert.equal(isValidProjectKey("foodqa"), false);
});

test("JQL injection rejected", () => {
    assert.equal(
        isValidProjectKey('ATQA" OR project != "ATQA'),
        false
    );
});

test("HTML injection rejected", () => {
    assert.equal(isValidProjectKey("<script>"), false);
});

test("Oversized project key rejected", () => {
    assert.equal(isValidProjectKey("A".repeat(100)), false);
});

test("Non-string project key rejected", () => {
    assert.equal(isValidProjectKey(null), false);
});

test("Unauthenticated configuration blocked", async () => {
    const result = await configureQAProject(
        { projectKey: "ATQA" },
        {}
    );

    assert.equal(result.success, false);
    assert.equal(
        result.status,
        "PROJECT_CONFIGURATION_ACCESS_DENIED"
    );
});

test("Anonymous configuration blocked", async () => {
    const result = await configureQAProject(
        { projectKey: "ATQA" },
        {
            accountId: "anonymous",
            accountType: "anonymous"
        }
    );

    assert.equal(result.success, false);
});

test("Unauthenticated setup status blocked", async () => {
    const result = await getProjectSetupStatus({});

    assert.equal(result.success, false);
    assert.equal(result.status, "AUTHENTICATION_REQUIRED");
});
