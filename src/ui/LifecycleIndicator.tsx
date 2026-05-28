import { useEffect, useState } from "react";
import { Text } from "ink";
import { bus } from "../events/bus.js";
import { useStore } from "../state/store.js";

type Phase = null | "pre" | "sending" | "received" | "tests" | "done" | "error";

export function LifecycleIndicator() {
  const selectedId = useStore((s) => s.selectedRequestId);
  const [phase, setPhase] = useState<Phase>(null);
  const [detail, setDetail] = useState<string>("");

  useEffect(() => {
    const offs = [
      bus.on("pre-script:start", (e) => {
        if (e.requestId === selectedId) {
          setPhase("pre");
          setDetail("");
        }
      }),
      bus.on("request:sent", (e) => {
        if (e.requestId === selectedId) setPhase("sending");
      }),
      bus.on("response:received", (e) => {
        if (e.requestId === selectedId) {
          setPhase("received");
          setDetail(`${e.ms}ms`);
        }
      }),
      bus.on("tests:start", (e) => {
        if (e.requestId === selectedId) {
          setPhase("tests");
          setDetail(`${e.count} tests`);
        }
      }),
      bus.on("tests:done", (e) => {
        if (e.requestId === selectedId) {
          setPhase("done");
          setDetail(`${e.passed}/${e.passed + e.failed} passed`);
        }
      }),
      bus.on("done", (e) => {
        if (e.requestId === selectedId) setPhase("done");
      }),
      bus.on("error", (e) => {
        if (e.requestId === selectedId) {
          setPhase("error");
          setDetail(e.message);
        }
      }),
    ];
    return () => {
      for (const off of offs) off();
    };
  }, [selectedId]);

  if (phase === null) return null;

  const text =
    phase === "pre"
      ? "▶ pre-request script…"
      : phase === "sending"
        ? "🌐 sending…"
        : phase === "received"
          ? `✓ ${detail}`
          : phase === "tests"
            ? `🧪 ${detail}`
            : phase === "done"
              ? `✓ ${detail || "done"}`
              : `✗ ${detail}`;

  const color = phase === "error" ? "red" : phase === "done" ? "green" : "yellow";
  return <Text color={color}>{text}</Text>;
}
