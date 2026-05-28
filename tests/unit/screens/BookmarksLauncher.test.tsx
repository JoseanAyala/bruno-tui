import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { BookmarksLauncher } from "../../../src/screens/Collections/BookmarksLauncher.js";

describe("BookmarksLauncher", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("shows empty state when no bookmarks", async () => {
    const { lastFrame } = render(<BookmarksLauncher />);
    await new Promise((r) => setTimeout(r, 10));
    expect(lastFrame()).toContain("No bookmarks yet.");
  });
});
