import { generateRegistryLockKey } from "./specification-lock.js";

// ALLERTRACE - Supplier Specification Registry
// Persistent proposed specification revisions.

import { kvs } from "@forge/kvs";
import { createHash } from "node:crypto";
import { getStoredDataset } from "./storage.js";

const REGISTRY_SCHEMA_VERSION = 1;

function normalizeId(value) {
    return String(value || "").trim().toUpperCase();
}

function normalizeAllergens(value) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error("An allergen declaration is required.");
    }

    if (/^(none|no allergens)$/i.test(value.trim())) {
        return [];
    }

    const allergens = value
        .split(",")
        .map(item => item.trim().toLowerCase());

    if (allergens.some(item => !item)) {
        throw new Error("Invalid allergen declaration.");
    }

    if (allergens.includes("none") ||
        allergens.includes("no allergens")) {
        throw new Error(
            "Use 'none' only as a standalone declaration."
        );
    }

    return [...new Set(allergens)].sort();
}


function registryKey(supplierId, ingredientId) {
    const identity = JSON.stringify([
        supplierId,
        ingredientId
    ]);

    const hash = createHash("sha256")
        .update(identity)
        .digest("hex");

    return `allertrace:specifications:${hash}`;
}


async function loadIngredient(supplierId, ingredientId) {
    const record = await getStoredDataset();

    if (!record) {
        throw new Error("Manufacturing database is not initialized.");
    }

    const supplier = record.dataset.suppliers.find(
        item => item.id === supplierId
    );

    const ingredient = record.dataset.ingredients.find(
        item => item.id === ingredientId
    );

    if (!supplier) {
        throw new Error(`Unknown supplier: ${supplierId}`);
    }

    if (!ingredient) {
        throw new Error(`Unknown ingredient: ${ingredientId}`);
    }

    if (ingredient.supplierId !== supplierId) {
        throw new Error(
            "Ingredient does not belong to this supplier."
        );
    }

    return {
        supplier,
        ingredient,
        datasetVersion: record.datasetVersion
    };
}


async function loadRegistry(supplierId, ingredientId) {
    const key = registryKey(supplierId, ingredientId);
    const existing = await kvs.get(key);

    if (existing) {
        if (
            existing.schemaVersion !== REGISTRY_SCHEMA_VERSION ||
            !Array.isArray(existing.revisions)
        ) {
            throw new Error("Invalid specification registry.");
        }
    }

    return {
        key,
        revisions: existing?.revisions || []
    };
}


// Register a proposed specification without activating it.

export async function registerSpecificationChange(
    payload = {},
    registryClaim = null
) {
    if (
        registryClaim?.success !== true ||
        typeof registryClaim.executionId !== "string" ||
        typeof registryClaim.key !== "string"
    ) {
        return {
            success: false,
            status: "REGISTRY_LOCK_REQUIRED",
            recordsWritten: false
        };
    }

    try {
        const expectedKey = generateRegistryLockKey(
            normalizeId(payload.supplierId),
            normalizeId(payload.ingredientId)
        );

        const currentLock = await kvs.get(expectedKey);

        if (
            registryClaim.key !== expectedKey ||
            !currentLock ||
            currentLock.executionId !== registryClaim.executionId
        ) {
            return {
                success: false,
                status: "REGISTRY_LOCK_OWNERSHIP_MISMATCH",
                recordsWritten: false
            };
        }
    } catch {
        return {
            success: false,
            status: "REGISTRY_LOCK_VERIFICATION_FAILED",
            recordsWritten: false
        };
    }

    try {
        if (payload.confirmRegistration !== true) {
            return {
                success: false,
                status: "CONFIRMATION_REQUIRED",
                recordsWritten: false
            };
        }

        const supplierId = normalizeId(payload.supplierId);
        const ingredientId = normalizeId(payload.ingredientId);

        const proposedVersion = String(
            payload.proposedVersion || ""
        ).trim();

        const sourceReference = String(
            payload.sourceReference || ""
        ).trim();

        if (!proposedVersion || proposedVersion.length > 80) {
            throw new Error("A valid proposed version is required.");
        }

        if (!sourceReference || sourceReference.length > 500) {
            throw new Error("A valid source reference is required.");
        }

        const proposedAllergens = normalizeAllergens(
            payload.newAllergens
        );

        const {
            supplier,
            ingredient,
            datasetVersion
        } = await loadIngredient(supplierId, ingredientId);

        if (proposedVersion === ingredient.currentSpecVersion) {
            throw new Error(
                "Proposed version must differ from the current version."
            );
        }

        const previousAllergens = [
            ...ingredient.currentAllergens
        ].sort();

        const addedAllergens = proposedAllergens.filter(
            allergen => !previousAllergens.includes(allergen)
        );

        const removedAllergens = previousAllergens.filter(
            allergen => !proposedAllergens.includes(allergen)
        );

        const { key, revisions } = await loadRegistry(
            supplierId,
            ingredientId
        );

        const existing = revisions.find(
            item => item.proposedVersion === proposedVersion
        );

        if (existing) {
            const identical =
                JSON.stringify(existing.proposedAllergens) ===
                JSON.stringify(proposedAllergens) &&
                existing.sourceReference === sourceReference &&
                existing.previousVersion ===
                    ingredient.currentSpecVersion &&
                existing.datasetVersion === datasetVersion;

            return {
                success: identical,
                status: identical
                    ? "SPECIFICATION_ALREADY_REGISTERED"
                    : "VERSION_CONFLICT",
                recordsWritten: false,
                revision: existing
            };
        }

        const fingerprint = createHash("sha256")
            .update(JSON.stringify({
                supplierId,
                ingredientId,
                proposedVersion
            }))
            .digest("hex")
            .slice(0, 24);

        const revision = {
            revisionId: `SPEC-${fingerprint}`,

            supplierId,
            supplierName: supplier.name,

            ingredientId,
            ingredientName: ingredient.name,

            previousVersion: ingredient.currentSpecVersion,
            proposedVersion,

            previousAllergens,
            proposedAllergens,
            addedAllergens,
            removedAllergens,

            sourceReference,
            previousSourceReference: ingredient.sourceReference,

            datasetVersion,
            registeredAt: new Date().toISOString(),

            status: "PROPOSED_PENDING_QA_REVIEW",
            sourceVerified: false,
            active: false,
            foodSafetyApproval: false
        };

        await kvs.set(key, {
            schemaVersion: REGISTRY_SCHEMA_VERSION,
            revisions: [...revisions, revision]
        });

        return {
            success: true,
            tool: "register-specification-change",
            status: "SPECIFICATION_REGISTERED",
            dataMode: "PERSISTENT_DEMO_DATA",
            recordsWritten: true,

            revision,

            activeSpecificationModified: false,
            productLabelsModified: false,
            jiraIssuesCreated: 0,

            safetyNotice:
                "This is an unverified proposed specification. " +
                "Registration does not constitute QA approval."
        };

    } catch (error) {
        return {
            success: false,
            tool: "register-specification-change",
            status: "REGISTRATION_FAILED",
            error: error.message
        };
    }
}


// Retrieve current baseline and proposed specification history.

export async function getSpecificationHistory(payload = {}) {
    try {
        const supplierId = normalizeId(payload.supplierId);
        const ingredientId = normalizeId(payload.ingredientId);

        const {
            supplier,
            ingredient,
            datasetVersion
        } = await loadIngredient(supplierId, ingredientId);

        const { revisions } = await loadRegistry(
            supplierId,
            ingredientId
        );

        return {
            success: true,
            tool: "get-specification-history",
            mode: "READ_ONLY",
            dataMode: "PERSISTENT_DEMO_DATA",

            supplier: {
                id: supplier.id,
                name: supplier.name
            },

            ingredient: {
                id: ingredient.id,
                name: ingredient.name
            },

            datasetVersion,

            currentSpecification: {
                version: ingredient.currentSpecVersion,
                allergens: ingredient.currentAllergens,
                sourceReference: ingredient.sourceReference,
                status: "CURRENT_BASELINE"
            },

            totalProposedRevisions: revisions.length,

            proposedRevisions: [...revisions].sort(
                (a, b) =>
                    b.registeredAt.localeCompare(a.registeredAt)
            ),

            recordsModified: false,
            foodSafetyApproval: false,

            safetyNotice:
                "Proposed revisions are not active specifications. " +
                "Qualified human QA verification is required."
        };

    } catch (error) {
        return {
            success: false,
            tool: "get-specification-history",
            status: "HISTORY_RETRIEVAL_FAILED",
            error: error.message
        };
    }
}
