import { describe, it, expect, beforeEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import fs from "node:fs/promises";
import { useStore, resetStore } from "../../../src/state/store.js";
import { openCollectionAction } from "../../../src/state/actions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("state/actions", () => {
  beforeEach(async () => {
    resetStore();
    // Redirect bookmarks/config to a temp dir per test so addBookmark doesn't
    // pollute the user's real XDG dir.
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-actions-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("openCollectionAction loads collection + environments into the store", async () => {
    await openCollectionAction(FIXTURE);
    const s = useStore.getState();
    expect(s.collection?.name).toBe("Sample Collection");
    expect(s.environments.map((e) => e.name).sort()).toEqual(["dev", "prod"]);
    expect(s.activeEnv).toBe("dev"); // first env auto-selected
  });
});
