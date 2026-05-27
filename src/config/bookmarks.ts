import fs from "node:fs/promises";
import { bookmarksFile, configDir } from "./paths.js";

export type Bookmark = { path: string; openedAt: number };

const MAX = 32;

export async function readBookmarks(): Promise<Bookmark[]> {
  try {
    const raw = await fs.readFile(bookmarksFile(), "utf8");
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((x): x is Bookmark => typeof x?.path === "string" && typeof x?.openedAt === "number")
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export async function addBookmark(collectionPath: string): Promise<Bookmark[]> {
  const existing = await readBookmarks();
  const filtered = existing.filter((b) => b.path !== collectionPath);
  const next: Bookmark[] = [{ path: collectionPath, openedAt: Date.now() }, ...filtered].slice(
    0,
    MAX,
  );
  await fs.mkdir(configDir(), { recursive: true });
  await fs.writeFile(bookmarksFile(), JSON.stringify(next, null, 2), "utf8");
  return next;
}
