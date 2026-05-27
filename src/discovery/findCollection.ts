import fs from "node:fs/promises";
import path from "node:path";

export async function findCollection(startDir: string): Promise<string | null> {
  let dir = path.resolve(startDir);
  // walk upward until we hit the filesystem root
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const candidate = path.join(dir, "bruno.json");
    try {
      await fs.access(candidate);
      return dir;
    } catch {
      /* not here, keep walking */
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
