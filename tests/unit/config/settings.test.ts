import { describe, it, expect, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { readSettings, defaultSettings } from "../../../src/config/settings.js";

describe("config/settings", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("returns defaults when file is missing", async () => {
    expect(await readSettings()).toEqual(defaultSettings);
  });

  it("merges partial file into defaults", async () => {
    const tmp = process.env.XDG_CONFIG_HOME!;
    const file = path.join(tmp, "bruno-tui", "config.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify({ theme: "light" }));
    const s = await readSettings();
    expect(s.theme).toBe("light");
    // every default KEY is present (values may be overridden by file)
    expect(Object.keys(s)).toEqual(expect.arrayContaining(Object.keys(defaultSettings)));
  });

  it("returns defaults on parse error", async () => {
    const tmp = process.env.XDG_CONFIG_HOME!;
    const file = path.join(tmp, "bruno-tui", "config.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, "garbage");
    expect(await readSettings()).toEqual(defaultSettings);
  });
});
