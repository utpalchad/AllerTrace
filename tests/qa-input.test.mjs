import assert from "node:assert/strict";
import { validateQAInput } from "../src/qa-input.js";

const valid = {
    supplierId: "SUP-104",
    ingredientId: "ING-104",
    newAllergens: "milk, sesame"
};

const tests = [
    ["Valid request", valid, true],

    ["Normalize IDs", {
        ...valid,
        supplierId: " sup-104 ",
        ingredientId: "ing-104"
    }, true],

    ["Duplicate allergens", {
        ...valid,
        newAllergens: "Sesame, Milk, milk"
    }, true],

    ["No allergens", {
        ...valid,
        newAllergens: "none"
    }, true],

    ["Missing supplier", {
        ...valid,
        supplierId: ""
    }, false],

    ["Invalid ingredient", {
        ...valid,
        ingredientId: "INVALID"
    }, false],

    ["Empty declaration", {
        ...valid,
        newAllergens: ""
    }, false],

    ["Mixed none declaration", {
        ...valid,
        newAllergens: "none, milk"
    }, false],

    ["Injected confirmation", {
        ...valid,
        confirmCreation: true
    }, false],

    ["Injected Jira project", {
        ...valid,
        projectKey: "OTHER"
    }, false],

    ["Injected permissions", {
        ...valid,
        canCreateQA: true
    }, false],

    ["Injected food safety approval", {
        ...valid,
        foodSafetyApproval: true
    }, false],

    ["Injected release authorization", {
        ...valid,
        productReleaseAuthorized: true
    }, false],

    ["HTML injection", {
        ...valid,
        newAllergens: "<script>alert(1)</script>"
    }, false],

    ["Oversized declaration", {
        ...valid,
        newAllergens: "a".repeat(501)
    }, false],

    ["Null request", null, false]
];

let passed = 0;

for (const [name, payload, expected] of tests) {
    const result = validateQAInput(payload);

    assert.equal(result.success, expected, name);

    console.log("PASS:", name);
    passed++;
}

const normalized = validateQAInput({
    supplierId: " sup-104 ",
    ingredientId: "ing-104",
    newAllergens: "Sesame, Milk, milk"
});

assert.deepEqual(normalized.payload, valid);

console.log("PASS: Canonical payload verification");

console.log(
    `\n${passed + 1}/${tests.length + 1} tests passed.`
);
