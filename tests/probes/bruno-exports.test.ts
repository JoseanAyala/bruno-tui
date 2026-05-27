import { describe, it, expect } from "vitest";
import * as lang from "@usebruno/lang";
import * as cli from "@usebruno/cli";

describe("upstream bruno exports", () => {
  it("lang exports at least one parser-shaped function", () => {
    const names = Object.keys(lang);
    expect(names.length).toBeGreaterThan(0);
    // Surface what's available — humans inspect the snapshot.
    expect(names.sort()).toMatchSnapshot("lang exports");
  });

  it("cli exports a runner-shaped surface", () => {
    const names = Object.keys(cli);
    expect(names.length).toBeGreaterThan(0);
    expect(names.sort()).toMatchSnapshot("cli exports");
  });
});
