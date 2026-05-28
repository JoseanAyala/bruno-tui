import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { SearchOverlay } from "../../../src/ui/SearchOverlay.js";

describe("SearchOverlay", () => {
  it("renders the / prompt and a cursor", () => {
    const { lastFrame } = render(
      <SearchOverlay onChange={() => {}} onSubmit={() => {}} onCancel={() => {}} />,
    );
    const out = lastFrame()!;
    expect(out).toContain("/");
    expect(out).toContain("█");
  });
});
