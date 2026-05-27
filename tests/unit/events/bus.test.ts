import { describe, it, expect } from "vitest";
import { createBus } from "../../../src/events/bus.js";

describe("events/bus", () => {
  it("delivers typed events to subscribers", () => {
    const bus = createBus();
    const seen: unknown[] = [];
    const off = bus.on("request:sent", (e) => seen.push(e));
    bus.emit("request:sent", { requestId: "r1" });
    expect(seen).toEqual([{ requestId: "r1" }]);
    off();
  });

  it("supports multiple subscribers and unsubscribe", () => {
    const bus = createBus();
    let a = 0,
      b = 0;
    const offA = bus.on("done", () => a++);
    bus.on("done", () => b++);
    bus.emit("done", { requestId: "x", result: {} });
    offA();
    bus.emit("done", { requestId: "y", result: {} });
    expect(a).toBe(1);
    expect(b).toBe(2);
  });

  it("does not throw if a listener throws", () => {
    const bus = createBus();
    bus.on("error", () => {
      throw new Error("boom");
    });
    expect(() => bus.emit("error", { requestId: "x", message: "m" })).not.toThrow();
  });
});
