const ALLOWED_FIELDS = new Set([
    "supplierId",
    "ingredientId",
    "newAllergens"
]);

function invalid(message) {
    return {
        success: false,
        status: "INVALID_QA_INPUT",
        message
    };
}

export function validateQAInput(payload) {
    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        return invalid("A valid request object is required.");
    }

    const unexpectedFields = Object.keys(payload)
        .filter(key => !ALLOWED_FIELDS.has(key));

    if (unexpectedFields.length > 0) {
        return invalid("Unexpected request fields.");
    }

    const {
        supplierId,
        ingredientId,
        newAllergens
    } = payload;

    if (
        typeof supplierId !== "string" ||
        !/^SUP-[0-9]{1,12}$/.test(
            supplierId.trim().toUpperCase()
        )
    ) {
        return invalid("Invalid supplier ID.");
    }

    if (
        typeof ingredientId !== "string" ||
        !/^ING-[0-9]{1,12}$/.test(
            ingredientId.trim().toUpperCase()
        )
    ) {
        return invalid("Invalid ingredient ID.");
    }

    if (
        typeof newAllergens !== "string" ||
        !newAllergens.trim() ||
        newAllergens.length > 500
    ) {
        return invalid("Invalid allergen declaration.");
    }

    const declaration =
        newAllergens.trim().toLowerCase();

    if (
        declaration === "none" ||
        declaration === "no allergens"
    ) {
        return {
            success: true,
            status: "QA_INPUT_VALID",
            payload: {
                supplierId: supplierId.trim().toUpperCase(),
                ingredientId: ingredientId.trim().toUpperCase(),
                newAllergens: "none"
            }
        };
    }

    const allergens = declaration
        .split(",")
        .map(item => item.trim());

    if (
        allergens.length > 30 ||
        allergens.some(item =>
            !item ||
            item === "none" ||
            item === "no allergens" ||
            !/^[a-z][a-z0-9 -]{0,59}$/.test(item)
        )
    ) {
        return invalid("Invalid allergen list.");
    }

    const normalizedAllergens = [
        ...new Set(allergens)
    ].sort();

    return {
        success: true,
        status: "QA_INPUT_VALID",
        payload: {
            supplierId: supplierId.trim().toUpperCase(),
            ingredientId: ingredientId.trim().toUpperCase(),
            newAllergens: normalizedAllergens.join(", ")
        }
    };
}
