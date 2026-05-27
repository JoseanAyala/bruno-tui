import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import os from "node:os";
import { startFixtureServer } from "../../fixtures/server.js";
import { runRequest } from "../../../src/bruno/runner.js";
import { parseBru } from "../../../src/bruno/parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/runner", () => {
  it("runs a request and emits the lifecycle event sequence", async () => {
    const srv = await startFixtureServer();
    try {
      const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-run-"));
      const reqPath = path.join(tmp, "login.bru");
      await fs.copyFile(path.join(FIXTURE, "auth/login.bru"), reqPath);

      const envVars = { baseUrl: srv.url, user: "alice", pass: "p4ssw0rd" };
      const events: string[] = [];
      const result = await runRequest({
        requestId: "test1",
        filePath: reqPath,
        model: parseBru(await fs.readFile(reqPath, "utf8")),
        envVars,
        onEvent: (name) => events.push(name),
      });

      expect(events[0]).toBe("pre-script:start");
      expect(events).toContain("request:sent");
      expect(events).toContain("response:received");
      expect(events[events.length - 1]).toBe("done");
      expect(result).toBeDefined();
    } finally {
      await srv.close();
    }
  });

  it("aborts via AbortSignal", async () => {
    const srv = await startFixtureServer();
    try {
      const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-run-"));
      const reqPath = path.join(tmp, "login.bru");
      await fs.copyFile(path.join(FIXTURE, "auth/login.bru"), reqPath);

      const ctrl = new AbortController();
      const promise = runRequest({
        requestId: "test2",
        filePath: reqPath,
        model: parseBru(await fs.readFile(reqPath, "utf8")),
        envVars: { baseUrl: srv.url, user: "x", pass: "x" },
        signal: ctrl.signal,
      });
      ctrl.abort();
      await expect(promise).rejects.toThrow();
    } finally {
      await srv.close();
    }
  });
});
