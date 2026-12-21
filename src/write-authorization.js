import { getUserCapabilities } from "./authorization.js";

const WRITE_CAPABILITIES = Object.freeze({
    "create-qa-issues": "canCreateQA",
    "recover-qa-operation": "canRecoverQA",
    "register-specification-change": "canRegisterSpecification",
    "initialize-dataset": "canInitializeDataset",
    "stage-manufacturing-dataset": "canInitializeDataset"
});

export async function authorizeDashboardWrite(
    operation,
    context
) {
    const denied = {
        allowed: false,
        operation,
        foodSafetyApproval: false,
        productReleaseAuthorized: false
    };

    if (
        !Object.prototype.hasOwnProperty.call(
            WRITE_CAPABILITIES,
            operation
        )
    ) {
        return {
            ...denied,
            status: "UNKNOWN_WRITE_OPERATION"
        };
    }

    const requiredCapability =
        WRITE_CAPABILITIES[operation];

    try {
        const access = await getUserCapabilities(context);

        if (
            access.success !== true ||
            access.authenticated !== true ||
            access[requiredCapability] !== true
        ) {
            return {
                ...denied,
                status: "WRITE_ACCESS_DENIED",
                authorizationStatus: access.status,
                requiredCapability
            };
        }

        return {
            allowed: true,
            status: "WRITE_PERMISSION_VERIFIED",
            operation,
            requiredCapability,
            accountId: context.accountId,
            projectKey: access.projectKey,
            foodSafetyApproval: false,
            productReleaseAuthorized: false
        };

    } catch (error) {
        console.error("Write authorization failed", error);

        return {
            ...denied,
            status: "WRITE_AUTHORIZATION_FAILED"
        };
    }
}
