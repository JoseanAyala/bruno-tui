import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: env switch", () => {
  let session: E2eSession | null = null;
  afterEach(() => {
    session?.kill();
    session = null;
  });

  it("switches active env via the Env screen", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    session.send("5"); // env screen
    await session.waitFor((out) => out.includes("Environments"));
    // Small delays between keystrokes: the Ink useInput handler runs on the
    // next React tick, and batching multiple keys in the same chunk can be
    // racy under load. Space them out and wait for the cursor to advance.
    await new Promise((r) => setTimeout(r, 100));
    session.send("j"); // cursor to second env
    await session.waitFor(
      (out) => /●\s*prod/.test(out) || /prod[\s\S]*●/.test(out) || out.includes("● prod"),
      6000,
    );
    session.send("\r"); // activate
    await session.waitFor((out) => out.includes("env: prod"), 6000);
    expect(session.output()).toContain("env: prod");
  });
});
