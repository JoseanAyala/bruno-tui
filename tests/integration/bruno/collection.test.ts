import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCollection } from "../../../src/bruno/collection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");
describe("bruno/collection", () => {
  it("walks the collection and produces a tree with folders and requests", async () => {
    const tree = await loadCollection(FIXTURE);
    expect(tree.name).toBe("Sample Collection");
    expect(tree.children.map((c) => c.kind)).toContain("folder");

    const authFolder = tree.children.find((c) => c.kind === "folder" && c.name === "auth");
    expect(authFolder).toBeDefined();
    const requestNames =
      authFolder!.kind === "folder" ? authFolder!.children.map((c) => c.name).sort() : [];
    expect(requestNames).toEqual(["login", "refresh"]);
  });

  it("represents an unparseable .bru file as a parse-error node, not a crash", async () => {
    const fs = await import("node:fs/promises");
    const os = await import("node:os");
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-coll-"));
    await fs.writeFile(
      path.join(tmp, "bruno.json"),
      JSON.stringify({ version: "1", name: "T", type: "collection" }),
    );
    await fs.writeFile(path.join(tmp, "bad.bru"), "{{{ broken");
    const tree = await loadCollection(tmp);
    const bad = tree.children.find((c) => c.name === "bad");
    expect(bad?.kind).toBe("request-error");
  });
});
