import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { useStore, resetStore } from "../../../src/state/store.js";
import { CollectionsScreen } from "../../../src/screens/Collections/CollectionsScreen.js";
import type { BruRequest } from "../../../src/bruno/types.js";

describe("CollectionsScreen", () => {
  beforeEach(async () => {
    resetStore();
    // Isolate XDG_CONFIG_HOME so BookmarksLauncher reads an empty dir rather
    // than the user's real bookmarks file.
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-collscreen-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("renders bookmarks launcher when no collection", async () => {
    const { lastFrame } = render(<CollectionsScreen />);
    await new Promise((r) => setTimeout(r, 10));
    expect(lastFrame()).toMatch(/No bookmarks yet\.|Loading bookmarks/);
  });

  it("renders folders and requests when collection is loaded", () => {
    useStore.getState().setCollection(
      {
        name: "Demo",
        rootPath: "/x",
        children: [
          {
            kind: "folder",
            name: "auth",
            path: "/x/auth",
            children: [
              {
                kind: "request",
                name: "login",
                path: "/x/auth/login.bru",
                id: "auth/login.bru",
                model: {} as BruRequest,
              },
            ],
          },
        ],
      },
      [],
    );
    const { lastFrame } = render(<CollectionsScreen />);
    expect(lastFrame()).toContain("Demo");
    expect(lastFrame()).toContain("auth");
  });
});
