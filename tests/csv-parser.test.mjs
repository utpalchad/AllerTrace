import test from "node:test";
import assert from "node:assert/strict";

import { parseCSV } from "../src/csv-parser.js";

test("Parses standard CSV", () => {
    assert.deepEqual(
        parseCSV("id,name\nSUP-001,Supplier"),
        [{ id: "SUP-001", name: "Supplier" }]
    );
});

test("Supports Windows line endings", () => {
    assert.equal(
        parseCSV("id,name\r\nSUP-001,Supplier").length,
        1
    );
});

test("Supports UTF-8 BOM", () => {
    assert.equal(
        parseCSV("\uFEFFid,name\nSUP-001,Supplier")[0].id,
        "SUP-001"
    );
});

test("Supports quoted comma", () => {
    assert.equal(
        parseCSV('id,allergens\nING-001,"milk, sesame"')[0].allergens,
        "milk, sesame"
    );
});

test("Supports escaped quotes", () => {
    assert.equal(
        parseCSV('id,name\nSUP-001,"A ""quoted"" name"')[0].name,
        'A "quoted" name'
    );
});

test("Supports quoted multiline fields", () => {
    assert.equal(
        parseCSV('id,name\nSUP-001,"First\nSecond"')[0].name,
        "First\nSecond"
    );
});

test("Rejects unclosed quote", () => {
    assert.throws(() =>
        parseCSV('id,name\nSUP-001,"Supplier')
    );
});

test("Rejects unexpected quote", () => {
    assert.throws(() =>
        parseCSV('id,name\nSUP-001,Sup"plier')
    );
});

test("Rejects characters after closing quote", () => {
    assert.throws(() =>
        parseCSV('id,name\nSUP-001,"Supplier"x')
    );
});

test("Rejects duplicate headers", () => {
    assert.throws(() =>
        parseCSV("id,id\nA,B")
    );
});

test("Rejects missing columns", () => {
    assert.throws(() =>
        parseCSV("id,name\nSUP-001")
    );
});

test("Rejects extra columns", () => {
    assert.throws(() =>
        parseCSV("id,name\nSUP-001,Supplier,Extra")
    );
});

test("Rejects empty input", () => {
    assert.throws(() => parseCSV(""));
});

test("Rejects oversized input", () => {
    assert.throws(() => parseCSV("a".repeat(250001)));
});

test("Rejects excessive row count", () => {
    assert.throws(() =>
        parseCSV("id\n" + "A\n".repeat(1001))
    );
});

test("Rejects unsafe headers", () => {
    assert.throws(() =>
        parseCSV("constructor,name\nA,B")
    );
});

test("Ignores blank lines", () => {
    assert.equal(
        parseCSV("id,name\n\nSUP-001,Supplier\n\n").length,
        1
    );
});

test("Preserves empty field", () => {
    assert.equal(
        parseCSV("id,name\nSUP-001,")[0].name,
        ""
    );
});
