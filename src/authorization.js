import api, { route } from "@forge/api";

import { getQAProjectKey } from "./project-config.js";

export async function getUserCapabilities(context) {
    const denied = {
        success: false,
        authenticated: false,
        canRead: false,
        canCreateQA: false,
        canRecoverQA: false,
        canRegisterSpecification: false,
        canInitializeDataset: false,
        foodSafetyApproval: false,
        productReleaseAuthorized: false
    };

    if (
        typeof context?.accountId !== "string" ||
        !context.accountId.trim() ||
        context.accountType === "anonymous"
    ) {
        return {
            ...denied,
            status: "AUTHENTICATION_REQUIRED"
        };
    }

    try {
        const QA_PROJECT_KEY = await getQAProjectKey();
        const response = await api.asUser().requestJira(
            route`/rest/api/3/mypermissions?projectKey=${QA_PROJECT_KEY}&permissions=BROWSE_PROJECTS,CREATE_ISSUES,ADMINISTER_PROJECTS`,
            {
                headers: {
                    Accept: "application/json"
                }
            }
        );

        if (!response.ok) {
            return {
                ...denied,
                status: "PERMISSION_CHECK_FAILED",
                httpStatus: response.status
            };
        }

        const data = await response.json();
        const permissions = data.permissions || {};

        const canRead =
            permissions.BROWSE_PROJECTS?.havePermission === true;

        const canCreateQA =
            canRead &&
            permissions.CREATE_ISSUES?.havePermission === true;

        const canAdminister =
            canRead &&
            permissions.ADMINISTER_PROJECTS?.havePermission === true;

        return {
            success: true,
            authenticated: true,
            status: "PERMISSIONS_VERIFIED",
            projectKey: QA_PROJECT_KEY,
            canRead,
            canCreateQA,
            canRecoverQA: canCreateQA && canAdminister,
            canRegisterSpecification: canAdminister,
            canInitializeDataset: canAdminister,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch (error) {
        console.error("Permission verification failed", error);

        return {
            ...denied,
            status: "PERMISSION_CHECK_FAILED"
        };
    }
}
