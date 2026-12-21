import { kvs } from "@forge/kvs";

import {
    canonicalizeManufacturingDataset,
    fingerprintManufacturingDataset
} from "./manufacturing-fingerprint.js";

const PREFIX = "allertrace:staged-dataset:v1:";
const SCHEMA_VERSION = 1;
const MAX_RECORD_BYTES = 100000;

function validFingerprint(value) {
    return typeof value === "string" &&
        /^[a-f0-9]{64}$/.test(value);
}

export function buildStagedDatasetRecord(
    dataset,
    accountId,
    projectKey
) {
    if (
        typeof accountId !== "string" ||
        !accountId.trim() ||
        accountId === "anonymous"
    ) {
        throw new Error("Authenticated actor required.");
    }

    if (
        typeof projectKey !== "string" ||
        !/^[A-Z][A-Z0-9_]{1,29}$/.test(projectKey)
    ) {
        throw new Error("Invalid project identity.");
    }

    const canonical =
        canonicalizeManufacturingDataset(dataset);

    const fingerprint =
        fingerprintManufacturingDataset(canonical);

    const record = {
        schemaVersion: SCHEMA_VERSION,
        datasetId: fingerprint,
        fingerprint,
        projectKey,
        dataMode: "STAGED_MANUFACTURING_DATA",
        status: "STAGED",
        createdAt: new Date().toISOString(),
        createdBy: accountId,
        dataset: canonical,
        foodSafetyApproval: false,
        productReleaseAuthorized: false
    };

    if (
        Buffer.byteLength(
            JSON.stringify(record),
            "utf8"
        ) > MAX_RECORD_BYTES
    ) {
        throw new Error(
            "Dataset exceeds staged storage size limit."
        );
    }

    return record;
}

export async function getStagedDataset(
    datasetId,
    projectKey
) {
    if (!validFingerprint(datasetId)) {
        throw new Error("Invalid dataset identifier.");
    }

    const record = await kvs.get(PREFIX + datasetId);

    if (!record) return null;

    if (
        record.schemaVersion !== SCHEMA_VERSION ||
        record.datasetId !== datasetId ||
        record.fingerprint !== datasetId ||
        record.projectKey !== projectKey ||
        record.status !== "STAGED" ||
        record.dataMode !== "STAGED_MANUFACTURING_DATA" ||
        record.foodSafetyApproval !== false ||
        record.productReleaseAuthorized !== false
    ) {
        throw new Error("Staged dataset identity mismatch.");
    }

    const actualFingerprint =
        fingerprintManufacturingDataset(record.dataset);

    if (actualFingerprint !== datasetId) {
        throw new Error("Staged dataset integrity mismatch.");
    }

    return record;
}

export async function saveStagedDataset(
    dataset,
    accountId,
    projectKey,
    expectedFingerprint
) {
    const record = buildStagedDatasetRecord(
        dataset,
        accountId,
        projectKey
    );

    if (
        !validFingerprint(expectedFingerprint) ||
        record.fingerprint !== expectedFingerprint
    ) {
        throw new Error("Confirmed dataset fingerprint mismatch.");
    }

    const existing = await getStagedDataset(
        record.datasetId,
        projectKey
    );

    if (existing) {
        return {
            success: true,
            status: "STAGED_DATASET_ALREADY_EXISTS",
            datasetId: existing.datasetId,
            recordsWritten: false,
            activeDatasetModified: false,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };
    }

    try {
        await kvs.set(
            PREFIX + record.datasetId,
            record,
            {
                keyPolicy: "FAIL_IF_EXISTS"
            }
        );
    } catch (error) {
        const preserved = await getStagedDataset(
            record.datasetId,
            projectKey
        );

        if (!preserved) throw error;

        return {
            success: true,
            status: "STAGED_DATASET_ALREADY_EXISTS",
            datasetId: preserved.datasetId,
            recordsWritten: false,
            activeDatasetModified: false,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };
    }

    return {
        success: true,
        status: "STAGED_DATASET_SAVED",
        datasetId: record.datasetId,
        recordsWritten: true,
        activeDatasetModified: false,
        jiraIssuesCreated: 0,
        foodSafetyApproval: false,
        productReleaseAuthorized: false
    };
}
