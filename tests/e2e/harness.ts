import path from "node:path";
import { fileURLToPath } from "node:url";
import * as pty from "@lydell/node-pty";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(__dirname, "../../dist/cli.js");

// Strip ANSI escape sequences so assertions match on visible text.
// Covers CSI/OSC and a handful of single-char escapes used by ink/yoga.
function stripAnsi(input: string): string {
  // eslint-disable-next-line no-control-regex
  const csi = /\x1B\[[0-?]*[ -/]*[@-~]/g;
  // eslint-disable-next-line no-control-regex
  const osc = /\x1B\][^\x07]*(?:\x07|\x1B\\)/g;
  // eslint-disable-next-line no-control-regex
  const other = /\x1B[=>78NMcDEHM]/g;
  return input.replace(csi, "").replace(osc, "").replace(other, "");
}

export interface E2eSession {
  send(input: string): void;
  waitFor(predicate: (out: string) => boolean, timeoutMs?: number): Promise<string>;
  kill(): void;
  output(): string;
  raw(): string;
}

export function startCli(args: string[] = []): E2eSession {
  // NOTE: do not propagate CI — Ink switches to non-interactive mode when CI
  // is set and batches output until exit, which breaks waitFor-style assertions.
  // Vitest sets CI=true automatically, so we strip it here.
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v === undefined) continue;
    if (k === "CI" || k === "GITHUB_ACTIONS" || k === "CONTINUOUS_INTEGRATION") continue;
    env[k] = v;
  }
  env.FORCE_COLOR = "0";

  const term = pty.spawn(process.execPath, [CLI, ...args], {
    name: "xterm-256color",
    cols: 120,
    rows: 40,
    cwd: process.cwd(),
    env,
  });

  let rawBuffer = "";
  term.onData((d) => {
    rawBuffer += d;
  });

  return {
    send(input) {
      term.write(input);
    },
    output() {
      return stripAnsi(rawBuffer);
    },
    raw() {
      return rawBuffer;
    },
    async waitFor(predicate, timeoutMs = 4000) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const stripped = stripAnsi(rawBuffer);
        if (predicate(stripped)) return stripped;
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`waitFor timed out. Output so far:\n${stripAnsi(rawBuffer)}`);
    },
    kill() {
      try {
        term.kill();
      } catch {
        // ignore
      }
    },
  };
}
