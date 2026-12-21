import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateStagedImpact,
    inspectStagedDataset,
    analyzeStagedDataset
} from "../src/staged-impact.js";

import {
    buildStagedDatasetRecord
} from "../src/staged-dataset-storage.js";

function fixture() {
    return {
        suppliers: [
            {
                id: "SUP-205",
                name: "Example Seasoning Supplier"
            },
            {
                id: "SUP-206",
                name: "Example Dairy Supplier"
            }
        ],

        ingredients: [
            {
                id: "ING-205",
                name: "Seasoning Blend",
                supplierId: "SUP-205",
                currentSpecVersion: "1.0",
                currentAllergens: ["milk"],
                sourceReference: "SPEC-205"
            },
            {
                id: "ING-206",
                name: "Milk Powder",
                supplierId: "SUP-206",
                currentSpecVersion: "2.0",
                currentAllergens: ["milk"],
                sourceReference: "SPEC-206"
            }
        ],

        recipes: [
            {
                id: "REC-205",
                name: "Seasoned Crackers",
                ingredientIds: ["ING-205"]
            },
            {
                id: "REC-206",
                name: "Creamy Crackers",
                ingredientIds: ["ING-205", "ING-206"]
            },
            {
                id: "REC-207",
                name: "Dairy Biscuits",
                ingredientIds: ["ING-206"]
            }
        ],

        products: [
            {
                id: "SKU-405",
                name: "Seasoned Crackers",
                recipeId: "REC-205",
                labelVersion: "LBL-405-v1",
                declaredAllergens: ["milk"]
            },
            {
                id: "SKU-406",
                name: "Creamy Crackers",
                recipeId: "REC-206",
                labelVersion: "LBL-406-v1",
                declaredAllergens: ["milk"]
            },
            {
                id: "SKU-407",
                name: "Dairy Biscuits",
                recipeId: "REC-207",
                labelVersion: "LBL-407-v1",
                declaredAllergens: ["milk"]
            }
        ]
    };
}

function record(dataset = fixture()) {
    return buildStagedDatasetRecord(
        dataset,
        "test-account",
        "FOODQA"
    );
}

function analyze(newAllergens, dataset = fixture()) {
    return calculateStagedImpact(
        record(dataset),
        {
            supplierId: "SUP-205",
            ingredientId: "ING-205",
            newAllergens
        }
    );
}

test("New allergen propagates to affected recipes", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.impactSummary.affectedRecipeCount,
        2
    );
});

test("New allergen propagates to affected products", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.impactSummary.affectedProductCount,
        2
    );
});

test("Missing sesame requires two label reviews", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.impactSummary.productsRequiringLabelReview,
        2
    );
});

test("Unrelated product remains unaffected", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.affectedProducts.some(
            product => product.productId === "SKU-407"
        ),
        false
    );
});

test("Supplier action identifier is dynamic", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.requiredQAActions[0].actionId,
        "QA-SUP-205-ING-205-SPEC"
    );
});

test("Three proposed QA actions generated", () => {
    const result = analyze("milk, sesame");

    assert.equal(
        result.impactSummary.proposedQAActionCount,
        3
    );
});

test("QA actions are proposals rather than live Jira tasks", () => {
    const result = analyze("milk, sesame");

    assert.ok(
        result.requiredQAActions.every(
            action =>
                action.status === "PROPOSED" &&
                action.jiraIssueCreated === false
        )
    );
});

test("Unchanged declaration produces no QA actions", () => {
    const result = analyze("milk");

    assert.equal(
        result.impactSummary.proposedQAActionCount,
        0
    );
});

test("Unchanged declaration produces no label reviews", () => {
    const result = analyze("milk");

    assert.equal(
        result.impactSummary.productsRequiringLabelReview,
        0
    );
});

test("Removed allergen detected", () => {
    const result = analyze("none");

    assert.deepEqual(
        result.specificationComparison.removedAllergens,
        ["milk"]
    );
});

test("Milk retained through another ingredient is detected", () => {
    const result = analyze("none");

    const product = result.affectedProducts.find(
        item => item.productId === "SKU-406"
    );

    assert.equal(
        product.retainedAllergensFromOtherIngredients[0].allergen,
        "milk"
    );

    assert.equal(
        product.retainedAllergensFromOtherIngredients[0]
            .sources[0].ingredientId,
        "ING-206"
    );
});

test("Retained allergen includes source evidence", () => {
    const result = analyze("none");

    const product = result.affectedProducts.find(
        item => item.productId === "SKU-406"
    );

    assert.equal(
        product.retainedAllergensFromOtherIngredients[0]
            .sources[0].sourceReference,
        "SPEC-206"
    );
});

test("Product without another milk source is distinguished", () => {
    const result = analyze("none");

    const product = result.affectedProducts.find(
        item => item.productId === "SKU-405"
    );

    assert.equal(
        product.retainedAllergensFromOtherIngredients.length,
        0
    );
});

test("Allergen removal is never automatically authorized", () => {
    const result = analyze("none");

    assert.ok(
        result.affectedProducts.every(
            product => product.allergenRemovalAuthorized === false
        )
    );
});

test("Already declared new allergen avoids addition mismatch", () => {
    const data = fixture();

    data.products[0].declaredAllergens.push("sesame");

    const result = analyze("milk, sesame", data);

    assert.equal(
        result.impactSummary.productsRequiringLabelReview,
        1
    );
});

test("Unknown supplier rejected", () => {
    assert.throws(() =>
        calculateStagedImpact(record(), {
            supplierId: "SUP-999",
            ingredientId: "ING-205",
            newAllergens: "milk, sesame"
        })
    );
});

test("Ingredient belonging to another supplier rejected", () => {
    assert.throws(() =>
        calculateStagedImpact(record(), {
            supplierId: "SUP-205",
            ingredientId: "ING-206",
            newAllergens: "milk, sesame"
        })
    );
});

test("Ambiguous allergen declaration rejected", () => {
    assert.throws(() =>
        analyze("milk and sesame")
    );
});

test("Modified stored dataset fails integrity verification", () => {
    const staged = record();

    staged.dataset.ingredients[0].currentAllergens.push("sesame");

    assert.throws(() =>
        calculateStagedImpact(staged, {
            supplierId: "SUP-205",
            ingredientId: "ING-205",
            newAllergens: "milk"
        }),
        /integrity verification/
    );
});

test("Analysis remains read-only", () => {
    const result = analyze("milk, sesame");

    assert.equal(result.readOnly, true);
    assert.equal(result.activeDatasetModified, false);
    assert.equal(result.jiraIssuesCreated, 0);
    assert.equal(result.foodSafetyApproval, false);
    assert.equal(result.productReleaseAuthorized, false);
});

test("Unauthenticated dataset inspection denied", async () => {
    const result = await inspectStagedDataset({}, {});

    assert.equal(result.success, false);
    assert.equal(
        result.status,
        "STAGED_DATASET_ACCESS_DENIED"
    );
});

test("Unauthenticated staged analysis denied", async () => {
    const result = await analyzeStagedDataset({}, {});

    assert.equal(result.success, false);
    assert.equal(
        result.status,
        "STAGED_DATASET_ACCESS_DENIED"
    );
});

test("Analysis does not modify stored manufacturing records", () => {
    const staged = record();

    const before = JSON.stringify(staged);

    calculateStagedImpact(staged, {
        supplierId: "SUP-205",
        ingredientId: "ING-205",
        newAllergens: "milk, sesame"
    });

    assert.equal(JSON.stringify(staged), before);
});
