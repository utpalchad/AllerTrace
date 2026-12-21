import { createHash } from "node:crypto";

import {
    validateManufacturingDataset
} from "./manufacturing-validation.js";

function sortStrings(values) {
    return [...values].sort();
}

function sortRecords(records) {
    return [...records].sort((a, b) =>
        a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    );
}

export function canonicalizeManufacturingDataset(dataset) {
    const validation =
        validateManufacturingDataset(dataset);

    if (!validation.success) {
        throw new Error("Invalid manufacturing dataset.");
    }

    const canonical = {
        suppliers: sortRecords(dataset.suppliers)
            .map(record => ({
                id: record.id,
                name: record.name
            })),

        ingredients: sortRecords(dataset.ingredients)
            .map(record => ({
                id: record.id,
                name: record.name,
                supplierId: record.supplierId,
                currentSpecVersion: record.currentSpecVersion,
                currentAllergens: sortStrings(
                    record.currentAllergens
                ),
                sourceReference: record.sourceReference
            })),

        recipes: sortRecords(dataset.recipes)
            .map(record => ({
                id: record.id,
                name: record.name,
                ingredientIds: sortStrings(
                    record.ingredientIds
                )
            })),

        products: sortRecords(dataset.products)
            .map(record => ({
                id: record.id,
                name: record.name,
                recipeId: record.recipeId,
                labelVersion: record.labelVersion,
                declaredAllergens: sortStrings(
                    record.declaredAllergens
                )
            }))
    };

    for (const collection of Object.values(canonical)) {
        if (!collection.length) {
            throw new Error(
                "Imported collections must not be empty."
            );
        }
    }

    return canonical;
}

export function fingerprintManufacturingDataset(dataset) {
    const canonical =
        canonicalizeManufacturingDataset(dataset);

    return createHash("sha256")
        .update(JSON.stringify({
            schemaVersion: 1,
            dataset: canonical
        }))
        .digest("hex");
}
