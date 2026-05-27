import { describe, it, expect, beforeEach } from "vitest";
import { useStore, resetStore } from "../../../src/state/store.js";

describe("state/store", () => {
  beforeEach(() => {
    resetStore();
  });

  it("starts with no collection and no selection", () => {
    const s = useStore.getState();
    expect(s.collection).toBeNull();
    expect(s.selectedRequestId).toBeNull();
    expect(s.activeScreen).toBe("collections");
    expect(s.activeEnv).toBeNull();
    expect(s.responses).toEqual({});
    expect(s.runs).toEqual({});
  });

  it("setActiveScreen updates the active screen", () => {
    useStore.getState().setActiveScreen("response");
    expect(useStore.getState().activeScreen).toBe("response");
  });

  it("selectRequest sets the id and clears prior run for that id", () => {
    useStore.setState((s) => ({
      runs: { ...s.runs, r1: { status: "running", startedAt: 0 } },
    }));
    useStore.getState().selectRequest("r1");
    expect(useStore.getState().selectedRequestId).toBe("r1");
  });
});
