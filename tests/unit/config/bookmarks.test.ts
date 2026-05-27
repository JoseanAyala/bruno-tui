import { describe, it, expect, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { readBookmarks, addBookmark } from "../../../src/config/bookmarks.js";

describe("config/bookmarks", () => {
  let tmp: string;
  beforeEach(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("returns [] when bookmarks file is missing", async () => {
    expect(await readBookmarks()).toEqual([]);
  });

  it("adds a new bookmark to the front; dedupes; caps at 32", async () => {
    await addBookmark("/a");
    await addBookmark("/b");
    await addBookmark("/a"); // dedupe → /a moves to front
    expect(await readBookmarks()).toEqual([
      { path: "/a", openedAt: expect.any(Number) },
      { path: "/b", openedAt: expect.any(Number) },
    ]);

    for (let i = 0; i < 40; i++) await addBookmark(`/x${i}`);
    const all = await readBookmarks();
    expect(all.length).toBe(32);
    expect(all[0]!.path).toBe("/x39");
  });

  it("ignores malformed JSON gracefully", async () => {
    const file = path.join(tmp, "bruno-tui", "bookmarks.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, "{not json");
    expect(await readBookmarks()).toEqual([]);
  });
});
