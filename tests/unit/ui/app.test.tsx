import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { App } from "../../../src/app.js";

describe("App shell", () => {
  it("renders screen tabs and status bar", () => {
    const { lastFrame } = render(<App />);
    const out = lastFrame()!;
    expect(out).toContain("[1] Collections");
    expect(out).toContain("[5] Env");
    expect(out).toContain("env:");
  });
});
