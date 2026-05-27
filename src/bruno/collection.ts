import fs from "node:fs/promises";
import path from "node:path";
import { parseBru } from "./parser.js";
import type { BruRequest } from "./types.js";

export type TreeNode =
  | { kind: "folder"; name: string; path: string; children: TreeNode[] }
  | { kind: "request"; name: string; path: string; id: string; model: BruRequest }
  | { kind: "request-error"; name: string; path: string; id: string; message: string };

export interface Collection {
  name: string;
  rootPath: string;
  children: TreeNode[];
}

const IGNORED = new Set(["node_modules", ".git", "environments"]);

export async function loadCollection(rootPath: string): Promise<Collection> {
  const meta = JSON.parse(await fs.readFile(path.join(rootPath, "bruno.json"), "utf8")) as {
    name?: string;
  };
  const children = await walk(rootPath, "");
  return { name: meta.name ?? path.basename(rootPath), rootPath, children };
}

async function walk(rootPath: string, rel: string): Promise<TreeNode[]> {
  const dir = path.join(rootPath, rel);
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const nodes: TreeNode[] = [];
  for (const ent of entries) {
    if (IGNORED.has(ent.name)) continue;
    if (ent.isDirectory()) {
      const childRel = path.join(rel, ent.name);
      nodes.push({
        kind: "folder",
        name: ent.name,
        path: path.join(rootPath, childRel),
        children: await walk(rootPath, childRel),
      });
    } else if (ent.isFile() && ent.name.endsWith(".bru")) {
      const filePath = path.join(dir, ent.name);
      const name = ent.name.replace(/\.bru$/, "");
      const id = path.relative(rootPath, filePath);
      try {
        const raw = await fs.readFile(filePath, "utf8");
        const model = parseBru(raw);
        nodes.push({ kind: "request", name, path: filePath, id, model });
      } catch (e) {
        nodes.push({
          kind: "request-error",
          name,
          path: filePath,
          id,
          message: (e as Error).message,
        });
      }
    }
  }
  return nodes.sort((a, b) => {
    if (a.kind === "folder" && b.kind !== "folder") return -1;
    if (b.kind === "folder" && a.kind !== "folder") return 1;
    return a.name.localeCompare(b.name);
  });
}
