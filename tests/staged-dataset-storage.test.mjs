import test from "node:test";
import assert from "node:assert/strict";

import {
    buildStagedDatasetRecord,
    getStagedDataset,
    saveStagedDataset
} from "../src/staged-dataset-storage.js";

function fixture() {
    return {
        suppliers: [
            {
                id: "SUP-205",
                name: "Example Supplier"
            }
        ],
        ingredients: [
            {
                id: "ING-205",
                name: "Seasoning",
                supplierId: "SUP-205",
                currentSpecVersion: "1.0",
                currentAllergens: ["milk"],
                sourceReference: "SPEC-205"
            }
        ],
        recipes: [
            {
                id: "REC-205",
                name: "Example Recipe",
                ingredientIds: ["ING-205"]
            }
        ],
        products: [
            {
                id: "SKU-405",
                name: "Example Product",
                recipeId: "REC-205",
                labelVersion: "LBL-405-v1",
                declaredAllergens: ["milk"]
            }
        ]
    };
}

function build(dataset = fixture()) {
    return buildStagedDatasetRecord(
        dataset,
        "test-account",
        "FOODQA"
    );
}

test("Valid staged dataset record created", () => {
    const record = build();

    assert.equal(record.status, "STAGED");
    assert.equal(
        record.dataMode,
        "STAGED_MANUFACTURING_DATA"
    );
});

test("Dataset ID matches fingerprint", () => {
    const record = build();

    assert.equal(record.datasetId, record.fingerprint);
    assert.match(record.datasetId, /^[a-f0-9]{64}$/);
});

test("Identical datasets have identical identities", () => {
    assert.equal(
        build().datasetId,
        build().datasetId
    );
});

test("Actor identity is preserved", () => {
    assert.equal(build().createdBy, "test-account");
});

test("Project identity is preserved", () => {
    assert.equal(build().projectKey, "FOODQA");
});

test("Missing actor rejected", () => {
    assert.throws(() =>
        buildStagedDatasetRecord(
            fixture(),
            "",
            "FOODQA"
        )
    );
});

test("Anonymous actor rejected", () => {
    assert.throws(() =>
        buildStagedDatasetRecord(
            fixture(),
            "anonymous",
            "FOODQA"
        )
    );
});

test("Invalid project rejected", () => {
    assert.throws(() =>
        buildStagedDatasetRecord(
            fixture(),
            "test-account",
            "invalid project"
        )
    );
});

test("Invalid dependencies rejected", () => {
    const data = fixture();

    data.recipes[0].ingredientIds.push("ING-999");

    assert.throws(() => build(data));
});

test("Staged records never authorize product release", () => {
    const record = build();

    assert.equal(record.foodSafetyApproval, false);
    assert.equal(record.productReleaseAuthorized, false);
});

test("Unexpected approval metadata removed", () => {
    const data = fixture();

    data.products[0].foodSafetyApproval = true;

    assert.equal(
        Object.hasOwn(
            build(data).dataset.products[0],
            "foodSafetyApproval"
        ),
        false
    );
});

test("Oversized dataset rejected", () => {
    const data = fixture();

    for (let i = 0; i < 1000; i++) {
        data.suppliers.push({
            id: `SUP-EXTRA-${i}`,
            name: "A".repeat(190)
        });
    }

    assert.throws(
        () => build(data),
        /size limit/
    );
});

test("Invalid dataset identifier rejected before storage", async () => {
    await assert.rejects(
        () => getStagedDataset("invalid", "FOODQA"),
        /Invalid dataset identifier/
    );
});

test("Incorrect confirmation fingerprint rejected", async () => {
    await assert.rejects(
        () => saveStagedDataset(
            fixture(),
            "test-account",
            "FOODQA",
            "0".repeat(64)
        ),
        /fingerprint mismatch/
    );
});
