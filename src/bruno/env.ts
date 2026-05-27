import fs from "node:fs/promises";
import path from "node:path";
import { parseEnvironment } from "@usebruno/filestore";
import type { BruEnvironment } from "./types.js";

export interface EnvFile {
  name: string;
  path: string;
  parsed: BruEnvironment | { _error: string };
}

// filestore's parseEnvironment defaults to `format: "yml"` (verified in
// dist/esm/index.js); pass `bru` to match the canonical .bru grammar used
// by Bruno environment files.
export async function loadEnvironments(collectionRoot: string): Promise<EnvFile[]> {
  const dir = path.join(collectionRoot, "environments");
  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return [];
  }
  const out: EnvFile[] = [];
  for (const entry of entries) {
    if (!entry.endsWith(".bru")) continue;
    const filePath = path.join(dir, entry);
    const raw = await fs.readFile(filePath, "utf8");
    const name = entry.replace(/\.bru$/, "");
    try {
      const parsed = parseEnvironment(raw, { format: "bru" }) as BruEnvironment;
      out.push({ name, path: filePath, parsed });
    } catch {
      out.push({ name, path: filePath, parsed: { _error: "env parse failed" } });
    }
  }
  return out;
}
