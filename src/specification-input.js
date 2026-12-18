import { validateQAInput } from "./qa-input.js";

export function validateSpecificationInput(payload) {
    const invalid = message => ({
        success: false,
        status: "INVALID_SPECIFICATION_INPUT",
        message
    });

    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        return invalid("A specification object is required.");
    }

    const allowed = new Set([
        "supplierId",
        "ingredientId",
        "newAllergens",
        "proposedVersion",
        "sourceReference"
    ]);

    if (
        Object.keys(payload).some(
            key => !allowed.has(key)
        )
    ) {
        return invalid("Unexpected specification fields.");
    }

    const qaInput = validateQAInput({
        supplierId: payload.supplierId,
        ingredientId: payload.ingredientId,
        newAllergens: payload.newAllergens
    });

    if (!qaInput.success) {
        return invalid(
            qaInput.message || "Invalid allergen declaration."
        );
    }

    if (typeof payload.proposedVersion !== "string") {
        return invalid("Proposed version is required.");
    }

    const proposedVersion =
        payload.proposedVersion.trim();

    if (
        !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
            .test(proposedVersion)
    ) {
        return invalid("Invalid proposed version format.");
    }

    if (typeof payload.sourceReference !== "string") {
        return invalid("Source reference is required.");
    }

    const sourceReference =
        payload.sourceReference.trim();

    if (
        sourceReference.length === 0 ||
        sourceReference.length > 500 ||
        /[\x00-\x1F\x7F<>]/.test(sourceReference)
    ) {
        return invalid("Invalid source reference.");
    }

    return {
        success: true,
        status: "SPECIFICATION_INPUT_VALID",
        payload: {
            ...qaInput.payload,
            proposedVersion,
            sourceReference
        }
    };
}
