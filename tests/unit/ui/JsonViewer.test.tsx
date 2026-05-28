import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { JsonViewer } from "../../../src/ui/JsonViewer.js";

describe("ui/JsonViewer", () => {
  it("pretty-prints an object", () => {
    const { lastFrame } = render(<JsonViewer value={{ a: 1, b: [2, 3] }} />);
    const out = lastFrame()!;
    expect(out).toContain('"a": 1');
    expect(out).toContain('"b"');
  });

  it("falls back to String() on unstringifiable values", () => {
    const circ: Record<string, unknown> = {};
    circ.self = circ;
    const { lastFrame } = render(<JsonViewer value={circ} />);
    expect(lastFrame()).toBeTruthy();
  });
});
