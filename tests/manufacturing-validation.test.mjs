import test from "node:test";
import assert from "node:assert/strict";

import {
    validateManufacturingDataset
} from "../src/manufacturing-validation.js";

function fixture() {
    return {
        suppliers: [
            {
                id: "SUP-001",
                name: "Demo Supplier"
            }
        ],
        ingredients: [
            {
                id: "ING-001",
                name: "Seasoning",
                supplierId: "SUP-001",
                currentSpecVersion: "1.0",
                currentAllergens: ["milk"],
                sourceReference: "SPEC-001"
            }
        ],
        recipes: [
            {
                id: "REC-001",
                name: "Demo Recipe",
                ingredientIds: ["ING-001"]
            }
        ],
        products: [
            {
                id: "SKU-001",
                name: "Demo Product",
                recipeId: "REC-001",
                labelVersion: "LBL-001-v1",
                declaredAllergens: ["milk"]
            }
        ]
    };
}

function hasError(dataset, code) {
    return validateManufacturingDataset(dataset)
        .errors.some(error => error.code === code);
}

test("Complete dataset accepted", () => {
    assert.equal(
        validateManufacturingDataset(fixture()).success,
        true
    );
});

test("Null dataset rejected", () => {
    assert.equal(hasError(null, "INVALID_DATASET"), true);
});

test("Missing collection rejected", () => {
    const data = fixture();
    delete data.recipes;

    assert.equal(
        hasError(data, "INVALID_COLLECTION"),
        true
    );
});

test("Duplicate supplier rejected", () => {
    const data = fixture();
    data.suppliers.push({ ...data.suppliers[0] });

    assert.equal(hasError(data, "DUPLICATE_ID"), true);
});

test("Invalid record ID rejected", () => {
    const data = fixture();
    data.suppliers[0].id = "<script>";

    assert.equal(hasError(data, "INVALID_RECORD_ID"), true);
});

test("Unknown supplier rejected", () => {
    const data = fixture();
    data.ingredients[0].supplierId = "SUP-999";

    assert.equal(hasError(data, "UNKNOWN_SUPPLIER"), true);
});

test("Unknown ingredient rejected", () => {
    const data = fixture();
    data.recipes[0].ingredientIds.push("ING-999");

    assert.equal(hasError(data, "UNKNOWN_INGREDIENT"), true);
});

test("Unknown recipe rejected", () => {
    const data = fixture();
    data.products[0].recipeId = "REC-999";

    assert.equal(hasError(data, "UNKNOWN_RECIPE"), true);
});

test("Empty recipe rejected", () => {
    const data = fixture();
    data.recipes[0].ingredientIds = [];

    assert.equal(hasError(data, "EMPTY_RECIPE"), true);
});

test("Duplicate recipe ingredient rejected", () => {
    const data = fixture();
    data.recipes[0].ingredientIds.push("ING-001");

    assert.equal(
        hasError(data, "DUPLICATE_RECIPE_INGREDIENT"),
        true
    );
});

test("Missing specification evidence rejected", () => {
    const data = fixture();
    data.ingredients[0].sourceReference = "";

    assert.equal(
        hasError(data, "MISSING_SOURCE_REFERENCE"),
        true
    );
});

test("Ambiguous allergen declaration rejected", () => {
    const data = fixture();
    data.ingredients[0].currentAllergens = [
        "milk or sesame"
    ];

    assert.equal(
        hasError(data, "INVALID_INGREDIENT_ALLERGENS"),
        true
    );
});

test("Duplicate label allergens rejected", () => {
    const data = fixture();
    data.products[0].declaredAllergens = ["milk", "milk"];

    assert.equal(
        hasError(data, "INVALID_LABEL_ALLERGENS"),
        true
    );
});

test("Empty allergen arrays accepted", () => {
    const data = fixture();
    data.ingredients[0].currentAllergens = [];
    data.products[0].declaredAllergens = [];

    assert.equal(
        validateManufacturingDataset(data).success,
        true
    );
});

test("Validation does not mutate records", () => {
    const data = fixture();
    const original = JSON.stringify(data);

    validateManufacturingDataset(data);

    assert.equal(JSON.stringify(data), original);
});

test("Validation never grants safety approval", () => {
    const result = validateManufacturingDataset(fixture());

    assert.equal(result.foodSafetyApproval, false);
    assert.equal(result.productReleaseAuthorized, false);
    assert.equal(result.recordsModified, false);
});
