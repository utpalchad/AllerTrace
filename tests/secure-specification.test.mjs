import test from "node:test";
import assert from "node:assert/strict";

import {
    generateSpecificationFingerprint,
    prepareSpecificationRegistration
} from "../src/secure-specification.js";

const input = {
    supplierId: "SUP-104",
    ingredientId: "ING-104",
    proposedVersion: "1.5",
    newAllergens: "milk, peanuts, sesame",
    sourceReference: "SUPPLIER-SPEC-SUP-104-v1.5"
};

const analysis = {
    datasetVersion: 1,
    supplier: { id: "SUP-104" },
    ingredient: { id: "ING-104" },
    specificationComparison: {
        previousVersion: "1.2",
        previousAllergens: ["milk"],
        proposedAllergens: [
            "milk",
            "peanuts",
            "sesame"
        ]
    },
    affectedProducts: [],
    requiredQAActions: []
};

test("Fingerprint is deterministic", () => {
    assert.equal(
        generateSpecificationFingerprint(input, analysis),
        generateSpecificationFingerprint(input, analysis)
    );
});

test("Fingerprint is valid SHA-256", () => {
    assert.match(
        generateSpecificationFingerprint(input, analysis),
        /^[a-f0-9]{64}$/
    );
});

for (const [field, value] of [
    ["supplierId", "SUP-105"],
    ["ingredientId", "ING-105"],
    ["proposedVersion", "1.6"],
    ["newAllergens", "milk"],
    ["sourceReference", "DIFFERENT-SOURCE"]
]) {
    test(`Fingerprint changes when ${field} changes`, () => {
        assert.notEqual(
            generateSpecificationFingerprint(input, analysis),
            generateSpecificationFingerprint(
                { ...input, [field]: value },
                analysis
            )
        );
    });
}

test("Dataset version change invalidates fingerprint", () => {
    assert.notEqual(
        generateSpecificationFingerprint(input, analysis),
        generateSpecificationFingerprint(
            input,
            { ...analysis, datasetVersion: 2 }
        )
    );
});

test("Unauthenticated preparation is rejected", async () => {
    const result =
        await prepareSpecificationRegistration(input, {});

    assert.equal(result.success, false);
    assert.equal(result.confirmationToken, undefined);
});
