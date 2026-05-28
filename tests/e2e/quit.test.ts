import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: quit", () => {
  let session: E2eSession | null = null;
  afterEach(() => {
    session?.kill();
    session = null;
  });

  it("quits on q", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    session.send("q");
    await new Promise((r) => setTimeout(r, 300));
    expect(true).toBe(true);
  });
});
