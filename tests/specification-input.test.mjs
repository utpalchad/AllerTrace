import test from "node:test";
import assert from "node:assert/strict";

import {
    validateSpecificationInput
} from "../src/specification-input.js";

import {
    generateRegistryLockKey
} from "../src/specification-lock.js";

const valid = {
    supplierId: "SUP-104",
    ingredientId: "ING-104",
    newAllergens: "milk, sesame, peanuts",
    proposedVersion: "1.5",
    sourceReference: "SUPPLIER-SPEC-SUP-104-v1.5"
};

test("Valid specification accepted", () => {
    assert.equal(
        validateSpecificationInput(valid).success,
        true
    );
});

test("Missing version rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            proposedVersion: ""
        }).success,
        false
    );
});

test("Missing source rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            sourceReference: ""
        }).success,
        false
    );
});

test("Unexpected approval field rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            foodSafetyApproval: true
        }).success,
        false
    );
});

test("Unexpected confirmation field rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            confirmRegistration: true
        }).success,
        false
    );
});

test("Invalid supplier rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            supplierId: "UNKNOWN"
        }).success,
        false
    );
});

test("Invalid version rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            proposedVersion: "../1.5"
        }).success,
        false
    );
});

test("Oversized source rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            sourceReference: "A".repeat(501)
        }).success,
        false
    );
});

test("HTML source reference rejected", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            sourceReference: "<script>"
        }).success,
        false
    );
});

test("Empty allergen declaration supported", () => {
    assert.equal(
        validateSpecificationInput({
            ...valid,
            newAllergens: "none"
        }).success,
        true
    );
});

test("Equivalent registry identities share lock", () => {
    assert.equal(
        generateRegistryLockKey("SUP-104", "ING-104"),
        generateRegistryLockKey("sup-104", "ing-104")
    );
});

test("Different ingredients have different locks", () => {
    assert.notEqual(
        generateRegistryLockKey("SUP-104", "ING-104"),
        generateRegistryLockKey("SUP-104", "ING-105")
    );
});

test("Different suppliers have different locks", () => {
    assert.notEqual(
        generateRegistryLockKey("SUP-104", "ING-104"),
        generateRegistryLockKey("SUP-105", "ING-104")
    );
});
