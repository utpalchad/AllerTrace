import api, { route } from "@forge/api";
import { kvs } from "@forge/kvs";
import { getStoredDataset } from "./storage.js";

const CONFIG_KEY = "allertrace:project-config:v1";

export const DEFAULT_QA_PROJECT_KEY = "ATQA";

export function isValidProjectKey(value) {
    return (
        typeof value === "string" &&
        /^[A-Z][A-Z0-9_]{1,29}$/.test(value)
    );
}

export async function getProjectConfiguration() {
    const record = await kvs.get(CONFIG_KEY);

    if (record === undefined || record === null) {
        const dataset = await getStoredDataset();

        if (dataset) {
            return {
                projectKey: DEFAULT_QA_PROJECT_KEY,
                configured: true,
                source: "LEGACY_INSTALLATION"
            };
        }

        return {
            projectKey: null,
            configured: false,
            source: "FIRST_INSTALLATION"
        };
    }

    if (
        record.schemaVersion !== 1 ||
        !isValidProjectKey(record.projectKey)
    ) {
        throw new Error("Invalid project configuration.");
    }

    return {
        projectKey: record.projectKey,
        configured: true,
        source: "PERSISTENT_CONFIGURATION"
    };
}

export async function getQAProjectKey() {
    const configuration = await getProjectConfiguration();

    if (!configuration.configured) {
        throw new Error("Jira project configuration required.");
    }

    return configuration.projectKey;
}

function isAuthenticated(context) {
    return (
        typeof context?.accountId === "string" &&
        context.accountId.trim().length > 0 &&
        context.accountType !== "anonymous"
    );
}

async function isJiraAdministrator(context) {
    if (!isAuthenticated(context)) {
        return false;
    }

    const response = await api.asUser().requestJira(
        route`/rest/api/3/mypermissions?permissions=ADMINISTER`
    );

    if (!response.ok) {
        return false;
    }

    const data = await response.json();

    return data.permissions?.ADMINISTER?.havePermission === true;
}

export async function getProjectSetupStatus(context) {
    if (!isAuthenticated(context)) {
        return {
            success: false,
            status: "AUTHENTICATION_REQUIRED"
        };
    }

    try {
        const configuration = await getProjectConfiguration();

        return {
            success: true,
            configured: configuration.configured,
            canConfigure: configuration.configured
                ? false
                : await isJiraAdministrator(context)
        };
    } catch {
        return {
            success: false,
            status: "PROJECT_CONFIGURATION_READ_FAILED"
        };
    }
}

export async function configureQAProject(payload, context) {
    try {
        if (
            !isAuthenticated(context) ||
            !(await isJiraAdministrator(context))
        ) {
            return {
                success: false,
                status: "PROJECT_CONFIGURATION_ACCESS_DENIED"
            };
        }

        if (
            !payload ||
            typeof payload !== "object" ||
            Array.isArray(payload) ||
            Object.keys(payload).length !== 1 ||
            !isValidProjectKey(payload.projectKey)
        ) {
            return {
                success: false,
                status: "INVALID_PROJECT_KEY"
            };
        }

        const existing = await getProjectConfiguration();

        if (existing.configured) {
            return {
                success: false,
                status: "PROJECT_CONFIGURATION_LOCKED"
            };
        }

        const projectKey = payload.projectKey;

        const projectResponse = await api.asUser().requestJira(
            route`/rest/api/3/project/${projectKey}`
        );

        if (!projectResponse.ok) {
            return {
                success: false,
                status: "PROJECT_NOT_ACCESSIBLE"
            };
        }

        const project = await projectResponse.json();

        if (project.key !== projectKey) {
            return {
                success: false,
                status: "PROJECT_IDENTITY_MISMATCH"
            };
        }

        const permissionsResponse =
            await api.asUser().requestJira(
                route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=BROWSE_PROJECTS,CREATE_ISSUES,ADMINISTER_PROJECTS`
            );

        if (!permissionsResponse.ok) {
            return {
                success: false,
                status: "PROJECT_PERMISSION_CHECK_FAILED"
            };
        }

        const permissionData = await permissionsResponse.json();

        const required = [
            "BROWSE_PROJECTS",
            "CREATE_ISSUES",
            "ADMINISTER_PROJECTS"
        ];

        const allowed = required.every(
            permission =>
                permissionData.permissions?.[permission]
                    ?.havePermission === true
        );

        if (!allowed) {
            return {
                success: false,
                status: "INSUFFICIENT_PROJECT_PERMISSIONS"
            };
        }

        if (
            (await getProjectConfiguration()).configured ||
            !(await isJiraAdministrator(context))
        ) {
            return {
                success: false,
                status: "PROJECT_CONFIGURATION_REJECTED"
            };
        }

        try {
            await kvs.set(
                CONFIG_KEY,
                {
                    schemaVersion: 1,
                    projectKey,
                    configuredAt: new Date().toISOString()
                },
                {
                    keyPolicy: "FAIL_IF_EXISTS"
                }
            );
        } catch {
            return {
                success: false,
                status: "PROJECT_CONFIGURATION_CLAIM_REJECTED"
            };
        }

        return {
            success: true,
            status: "PROJECT_CONFIGURED",
            projectKey,
            configurationLocked: true,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch {
        return {
            success: false,
            status: "PROJECT_CONFIGURATION_FAILED"
        };
    }
}
