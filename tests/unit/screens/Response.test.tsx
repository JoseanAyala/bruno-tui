import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { ResponseScreen } from "../../../src/screens/Response/ResponseScreen.js";

describe("ResponseScreen", () => {
  beforeEach(() => resetStore());

  it("prompts to select a request when none is selected", () => {
    const { lastFrame } = render(<ResponseScreen />);
    expect(lastFrame()).toContain("Select a request");
  });

  it("renders empty-response state when selection exists but no result", () => {
    useStore.getState().selectRequest("foo");
    const { lastFrame } = render(<ResponseScreen />);
    expect(lastFrame()).toContain("no response yet");
  });

  it("renders status + body when a result exists", () => {
    useStore.getState().selectRequest("foo");
    useStore.getState().setResponse("foo", {
      status: 200,
      headers: { "content-type": "application/json" },
      body: { ok: true },
    });
    const { lastFrame } = render(<ResponseScreen />);
    const out = lastFrame()!;
    expect(out).toContain("200");
    expect(out).toContain("ok");
  });
});
