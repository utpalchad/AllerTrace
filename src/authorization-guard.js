import { getUserCapabilities } from "./authorization.js";

const VALID_CAPABILITIES = new Set([
    "canRead",
    "canCreateQA",
    "canRegisterSpecification",
    "canInitializeDataset"
]);

export function requireCapability(capability, handler) {
    if (!VALID_CAPABILITIES.has(capability)) {
        throw new Error("Unknown authorization capability.");
    }

    return async function protectedResolver(request = {}) {
        try {
            const access = await getUserCapabilities(
                request.context
            );

            if (
                access.success !== true ||
                access.authenticated !== true ||
                access[capability] !== true
            ) {
                return {
                    success: false,
                    status: "ACCESS_DENIED",
                    authorizationStatus: access.status,
                    requiredCapability: capability,
                    message: "You do not have the required permissions.",
                    foodSafetyApproval: false,
                    productReleaseAuthorized: false
                };
            }

            return await handler(request);

        } catch (error) {
            console.error("Protected resolver failed", error);

            return {
                success: false,
                status: "REQUEST_FAILED",
                message: "The request could not be completed.",
                foodSafetyApproval: false,
                productReleaseAuthorized: false
            };
        }
    };
}
