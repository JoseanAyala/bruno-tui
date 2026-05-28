import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { bus } from "../../../src/events/bus.js";
import { LifecycleIndicator } from "../../../src/ui/LifecycleIndicator.js";

describe("LifecycleIndicator", () => {
  beforeEach(() => resetStore());

  it("updates as lifecycle events fire for the selected request", () => {
    useStore.getState().selectRequest("r1");
    const { lastFrame, rerender } = render(<LifecycleIndicator />);
    bus.emit("pre-script:start", { requestId: "r1" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("pre-request");

    bus.emit("request:sent", { requestId: "r1" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("sending");

    bus.emit("response:received", { requestId: "r1", ms: 123 });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("123ms");
  });

  it("ignores events for non-selected requests", () => {
    useStore.getState().selectRequest("r1");
    const { lastFrame, rerender } = render(<LifecycleIndicator />);
    bus.emit("request:sent", { requestId: "OTHER" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toBe("");
  });
});
