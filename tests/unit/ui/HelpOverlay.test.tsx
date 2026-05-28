import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { HelpOverlay } from "../../../src/ui/HelpOverlay.js";

describe("HelpOverlay", () => {
  it("lists key bindings", () => {
    const { lastFrame } = render(<HelpOverlay onDismiss={() => {}} />);
    const out = lastFrame()!;
    expect(out).toContain("Help");
    expect(out).toContain("switch screens");
    expect(out).toContain("quit");
  });
});
