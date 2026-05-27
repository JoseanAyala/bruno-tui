import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { Text } from "ink";

describe("ink smoke", () => {
  it("renders a Text", () => {
    const { lastFrame } = render(<Text>hello</Text>);
    expect(lastFrame()).toContain("hello");
  });
});
