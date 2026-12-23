import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { duplicateJsonKeys } from "../../../scripts/lib/json-duplicate-keys.mjs";
import { checkWebsite } from "../../../scripts/i18n-check.mjs";

/**
 * UAE-G1266: the i18n check catches a key held twice in one object. The cases are the same in the
 * admin's spec (`scripts/lib/json-duplicate-keys.mjs` is the same file in both).
 */
describe("duplicateJsonKeys", () => {
  it("finds nothing in a file without repeats", () => {
    expect(duplicateJsonKeys('{\n  "a": "1",\n  "b": { "a": "2" }\n}')).toEqual([]);
  });

  it("finds a repeated top-level key with every line it is on", () => {
    expect(duplicateJsonKeys('{\n  "a": "1",\n  "b": "2",\n  "a": "1"\n}')).toEqual([
      { path: "", key: "a", lines: [2, 4] },
    ]);
  });

  it("names the object a nested repeat is in", () => {
    expect(duplicateJsonKeys('{\n  "x": {\n    "k": 1,\n    "k": 2\n  }\n}')).toEqual([
      { path: "x", key: "k", lines: [3, 4] },
    ]);
  });

  it("counts three copies once, with three lines", () => {
    expect(duplicateJsonKeys('{"a":1,\n"a":2,\n"a":3}')).toEqual([{ path: "", key: "a", lines: [1, 2, 3] }]);
  });

  it("reads objects inside arrays by position", () => {
    expect(duplicateJsonKeys('{"list": [{"a": 1}, {"a": 1, "a": 2}]}')).toEqual([
      { path: "list.1", key: "a", lines: [1, 1] },
    ]);
  });

  it("is not fooled by braces, colons, quotes or escapes inside texts", () => {
    const text = '{\n  "a": "{x}: \\"a\\": {",\n  "b": "line\\nbreak \\u0041",\n  "c": "a"\n}';
    expect(duplicateJsonKeys(text)).toEqual([]);
  });

  it("tells an escaped key from a plain one only by what it reads as", () => {
    expect(duplicateJsonKeys('{"\\u0061": 1, "a": 2}')).toEqual([{ path: "", key: "a", lines: [1, 1] }]);
  });

  it("ignores a byte order mark", () => {
    expect(duplicateJsonKeys('\uFEFF{"a":1,"a":2}')).toEqual([{ path: "", key: "a", lines: [1, 1] }]);
  });
});

describe("i18n:check, duplicate keys", () => {
  let root: string;
  const write = (file: string, text: string) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "i18n-dup-"));
    write("src/messages/en.json", '{"a": "A"}');
    write("src/messages/ar.json", '{"a": "أ"}');
    write("src/brands/demo/i18n/messages/en/area.json", '{"k": "K"}');
    write("src/brands/demo/i18n/messages/ar/area.json", '{"k": "ك"}');
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("passes when no file repeats a key", () => {
    expect(checkWebsite(root).duplicates).toEqual([]);
  });

  it("fails on a repeat in a brand file, naming the file, the key and its lines", () => {
    write("src/brands/demo/i18n/messages/ar/area.json", '{\n  "k": "ك",\n  "k": "ك"\n}');
    expect(checkWebsite(root).duplicates).toEqual([
      'src/brands/demo/i18n/messages/ar/area.json: key "k" appears 2 times (lines 2, 3); JSON keeps only the last',
    ]);
  });

  it("fails on a repeat in English too", () => {
    write("src/messages/en.json", '{"a": "A", "a": "B"}');
    expect(checkWebsite(root).duplicates).toHaveLength(1);
  });

  it("the repository's message files hold no key twice", () => {
    expect(checkWebsite(path.resolve(__dirname, "../../.."))).toMatchObject({ duplicates: [] });
  });
});
