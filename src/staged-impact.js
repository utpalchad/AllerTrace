import {
    calculateSupplierImpact,
    parseAllergens
} from "./allertrace-mcp.js";

import {
    fingerprintManufacturingDataset
} from "./manufacturing-fingerprint.js";

import {
    getStagedDataset
} from "./staged-dataset-storage.js";

import {
    getUserCapabilities
} from "./authorization.js";

const SAFETY = Object.freeze({
    readOnly: true,
    activeDatasetModified: false,
    jiraIssuesCreated: 0,
    foodSafetyApproval: false,
    productReleaseAuthorized: false
});

function failure(status, message) {
    return {
        success: false,
        status,
        message,
        ...SAFETY
    };
}

function validId(value) {
    return typeof value === "string" &&
        /^[A-Z][A-Z0-9_-]{1,63}$/.test(value);
}

export function calculateStagedImpact(record, payload) {
    if (
        !record ||
        record.status !== "STAGED" ||
        record.dataMode !== "STAGED_MANUFACTURING_DATA"
    ) {
        throw new Error("A staged manufacturing dataset is required.");
    }

    if (
        !payload ||
        !validId(payload.supplierId) ||
        !validId(payload.ingredientId)
    ) {
        throw new Error("Invalid supplier or ingredient identifier.");
    }

    if (
        fingerprintManufacturingDataset(record.dataset) !==
        record.datasetId
    ) {
        throw new Error("Dataset integrity verification failed.");
    }

    const allergens = parseAllergens(
        payload.newAllergens
    );

    const analysis = calculateSupplierImpact(
        payload.supplierId,
        payload.ingredientId,
        allergens,
        {
            dataset: record.dataset,
            datasetVersion: record.schemaVersion,
            dataMode: record.dataMode
        }
    );

    const ingredientMap = new Map(
        record.dataset.ingredients.map(
            ingredient => [ingredient.id, ingredient]
        )
    );

    const recipeMap = new Map(
        record.dataset.recipes.map(
            recipe => [recipe.id, recipe]
        )
    );

    const removed =
        analysis.specificationComparison.removedAllergens;

    const affectedProducts =
        analysis.affectedProducts.map(product => {
            const recipe = recipeMap.get(product.recipeId);

            const otherIngredients = recipe.ingredientIds
                .filter(id => id !== payload.ingredientId)
                .map(id => ingredientMap.get(id));

            const retainedAllergens = removed
                .map(allergen => ({
                    allergen,
                    sources: otherIngredients
                        .filter(ingredient =>
                            ingredient.currentAllergens.includes(allergen)
                        )
                        .map(ingredient => ({
                            ingredientId: ingredient.id,
                            ingredientName: ingredient.name,
                            sourceReference: ingredient.sourceReference
                        }))
                }))
                .filter(item => item.sources.length > 0);

            return {
                ...product,
                retainedAllergensFromOtherIngredients:
                    retainedAllergens,
                allergenRemovalAuthorized: false
            };
        });

    const proposedActions =
        analysis.requiredQAActions.map(action => ({
            ...action,
            status: "PROPOSED",
            jiraIssueCreated: false
        }));

    const impactSummary = {
        ...analysis.impactSummary,
        proposedQAActionCount: proposedActions.length
    };

    delete impactSummary.openQAActionCount;

    return {
        ...analysis,
        datasetId: record.datasetId,
        datasetFingerprint: record.fingerprint,
        impactSummary,
        affectedProducts,
        requiredQAActions: proposedActions,
        safetyNotice:
            "Read-only analysis of an isolated manufacturing dataset. " +
            "Allergen removal requires qualified human verification. " +
            "This output does not authorize label changes, " +
            "food safety approval or product release.",
        ...SAFETY
    };
}

export async function inspectStagedDataset(payload, context) {
    try {
        const access = await getUserCapabilities(context);

        if (
            access.success !== true ||
            access.authenticated !== true ||
            access.canInitializeDataset !== true
        ) {
            return failure("STAGED_DATASET_ACCESS_DENIED");
        }

        if (
            typeof payload?.datasetId !== "string" ||
            !/^[a-f0-9]{64}$/.test(payload.datasetId)
        ) {
            return failure("INVALID_DATASET_ID");
        }

        const record = await getStagedDataset(
            payload.datasetId,
            access.projectKey
        );

        if (!record) {
            return failure("STAGED_DATASET_NOT_FOUND");
        }

        return {
            success: true,
            status: "STAGED_DATASET_AVAILABLE",
            datasetId: record.datasetId,
            dataMode: record.dataMode,
            createdAt: record.createdAt,
            dataset: record.dataset,
            ...SAFETY
        };

    } catch {
        return failure("STAGED_DATASET_READ_FAILED");
    }
}

export async function analyzeStagedDataset(payload, context) {
    try {
        const access = await getUserCapabilities(context);

        if (
            access.success !== true ||
            access.authenticated !== true ||
            access.canInitializeDataset !== true
        ) {
            return failure("STAGED_DATASET_ACCESS_DENIED");
        }

        if (
            typeof payload?.datasetId !== "string" ||
            !/^[a-f0-9]{64}$/.test(payload.datasetId)
        ) {
            return failure("INVALID_DATASET_ID");
        }

        const record = await getStagedDataset(
            payload.datasetId,
            access.projectKey
        );

        if (!record) {
            return failure("STAGED_DATASET_NOT_FOUND");
        }

        return calculateStagedImpact(record, payload);

    } catch {
        return failure(
            "STAGED_ANALYSIS_FAILED",
            "Verify the dataset, supplier, ingredient and allergen declaration."
        );
    }
}
