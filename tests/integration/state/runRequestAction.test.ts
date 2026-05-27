import { describe, it, expect, beforeEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import fs from "node:fs/promises";
import { startFixtureServer } from "../../fixtures/server.js";
import { useStore, resetStore } from "../../../src/state/store.js";
import { openCollectionAction, runRequestAction } from "../../../src/state/actions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("state/actions.runRequestAction", () => {
  beforeEach(async () => {
    resetStore();
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-runreq-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("runs the selected request and stores a result + run status=done", async () => {
    const srv = await startFixtureServer();
    try {
      await openCollectionAction(FIXTURE);
      // Patch active env to point at fixture server (no UI yet; mutate store directly).
      useStore.setState({
        environments: useStore
          .getState()
          .environments.map((e) =>
            e.name === "dev"
              ? { ...e, parsed: { vars: { baseUrl: srv.url, user: "alice", pass: "p" } } }
              : e,
          ) as ReturnType<typeof useStore.getState>["environments"],
      });
      // pick login request (folder=auth, request name=login)
      const tree = useStore.getState().collection!.children;
      const auth = tree.find((n) => n.kind === "folder" && n.name === "auth")!;
      if (auth.kind !== "folder") throw new Error("expected folder");
      const login = auth.children.find((n) => n.name === "login")!;
      if (login.kind === "folder") throw new Error("expected request");
      useStore.getState().selectRequest(login.id);

      await runRequestAction(login.id);

      const s = useStore.getState();
      expect(s.runs[login.id]?.status).toBe("done");
      expect(s.responses[login.id]).toBeDefined();
    } finally {
      await srv.close();
    }
  });
});
