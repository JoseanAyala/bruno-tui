import { describe, it, expect } from "vitest";
import { parseArgs } from "../../../src/cli/argv.js";

describe("cli/argv", () => {
  it("parses no args", () => {
    expect(parseArgs(["node", "cli.js"])).toEqual({ path: null, env: null });
  });
  it("parses a positional path", () => {
    expect(parseArgs(["node", "cli.js", "/a/b"])).toEqual({ path: "/a/b", env: null });
  });
  it("parses --env value", () => {
    expect(parseArgs(["node", "cli.js", "--env", "prod"])).toEqual({ path: null, env: "prod" });
  });
  it("parses both", () => {
    expect(parseArgs(["node", "cli.js", "/a", "--env", "dev"])).toEqual({ path: "/a", env: "dev" });
  });
});
