
// ALLERTRACE - Persistent Storage Layer
// Atlassian Forge Key-Value Store

import { kvs } from "@forge/kvs";

const STORAGE_KEYS = Object.freeze({
    DATASET: "allertrace:dataset:v1"
});

const SCHEMA_VERSION = 1;


// Validate the basic manufacturing dataset structure.
function validateDataset(dataset) {
    if (!dataset || typeof dataset !== "object") {
        throw new Error("Invalid manufacturing dataset.");
    }

    const requiredCollections = [
        "suppliers",
        "ingredients",
        "recipes",
        "products"
    ];

    for (const collection of requiredCollections) {
        if (!Array.isArray(dataset[collection])) {
            throw new Error(
                `Invalid or missing collection: ${collection}`
            );
        }

        const ids = new Set();

        for (const record of dataset[collection]) {
            if (
                !record ||
                typeof record.id !== "string" ||
                !record.id.trim()
            ) {
                throw new Error(
                    `Invalid record ID in ${collection}.`
                );
            }

            if (ids.has(record.id)) {
                throw new Error(
                    `Duplicate ID in ${collection}: ${record.id}`
                );
            }

            ids.add(record.id);
        }
    }

    return true;
}


// Read the persistent dataset.
export async function getStoredDataset() {
    const record = await kvs.get(STORAGE_KEYS.DATASET);

    if (record === undefined || record === null) {
        return null;
    }

    if (record.schemaVersion !== SCHEMA_VERSION) {
        throw new Error(
            "Unsupported AllerTrace storage schema version."
        );
    }

    validateDataset(record.dataset);

    return record;
}


// Initialize storage with demo data.
// Existing datasets are not intentionally overwritten.
export async function initializeDataset(seedData) {
    const existing = await getStoredDataset();

    if (existing) {
        return {
            initialized: false,
            alreadyExists: true,
            record: existing
        };
    }

    validateDataset(seedData);

    const timestamp = new Date().toISOString();

    const record = {
        schemaVersion: SCHEMA_VERSION,
        datasetVersion: 1,
        dataMode: "PERSISTENT_DEMO_DATA",
        createdAt: timestamp,
        updatedAt: timestamp,
        dataset: JSON.parse(JSON.stringify(seedData))
    };

    try {
        await kvs.set(
            STORAGE_KEYS.DATASET,
            record,
            {
                keyPolicy: "FAIL_IF_EXISTS"
            }
        );
    } catch (error) {
        const preserved = await getStoredDataset();

        if (preserved) {
            return {
                initialized: false,
                alreadyExists: true,
                record: preserved
            };
        }

        throw error;
    }

    return {
        initialized: true,
        alreadyExists: false,
        record
    };
}


// Return manufacturing dataset statistics.
export async function getDatasetStatistics() {
    const record = await getStoredDataset();

    if (!record) {
        return {
            initialized: false,
            storageStatus: "NOT_INITIALIZED"
        };
    }

    const dataset = record.dataset;

    return {
        initialized: true,
        storageStatus: "AVAILABLE",
        storageProvider: "ATLASSIAN_FORGE_KVS",
        schemaVersion: record.schemaVersion,
        datasetVersion: record.datasetVersion,
        dataMode: record.dataMode,

        createdAt: record.createdAt,
        updatedAt: record.updatedAt,

        recordCounts: {
            suppliers: dataset.suppliers.length,
            ingredients: dataset.ingredients.length,
            recipes: dataset.recipes.length,
            products: dataset.products.length,

            total:
                dataset.suppliers.length +
                dataset.ingredients.length +
                dataset.recipes.length +
                dataset.products.length
        }
    };
}
