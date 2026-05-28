import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { CollectionsScreen } from "../../../src/screens/Collections/CollectionsScreen.js";
import type { BruRequest } from "../../../src/bruno/types.js";

describe("CollectionsScreen", () => {
  beforeEach(() => resetStore());

  it("renders empty state when no collection", () => {
    const { lastFrame } = render(<CollectionsScreen />);
    expect(lastFrame()).toContain("No collection loaded.");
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
