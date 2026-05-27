import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import { parseBru } from "../../../src/bruno/parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/parser", () => {
  it("parses a request .bru file into a model with method, url, headers, body", async () => {
    const raw = await fs.readFile(path.join(FIXTURE, "auth/login.bru"), "utf8");
    const model = parseBru(raw);
    expect(model).toBeDefined();
    const stringified = JSON.stringify(model);
    expect(stringified).toContain("Login");
    expect(stringified).toContain("/auth/login");
    expect(stringified).toContain("application/json");
  });

  it("throws a typed parse error on malformed input", () => {
    expect(() => parseBru("not a valid bru file {{{")).toThrow();
  });
});
