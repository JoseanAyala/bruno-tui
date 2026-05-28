import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { logError } from "../../../src/util/log.js";
import { logFile } from "../../../src/config/paths.js";

describe("util/log", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-log-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("appends to log.txt", async () => {
    await logError("oops", "detail");
    const contents = await fs.readFile(logFile(), "utf8");
    expect(contents).toContain("oops");
    expect(contents).toContain("detail");
  });
});
