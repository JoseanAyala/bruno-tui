import { describe, it, expect, beforeEach } from "vitest";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { EnvScreen } from "../../../src/screens/Env/EnvScreen.js";
import type { EnvFile } from "../../../src/bruno/env.js";

describe("EnvScreen", () => {
  beforeEach(() => resetStore());

  it("empty state", () => {
    const { lastFrame } = render(<EnvScreen />);
    expect(lastFrame()).toContain("No environments");
  });

  it("lists envs and shows variables of the cursor env", () => {
    const envs: EnvFile[] = [
      { name: "dev", path: "/x/dev.bru", parsed: { vars: { baseUrl: "http://x" } } as never },
      { name: "prod", path: "/x/prod.bru", parsed: { vars: { baseUrl: "https://y" } } as never },
    ];
    useStore.setState({ environments: envs, activeEnv: "dev" });
    const { lastFrame } = render(<EnvScreen />);
    const out = lastFrame()!;
    expect(out).toContain("dev");
    expect(out).toContain("prod");
    expect(out).toContain("baseUrl");
  });
});
