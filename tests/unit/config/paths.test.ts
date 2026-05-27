import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { configDir, bookmarksFile, configFile, logFile } from "../../../src/config/paths.js";
import os from "node:os";
import path from "node:path";

describe("config/paths", () => {
  const originalXdg = process.env.XDG_CONFIG_HOME;
  beforeEach(() => {
    delete process.env.XDG_CONFIG_HOME;
  });
  afterEach(() => {
    if (originalXdg === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = originalXdg;
  });

  it("defaults to ~/.config/bruno-tui when XDG_CONFIG_HOME is unset", () => {
    const home = os.homedir();
    expect(configDir()).toBe(path.join(home, ".config", "bruno-tui"));
  });

  it("respects XDG_CONFIG_HOME when set", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(configDir()).toBe("/tmp/xdg/bruno-tui");
  });

  it("derives bookmarks, config, and log files under configDir", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(bookmarksFile()).toBe("/tmp/xdg/bruno-tui/bookmarks.json");
    expect(configFile()).toBe("/tmp/xdg/bruno-tui/config.json");
    expect(logFile()).toBe("/tmp/xdg/bruno-tui/log.txt");
  });
});
