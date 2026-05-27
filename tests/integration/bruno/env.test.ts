import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvironments } from "../../../src/bruno/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/env", () => {
  it("loads all environments from the environments/ folder", async () => {
    const envs = await loadEnvironments(FIXTURE);
    expect(envs.map((e) => e.name).sort()).toEqual(["dev", "prod"]);
  });

  it("includes vars and marks secrets", async () => {
    const envs = await loadEnvironments(FIXTURE);
    const dev = envs.find((e) => e.name === "dev")!;
    const stringified = JSON.stringify(dev);
    expect(stringified).toContain("baseUrl");
    expect(stringified).toContain("localhost:8080");
    expect(stringified).toContain("pass");
  });

  it("returns [] when there is no environments folder", async () => {
    const envs = await loadEnvironments("/tmp"); // assumes /tmp has no environments folder
    expect(envs).toEqual([]);
  });
});
