const RESTRICTED_OPERATIONS = new Set([
    "create-qa-issues",
    "initialize-dataset",
    "register-specification-change"
]);

export function checkOperationAccess(operation) {
    if (RESTRICTED_OPERATIONS.has(operation)) {
        return {
            allowed: false,
            status: "WRITE_ACCESS_RESTRICTED",
            reason:
                "Business-data write operations are temporarily disabled pending trusted user authorization."
        };
    }

    return {
        allowed: true
    };
}
