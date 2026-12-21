import {
    inspectStagedDataset,
    analyzeStagedDataset
} from "./staged-impact.js";

import {
    prepareManufacturingImport,
    executeManufacturingImport
} from "./secure-manufacturing-import.js";

import {
    validateManufacturingDataset
} from "./manufacturing-validation.js";

import {
    convertManufacturingCSV
} from "./manufacturing-import.js";


import {
    getProjectSetupStatus,
    configureQAProject
} from "./project-config.js";
import {
    prepareDatasetInitialization,
    executeDatasetInitialization
} from "./secure-initialization.js";
import {
    prepareSpecificationRegistration,
    executeSpecificationRegistration
} from "./secure-specification.js";

import { prepareQACreation, executeQACreation } from "./secure-qa.js";
import { requireCapability } from "./authorization-guard.js";
import { getUserCapabilities } from "./authorization.js";

import Resolver from "@forge/resolver";

import {
    auditedAnalyzeSupplierChange,
    auditedCreateQAIssues,
    auditedSimulateAllergenChange,
    auditedValidateQAWorkflow,
    auditedInitializeDataset,
    auditedRegisterSpecificationChange
} from "./audited-handlers.js";

import {
    inspectManufacturingDataset
} from "./allertrace-mcp.js";

import {
    getSpecificationHistory
} from "./specifications.js";

import {
    getAuditHistory
} from "./audit.js";

import {
    getStoredDataset
} from "./storage.js";


const resolver = new Resolver();

function defineProtectedRead(name, handler) {
    resolver.define(
        name,
        requireCapability("canRead", handler)
    );
}


// ==========================================
// DASHBOARD HEALTH CHECK
// ==========================================

resolver.define("healthCheck", async () => {
    return {
        success: true,
        application: "AllerTrace",
        version: "1.0.0",
        backendStatus: "CONNECTED",
        storageProvider: "ATLASSIAN_FORGE_KVS",
        dataMode: "PERSISTENT_DEMO_DATA",
        timestamp: new Date().toISOString(),
        foodSafetyApproval: false
    };
});


// ==========================================
// MANUFACTURING DATASET
// ==========================================

defineProtectedRead("getManufacturingDataset", async () => {
    try {
        const record = await getStoredDataset();

        if (!record) {
            return {
                success: false,
                status: "DATASET_NOT_INITIALIZED"
            };
        }

        return {
            success: true,
            datasetVersion: record.datasetVersion,
            dataMode: record.dataMode,
            dataset: record.dataset,
            updatedAt: record.updatedAt,
            foodSafetyApproval: false
        };

    } catch (error) {
        return {
            success: false,
            status: "DATASET_READ_FAILED",
            error: error.message
        };
    }
});


// ==========================================
// DATASET STATISTICS
// ==========================================

defineProtectedRead("getDatasetStatistics", async () => {
    return await inspectManufacturingDataset();
});


// ==========================================
// SUPPLIER IMPACT ANALYSIS
// ==========================================

defineProtectedRead("analyzeSupplierChange", async ({ payload }) => {
    return await auditedAnalyzeSupplierChange(payload);
});


// ==========================================
// WHAT-IF SIMULATION
// ==========================================

defineProtectedRead("simulateAllergenChange", async ({ payload }) => {
    return await auditedSimulateAllergenChange(payload);
});


// ==========================================
// LIVE QA WORKFLOW VALIDATION
// ==========================================

defineProtectedRead("validateQAWorkflow", async ({ payload }) => {
    return await auditedValidateQAWorkflow(payload);
});


// ==========================================
// SPECIFICATION HISTORY
// ==========================================

defineProtectedRead("getSpecificationHistory", async ({ payload }) => {
    return await getSpecificationHistory(payload);
});


// ==========================================
// AUDIT HISTORY
// ==========================================

defineProtectedRead("getAuditHistory", async ({ payload }) => {
    return await getAuditHistory(payload);
});


// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

defineProtectedRead("getDashboardOverview", async ({ payload }) => {
    try {
        const supplierId = payload?.supplierId || "SUP-104";
        const ingredientId = payload?.ingredientId || "ING-104";

        const [statistics, specifications, audit] =
            await Promise.all([
                inspectManufacturingDataset(),

                getSpecificationHistory({
                    supplierId,
                    ingredientId
                }),

                getAuditHistory({
                    supplierId,
                    ingredientId,
                    limit: 10
                })
            ]);

        return {
            success: true,
            generatedAt: new Date().toISOString(),

            statistics,
            specifications,
            audit,

            partialData: [
                statistics,
                specifications,
                audit
            ].some(result => result.success !== true),

            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch (error) {
        return {
            success: false,
            status: "OVERVIEW_LOAD_FAILED",
            error: error.message
        };
    }
});


resolver.define("getUserCapabilities", async ({ context }) => {
    return await getUserCapabilities(context);
});

resolver.define("prepareQACreation", async ({ payload, context }) => {
    return await prepareQACreation(payload, context);
});

resolver.define("executeQACreation", async ({ payload, context }) => {
    return await executeQACreation(payload, context);
});

resolver.define(
    "prepareSpecificationRegistration",
    async ({ payload, context }) => {
        return await prepareSpecificationRegistration(
            payload,
            context
        );
    }
);

resolver.define(
    "executeSpecificationRegistration",
    async ({ payload, context }) => {
        return await executeSpecificationRegistration(
            payload,
            context
        );
    }
);

resolver.define(
    "prepareDatasetInitialization",
    async ({ payload, context }) => {
        return await prepareDatasetInitialization(
            payload,
            context
        );
    }
);

resolver.define(
    "executeDatasetInitialization",
    async ({ payload, context }) => {
        return await executeDatasetInitialization(
            payload,
            context
        );
    }
);

resolver.define(
    "getProjectSetupStatus",
    async ({ context }) => {
        return await getProjectSetupStatus(context);
    }
);

resolver.define(
    "configureQAProject",
    async ({ payload, context }) => {
        return await configureQAProject(payload, context);
    }
);

defineProtectedRead(
    "validateManufacturingData",
    async () => {
        const record = await getStoredDataset();

        if (!record) {
            return {
                success: false,
                status: "DATASET_NOT_INITIALIZED"
            };
        }

        return {
            ...validateManufacturingDataset(record.dataset),
            datasetVersion: record.datasetVersion
        };
    }
);

resolver.define(
    "previewManufacturingImport",
    async ({ payload, context }) => {
        const access = await getUserCapabilities(context);

        if (
            access.success !== true ||
            access.authenticated !== true ||
            access.canInitializeDataset !== true
        ) {
            return {
                success: false,
                status: "WRITE_ACCESS_DENIED",
                recordsModified: false
            };
        }

        return convertManufacturingCSV(payload);
    }
);

resolver.define(
    "prepareManufacturingImport",
    async ({ payload, context }) =>
        prepareManufacturingImport(payload, context)
);

resolver.define(
    "executeManufacturingImport",
    async ({ payload, context }) =>
        executeManufacturingImport(payload, context)
);

resolver.define(
    "inspectStagedDataset",
    async ({ payload, context }) =>
        inspectStagedDataset(payload, context)
);

resolver.define(
    "analyzeStagedDataset",
    async ({ payload, context }) =>
        analyzeStagedDataset(payload, context)
);

export const handler = resolver.getDefinitions();

