const COLLECTIONS = [
    "suppliers",
    "ingredients",
    "recipes",
    "products"
];

const ID_PATTERN = /^[A-Z][A-Z0-9_-]{1,63}$/;

function validText(value, max = 200) {
    return typeof value === "string" &&
        value.trim().length > 0 &&
        value.length <= max &&
        !/[\u0000-\u001f\u007f<>]/.test(value);
}

function validAllergens(value) {
    return Array.isArray(value) &&
        value.length <= 30 &&
        new Set(value).size === value.length &&
        value.every(item =>
            typeof item === "string" &&
            /^[a-z][a-z0-9 -]{0,59}$/.test(item) &&
            item === item.trim() &&
            !/^(none|no allergens)$/.test(item) &&
            !/\b(and|or)\b/.test(item)
        );
}

export function validateManufacturingDataset(dataset) {
    const errors = [];
    const warnings = [];

    function addError(code, collection, recordId, message) {
        errors.push({
            code,
            collection,
            recordId,
            message
        });
    }

    function finish() {
        return {
            success: errors.length === 0,
            status: errors.length === 0
                ? "DATASET_VALID"
                : "DATASET_INVALID",
            errorCount: errors.length,
            warningCount: warnings.length,
            errors,
            warnings,
            recordsModified: false,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };
    }

    if (
        !dataset ||
        typeof dataset !== "object" ||
        Array.isArray(dataset)
    ) {
        addError(
            "INVALID_DATASET",
            null,
            null,
            "Expected a manufacturing dataset object."
        );

        return finish();
    }

    const indexes = {};

    for (const collection of COLLECTIONS) {
        indexes[collection] = new Map();

        if (!Array.isArray(dataset[collection])) {
            addError(
                "INVALID_COLLECTION",
                collection,
                null,
                "Expected an array of manufacturing records."
            );

            continue;
        }

        for (const record of dataset[collection]) {
            if (
                !record ||
                typeof record !== "object" ||
                Array.isArray(record) ||
                typeof record.id !== "string" ||
                !ID_PATTERN.test(record.id)
            ) {
                addError(
                    "INVALID_RECORD_ID",
                    collection,
                    null,
                    "Invalid manufacturing record identifier."
                );

                continue;
            }

            if (indexes[collection].has(record.id)) {
                addError(
                    "DUPLICATE_ID",
                    collection,
                    record.id,
                    "Duplicate record identifier."
                );

                continue;
            }

            indexes[collection].set(record.id, record);

            if (!validText(record.name)) {
                addError(
                    "INVALID_NAME",
                    collection,
                    record.id,
                    "A valid record name is required."
                );
            }
        }
    }

    for (const ingredient of indexes.ingredients.values()) {
        if (!indexes.suppliers.has(ingredient.supplierId)) {
            addError(
                "UNKNOWN_SUPPLIER",
                "ingredients",
                ingredient.id,
                "Ingredient references an unknown supplier."
            );
        }

        if (!validText(ingredient.currentSpecVersion, 80)) {
            addError(
                "INVALID_SPECIFICATION_VERSION",
                "ingredients",
                ingredient.id,
                "A specification version is required."
            );
        }

        if (!validText(ingredient.sourceReference, 300)) {
            addError(
                "MISSING_SOURCE_REFERENCE",
                "ingredients",
                ingredient.id,
                "A specification source reference is required."
            );
        }

        if (!validAllergens(ingredient.currentAllergens)) {
            addError(
                "INVALID_INGREDIENT_ALLERGENS",
                "ingredients",
                ingredient.id,
                "Invalid ingredient allergen declaration."
            );
        }
    }

    for (const recipe of indexes.recipes.values()) {
        if (
            !Array.isArray(recipe.ingredientIds) ||
            recipe.ingredientIds.length === 0
        ) {
            addError(
                "EMPTY_RECIPE",
                "recipes",
                recipe.id,
                "A recipe must reference at least one ingredient."
            );

            continue;
        }

        const seen = new Set();

        for (const ingredientId of recipe.ingredientIds) {
            if (seen.has(ingredientId)) {
                addError(
                    "DUPLICATE_RECIPE_INGREDIENT",
                    "recipes",
                    recipe.id,
                    "Duplicate ingredient dependency."
                );
            }

            seen.add(ingredientId);

            if (!indexes.ingredients.has(ingredientId)) {
                addError(
                    "UNKNOWN_INGREDIENT",
                    "recipes",
                    recipe.id,
                    `Unknown ingredient: ${
                        typeof ingredientId === "string" &&
                        ID_PATTERN.test(ingredientId)
                            ? ingredientId
                            : "invalid identifier"
                    }`
                );
            }
        }
    }

    for (const product of indexes.products.values()) {
        if (!indexes.recipes.has(product.recipeId)) {
            addError(
                "UNKNOWN_RECIPE",
                "products",
                product.id,
                "Product references an unknown recipe."
            );
        }

        if (!validText(product.labelVersion, 100)) {
            addError(
                "INVALID_LABEL_VERSION",
                "products",
                product.id,
                "A product label version is required."
            );
        }

        if (!validAllergens(product.declaredAllergens)) {
            addError(
                "INVALID_LABEL_ALLERGENS",
                "products",
                product.id,
                "Invalid product label allergen declaration."
            );
        }
    }

    for (const collection of COLLECTIONS) {
        if (indexes[collection].size === 0) {
            warnings.push({
                code: "EMPTY_COLLECTION",
                collection,
                message: "No records in this collection."
            });
        }
    }

    return finish();
}
