import { parseCSV } from "./csv-parser.js";
import {
    validateManufacturingDataset
} from "./manufacturing-validation.js";

const SCHEMAS = Object.freeze({
    suppliers: [
        "id", "name"
    ],
    ingredients: [
        "id", "name", "supplierId",
        "currentSpecVersion", "currentAllergens",
        "sourceReference"
    ],
    recipes: [
        "id", "name"
    ],
    recipeIngredients: [
        "recipeId", "ingredientId"
    ],
    products: [
        "id", "name", "recipeId",
        "labelVersion", "declaredAllergens"
    ]
});

function normalizeAllergens(value) {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 500
    ) {
        throw new Error(
            "An explicit allergen declaration is required."
        );
    }

    const normalized = value.trim().toLowerCase();

    if (/^(none|no allergens)$/.test(normalized)) {
        return [];
    }

    const allergens = normalized.split(",")
        .map(item => item.trim());

    if (
        allergens.length > 30 ||
        allergens.some(item =>
            !/^[a-z][a-z0-9 -]{0,59}$/.test(item) ||
            /^(none|no allergens)$/.test(item) ||
            /\b(and|or)\b/.test(item)
        )
    ) {
        throw new Error(
            "Invalid or ambiguous allergen declaration."
        );
    }

    return [...new Set(allergens)].sort();
}

function readCollection(files, collection) {
    const rows = parseCSV(files[collection]);
    const expected = SCHEMAS[collection];

    if (!rows.length) {
        throw new Error(
            `${collection}: at least one record is required.`
        );
    }

    for (const row of rows) {
        const actual = Object.keys(row);

        if (
            actual.length !== expected.length ||
            !expected.every(key =>
                Object.prototype.hasOwnProperty.call(row, key)
            )
        ) {
            throw new Error(
                `${collection}: invalid CSV columns.`
            );
        }
    }

    return rows;
}

export function convertManufacturingCSV(files) {
    const safety = {
        recordsModified: false,
        jiraIssuesCreated: 0,
        foodSafetyApproval: false,
        productReleaseAuthorized: false
    };

    try {
        if (
            !files ||
            typeof files !== "object" ||
            Array.isArray(files)
        ) {
            throw new Error("Invalid manufacturing import.");
        }

        const required = Object.keys(SCHEMAS);
        const supplied = Object.keys(files);

        if (
            supplied.length !== required.length ||
            !required.every(key =>
                Object.prototype.hasOwnProperty.call(files, key) &&
                typeof files[key] === "string"
            )
        ) {
            throw new Error(
                "Exactly five manufacturing CSV files are required."
            );
        }

        const suppliers = readCollection(files, "suppliers");

        const ingredients = readCollection(
            files, "ingredients"
        ).map(row => ({
            ...row,
            currentAllergens: normalizeAllergens(
                row.currentAllergens
            )
        }));

        const recipes = readCollection(
            files, "recipes"
        ).map(row => ({
            ...row,
            ingredientIds: []
        }));

        const relationships = readCollection(
            files, "recipeIngredients"
        );

        const recipeIndex = new Map(
            recipes.map(recipe => [recipe.id, recipe])
        );

        for (const relationship of relationships) {
            const recipe = recipeIndex.get(
                relationship.recipeId
            );

            if (!recipe) {
                throw new Error(
                    "A recipe relationship references an unknown recipe."
                );
            }

            recipe.ingredientIds.push(
                relationship.ingredientId
            );
        }

        const products = readCollection(
            files, "products"
        ).map(row => ({
            ...row,
            declaredAllergens: normalizeAllergens(
                row.declaredAllergens
            )
        }));

        const dataset = {
            suppliers,
            ingredients,
            recipes,
            products
        };

        const validation =
            validateManufacturingDataset(dataset);

        if (!validation.success) {
            return {
                success: false,
                status: "IMPORT_VALIDATION_FAILED",
                validation,
                ...safety
            };
        }

        return {
            success: true,
            status: "IMPORT_PREVIEW_READY",
            dataset,
            validation,
            recordCounts: {
                suppliers: suppliers.length,
                ingredients: ingredients.length,
                recipes: recipes.length,
                products: products.length,
                relationships: relationships.length,
                total:
                    suppliers.length +
                    ingredients.length +
                    recipes.length +
                    products.length
            },
            ...safety
        };

    } catch (error) {
        return {
            success: false,
            status: "IMPORT_CONVERSION_FAILED",
            message: error.message,
            ...safety
        };
    }
}
