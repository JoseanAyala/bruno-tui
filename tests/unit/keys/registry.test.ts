import { describe, it, expect } from "vitest";
import { createKeymap } from "../../../src/keys/registry.js";

describe("keys/registry", () => {
  it("matches a single character", () => {
    const km = createKeymap();
    let fired = false;
    km.bind("global", { key: "q" }, () => {
      fired = true;
    });
    km.dispatch({ scope: "global", key: "q" });
    expect(fired).toBe(true);
  });

  it("respects scope", () => {
    const km = createKeymap();
    let g = 0,
      s = 0;
    km.bind("global", { key: "x" }, () => g++);
    km.bind("collections", { key: "x" }, () => s++);
    km.dispatch({ scope: "collections", key: "x" });
    expect(s).toBe(1);
    expect(g).toBe(0); // scope wins
  });

  it("falls back to global if no scope match", () => {
    const km = createKeymap();
    let g = 0;
    km.bind("global", { key: "x" }, () => g++);
    km.dispatch({ scope: "collections", key: "x" });
    expect(g).toBe(1);
  });
});
