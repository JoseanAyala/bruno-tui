import { describe, it, expect } from "vitest";
import { startFixtureServer } from "../../fixtures/server.js";

describe("fixture http server", () => {
  it("responds to /auth/login with a token", async () => {
    const srv = await startFixtureServer();
    try {
      const res = await fetch(`${srv.url}/auth/login`, {
        method: "POST",
        body: "{}",
        headers: { "Content-Type": "application/json" },
      });
      expect(res.status).toBe(200);
      const json = (await res.json()) as { token?: string };
      expect(json.token).toBe("fake-token");
    } finally {
      await srv.close();
    }
  });
});
