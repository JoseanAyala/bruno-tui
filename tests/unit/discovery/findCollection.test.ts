import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findCollection } from "../../../src/discovery/findCollection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("discovery/findCollection", () => {
  it("finds bruno.json in the given directory", async () => {
    const result = await findCollection(FIXTURE);
    expect(result).toBe(FIXTURE);
  });
  it("finds bruno.json walking upward from a subfolder", async () => {
    const result = await findCollection(path.join(FIXTURE, "auth"));
    expect(result).toBe(FIXTURE);
  });
  it("returns null when no bruno.json is found upward", async () => {
    const result = await findCollection("/");
    expect(result).toBeNull();
  });
});
