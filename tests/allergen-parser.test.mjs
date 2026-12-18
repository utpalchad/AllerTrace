import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(
    new URL("../src/allertrace-mcp.js", import.meta.url),
    "utf8"
);

const match = source.match(
    /function parseAllergens\(value\)\s*\{[\s\S]*?\n\}/
);

assert.ok(match, "Allergen parser must exist");

const parseAllergens = vm.runInNewContext(
    `(${match[0]})`
);

const validCases = [
    ["milk", ["milk"]],
    ["milk, sesame, peanuts", ["milk", "sesame", "peanuts"]],
    ["Milk, SESAME", ["milk", "sesame"]],
    ["milk, milk", ["milk"]],
    ["none", []],
    ["no allergens", []],
    ["tree nuts", ["tree nuts"]],
    ["  milk , sesame  ", ["milk", "sesame"]]
];

for (const [input, expected] of validCases) {
    test(`Accepts: ${input}`, () => {
        assert.deepEqual(
            Array.from(parseAllergens(input)),
            expected
        );
    });
}

const invalidCases = [
    "milk, sesame and peanuts",
    "milk or peanuts",
    "milk, none",
    "none, sesame",
    "milk,,sesame",
    "milk;",
    "milk; sesame",
    "",
    "   ",
    "<script>",
    null,
    undefined,
    ["milk", "sesame"],
    "a".repeat(501),
    Array(31).fill("milk").join(",")
];

for (const input of invalidCases) {
    test(`Rejects: ${JSON.stringify(input)}`, () => {
        assert.throws(() => parseAllergens(input));
    });
}
