import test from "node:test";
import assert from "node:assert/strict";

import {
    convertManufacturingCSV
} from "../src/manufacturing-import.js";

function fixture() {
    return {
        suppliers:
            "id,name\nSUP-001,Demo Supplier",

        ingredients:
            "id,name,supplierId,currentSpecVersion,currentAllergens,sourceReference\n" +
            'ING-001,Seasoning,SUP-001,1.0,"milk, sesame",SPEC-001',

        recipes:
            "id,name\nREC-001,Demo Recipe",

        recipeIngredients:
            "recipeId,ingredientId\nREC-001,ING-001",

        products:
            "id,name,recipeId,labelVersion,declaredAllergens\n" +
            "SKU-001,Demo Product,REC-001,LBL-001-v1,milk"
    };
}

test("Valid manufacturing import accepted", () => {
    const result = convertManufacturingCSV(fixture());

    assert.equal(result.success, true);
    assert.equal(result.status, "IMPORT_PREVIEW_READY");
});

test("Correct record counts", () => {
    const result = convertManufacturingCSV(fixture());

    assert.equal(result.recordCounts.total, 4);
    assert.equal(result.recordCounts.relationships, 1);
});

test("Allergens normalized into arrays", () => {
    const result = convertManufacturingCSV(fixture());

    assert.deepEqual(
        result.dataset.ingredients[0].currentAllergens,
        ["milk", "sesame"]
    );
});

test("Recipe relationships assembled correctly", () => {
    const result = convertManufacturingCSV(fixture());

    assert.deepEqual(
        result.dataset.recipes[0].ingredientIds,
        ["ING-001"]
    );
});

test("Missing CSV file rejected", () => {
    const files = fixture();
    delete files.suppliers;

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Unexpected CSV file rejected", () => {
    const files = fixture();
    files.permissions = "admin,true";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Unknown supplier rejected", () => {
    const files = fixture();

    files.ingredients = files.ingredients.replace(
        "SUP-001", "SUP-999"
    );

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Unknown ingredient dependency rejected", () => {
    const files = fixture();

    files.recipeIngredients =
        "recipeId,ingredientId\nREC-001,ING-999";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Unknown recipe relationship rejected", () => {
    const files = fixture();

    files.recipeIngredients =
        "recipeId,ingredientId\nREC-999,ING-001";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Duplicate recipe relationship rejected", () => {
    const files = fixture();

    files.recipeIngredients += "\nREC-001,ING-001";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Explicit no allergens accepted", () => {
    const files = fixture();

    files.ingredients = files.ingredients.replace(
        '"milk, sesame"', "none"
    );

    const result = convertManufacturingCSV(files);

    assert.equal(result.success, true);

    assert.deepEqual(
        result.dataset.ingredients[0].currentAllergens,
        []
    );
});

test("Ambiguous allergens rejected", () => {
    const files = fixture();

    files.ingredients = files.ingredients.replace(
        '"milk, sesame"', "milk or sesame"
    );

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Blank allergen declaration rejected", () => {
    const files = fixture();

    files.ingredients = files.ingredients.replace(
        '"milk, sesame"', ""
    );

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Incorrect columns rejected", () => {
    const files = fixture();

    files.suppliers =
        "id,name,approval\nSUP-001,Supplier,true";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Duplicate manufacturing IDs rejected", () => {
    const files = fixture();

    files.suppliers += "\nSUP-001,Another Supplier";

    assert.equal(
        convertManufacturingCSV(files).success,
        false
    );
});

test("Import preview never modifies records", () => {
    const result = convertManufacturingCSV(fixture());

    assert.equal(result.recordsModified, false);
    assert.equal(result.jiraIssuesCreated, 0);
    assert.equal(result.foodSafetyApproval, false);
    assert.equal(result.productReleaseAuthorized, false);
});
