export function parseCSV(text) {
    if (
        typeof text !== "string" ||
        !text.trim() ||
        text.length > 250000
    ) {
        throw new Error("Invalid CSV or file size exceeds limit.");
    }

    text = text.replace(/^\uFEFF/, "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n");

    const rows = [];

    let row = [];
    let field = "";
    let state = "START";

    function pushField() {
        row.push(field.trim());
        field = "";
        state = "START";
    }

    function pushRow() {
        pushField();

        if (row.some(value => value !== "")) {
            rows.push(row);
        }

        row = [];

        if (rows.length > 1001) {
            throw new Error("Maximum 1000 data rows supported.");
        }
    }

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (state === "QUOTED") {
            if (char === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else {
                    state = "CLOSED";
                }
            } else {
                field += char;
            }

            continue;
        }

        if (char === ",") {
            pushField();
            continue;
        }

        if (char === "\n") {
            pushRow();
            continue;
        }

        if (state === "CLOSED") {
            throw new Error(
                "Unexpected character after quoted field."
            );
        }

        if (char === '"') {
            if (state !== "START") {
                throw new Error("Unexpected quote in CSV field.");
            }

            state = "QUOTED";
            continue;
        }

        field += char;
        state = "UNQUOTED";
    }

    if (state === "QUOTED") {
        throw new Error("Unclosed quoted CSV field.");
    }

    if (field.length || row.length || state !== "START") {
        pushRow();
    }

    if (!rows.length) {
        throw new Error("CSV contains no records.");
    }

    const headers = rows.shift();

    if (
        headers.some(header =>
            !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(header) ||
            ["constructor", "prototype", "__proto__"].includes(header)
        ) ||
        new Set(headers).size !== headers.length
    ) {
        throw new Error("Invalid or duplicate CSV headers.");
    }

    return rows.map((values, index) => {
        if (values.length !== headers.length) {
            throw new Error(
                `CSV row ${index + 2} has incorrect column count.`
            );
        }

        return Object.fromEntries(
            headers.map((header, i) => [
                header,
                values[i]
            ])
        );
    });
}
