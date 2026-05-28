import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: happy path", () => {
  let session: E2eSession | null = null;
  afterEach(() => {
    session?.kill();
    session = null;
  });

  it("opens the fixture collection and shows the tree", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    expect(session.output()).toContain("auth");
    expect(session.output()).toContain("users");
  });
});
