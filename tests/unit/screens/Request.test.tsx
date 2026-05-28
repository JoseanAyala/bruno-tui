import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { RequestScreen } from "../../../src/screens/Request/RequestScreen.js";
import type { BruRequest } from "../../../src/bruno/types.js";

describe("RequestScreen", () => {
  beforeEach(() => resetStore());

  it("renders the empty state when no request is selected", () => {
    const { lastFrame } = render(<RequestScreen />);
    expect(lastFrame()).toContain("Select a request");
  });

  it("renders method, url, and the default tab when a request is selected", () => {
    useStore.getState().setCollection(
      {
        name: "Demo",
        rootPath: "/x",
        children: [
          {
            kind: "request",
            name: "login",
            path: "/x/login.bru",
            id: "login.bru",
            model: {
              http: { method: "post", url: "https://api.example.com/login" },
              headers: [{ name: "Content-Type", value: "application/json" }],
              body: { mode: "json", json: '{ "u": 1 }' },
            } as unknown as BruRequest,
          },
        ],
      },
      [],
    );
    useStore.getState().selectRequest("login.bru");
    const { lastFrame } = render(<RequestScreen />);
    const out = lastFrame()!;
    expect(out).toContain("POST");
    expect(out).toContain("https://api.example.com/login");
    expect(out).toContain("Body");
  });
});
