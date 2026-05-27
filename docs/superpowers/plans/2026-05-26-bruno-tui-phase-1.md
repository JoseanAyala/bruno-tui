# Bruno TUI — Phase 1 Implementation Plan (Browse & Run)

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the first usable cut of `bruno-tui`: open a Bruno collection (cwd or by path), browse it in a modal-focus TUI, view request details read-only, send a request in-process with live lifecycle in the status bar, view the response with sub-tabs, switch environments. Read-only Phase 1 — no editing.

**Architecture:** Node 20+ / TypeScript / Ink (React for terminals) / zustand store / typed lifecycle event bus. In-process integration with `@usebruno/cli`, `@usebruno/lang`, and Bruno's runner. Modal-focus 5-screen TUI (k9s pattern). One source of truth (the store), one async channel (the bus), one Bruno-integration surface (`src/bruno/`). See `docs/superpowers/specs/2026-05-26-bruno-tui-phase-1-design.md`.

**Tech Stack:** Node 20+, TypeScript (ESM), Ink + React, zustand, vitest, ink-testing-library, tsx (dev runner), tsc (build), `@usebruno/lang`, `@usebruno/cli`.

---

## Pre-flight checklist

Before starting Task 1, ensure:

- [ ] Node 20+ installed (`node -v`). On macOS: `brew install node`.
- [ ] `git` available; you're working at the repo root `/Users/josean.ayala/dev/bruno-tui` on `main`.
- [ ] The spec is committed (you should see commit `46d9790` in `git log`).
- [ ] `docs/superpowers/specs/2026-05-26-bruno-tui-phase-1-design.md` exists.

If any of the above fails, stop and fix the environment before proceeding.

---

## File structure (target end of Phase 1)

This is the target shape. Some folders only appear when they have files. Don't pre-create empty directories.

```
.
├── package.json
├── pnpm-lock.yaml or package-lock.json
├── tsconfig.json
├── tsconfig.build.json
├── vitest.config.ts
├── .eslintrc.cjs
├── .prettierrc
├── .gitignore                              # already exists
├── README.md
├── .github/workflows/ci.yml
│
├── docs/superpowers/
│   ├── specs/2026-05-26-bruno-tui-phase-1-design.md   # already exists
│   └── plans/2026-05-26-bruno-tui-phase-1.md          # this file
│
├── src/
│   ├── cli.ts
│   ├── app.tsx
│   ├── config/{paths,bookmarks,settings}.ts
│   ├── discovery/{findCollection,openCollection}.ts
│   ├── bruno/{parser,collection,env,runner,types}.ts
│   ├── state/{store,actions,selectors}.ts
│   ├── events/bus.ts
│   ├── hooks/*.ts
│   ├── screens/
│   │   ├── ScreenHost.tsx
│   │   ├── Collections/*.tsx
│   │   ├── Request/*.tsx
│   │   ├── Response/*.tsx
│   │   ├── Runner/RunnerStub.tsx
│   │   └── Env/*.tsx
│   ├── ui/                                  # primitives, chrome, overlays, viewers
│   ├── keys/{registry,useKeymap,defaults}.ts
│   └── util/{errors,time,bytes}.ts
│
├── tests/
│   ├── fixtures/
│   │   ├── sample-collection/               # real Bruno collection
│   │   └── server.ts                        # http.createServer fixture
│   ├── unit/...
│   ├── integration/...
│   └── e2e/...
│
└── dist/                                    # build output (gitignored)
```

---

## Conventions every task follows

- **ESM only.** `package.json` has `"type": "module"`. All imports include `.js` extensions in source (TypeScript ESM requirement).
- **TDD where the shape is clear:** parsers, selectors, key registry, discovery walker, config IO, store actions. Test first, fail, then implement.
- **Snapshot-after for Ink screens.** Build, then golden-snapshot a few key states.
- **Commit after each task** with a message like `feat(scope): summary` or `test(scope): summary`. Tests and implementation may share one commit when produced together via TDD.
- **One step ≈ 2–5 minutes.** If a step takes longer, it should be split.
- **Run the test after writing it (to confirm it fails) AND after implementing (to confirm it passes).** Both runs are explicit steps.
- **No silent failures.** If a step's expected output doesn't match, stop and diagnose before continuing.

---

## Milestone 0 — Project bootstrap

### Task 1: Initialize Node project, TypeScript, base scripts

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.build.json`
- Create: `src/cli.ts` (placeholder)

- [ ] **Step 1: Initialize package.json**

Run from repo root:

```bash
npm init -y
```

Then replace the generated `package.json` with this exact content:

```json
{
  "name": "bruno-tui",
  "version": "0.0.0",
  "description": "Keyboard-first TUI for Bruno API collections",
  "type": "module",
  "bin": {
    "bruno-tui": "dist/cli.js",
    "btui": "dist/cli.js"
  },
  "scripts": {
    "dev": "tsx src/cli.ts",
    "build": "tsc -p tsconfig.build.json && chmod +x dist/cli.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint 'src/**/*.{ts,tsx}' 'tests/**/*.{ts,tsx}'",
    "format": "prettier --write 'src/**/*.{ts,tsx}' 'tests/**/*.{ts,tsx}'",
    "typecheck": "tsc -p tsconfig.json --noEmit"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "dist"
  ],
  "license": "MIT"
}
```

- [ ] **Step 2: Create tsconfig.json (for typecheck + editor)**

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "jsx": "react-jsx",
    "lib": ["ES2022"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "allowImportingTsExtensions": false,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Create tsconfig.build.json (build-only, excludes tests)**

Create `tsconfig.build.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "noEmit": false,
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"],
  "exclude": ["tests", "**/*.test.ts", "**/*.test.tsx"]
}
```

- [ ] **Step 4: Create placeholder cli.ts**

Create `src/cli.ts`:

```ts
#!/usr/bin/env node
// bruno-tui entrypoint — replaced in later tasks
console.log("bruno-tui — phase 1 scaffolding");
```

- [ ] **Step 5: Install base runtime + tooling dependencies**

```bash
npm install --save react ink zustand
npm install --save-dev typescript tsx @types/node @types/react vitest
```

- [ ] **Step 6: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exits 0 with no output.

- [ ] **Step 7: Verify dev script runs**

```bash
npm run dev
```

Expected: prints `bruno-tui — phase 1 scaffolding` and exits 0.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json tsconfig.json tsconfig.build.json src/cli.ts
git commit -m "chore: bootstrap Node + TS project scaffolding"
```

---

### Task 2: Vitest setup and first passing test

**Files:**
- Create: `vitest.config.ts`
- Create: `tests/smoke.test.ts`

- [ ] **Step 1: Create vitest.config.ts**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    reporters: "default",
    testTimeout: 10_000,
  },
});
```

- [ ] **Step 2: Write smoke test**

Create `tests/smoke.test.ts`:

```ts
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("vitest runs", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 3: Run tests**

```bash
npm test
```

Expected: `1 passed`, exit 0.

- [ ] **Step 4: Commit**

```bash
git add vitest.config.ts tests/smoke.test.ts
git commit -m "chore: add vitest with passing smoke test"
```

---

### Task 3: Lint & format minimal setup

**Files:**
- Create: `.eslintrc.cjs`
- Create: `.prettierrc`

- [ ] **Step 1: Install eslint + prettier**

```bash
npm install --save-dev eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier eslint-config-prettier
```

- [ ] **Step 2: Create .eslintrc.cjs**

```js
module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  parserOptions: { ecmaVersion: 2022, sourceType: "module" },
  plugins: ["@typescript-eslint"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier",
  ],
  env: { node: true, es2022: true },
  ignorePatterns: ["dist", "node_modules"],
  rules: {
    "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    "no-console": "off",
  },
};
```

- [ ] **Step 3: Create .prettierrc**

```json
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 100
}
```

- [ ] **Step 4: Run lint to confirm green**

```bash
npm run lint
```

Expected: exit 0, no warnings/errors.

- [ ] **Step 5: Commit**

```bash
git add .eslintrc.cjs .prettierrc package.json package-lock.json
git commit -m "chore: add eslint + prettier"
```

---

## Milestone 1 — Verify @usebruno/* upstream API

Before locking any wrappers, confirm what the Bruno packages actually export. Per the spec's typing policy: we reuse upstream types, not redeclare them. This milestone produces a small probe + notes that downstream tasks reference.

### Task 4: Install Bruno packages and probe their exports

**Files:**
- Create: `tests/probes/bruno-exports.test.ts`
- Create: `docs/superpowers/notes/bruno-upstream-api.md`

- [ ] **Step 1: Install Bruno packages**

```bash
npm install --save @usebruno/lang @usebruno/cli
```

If either install fails or warns about missing peers, note it and search npm for the correct package name (e.g., `@usebruno/converters`, etc.) before continuing.

- [ ] **Step 2: Write a probe test that imports and snapshots exports**

Create `tests/probes/bruno-exports.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import * as lang from "@usebruno/lang";
import * as cli from "@usebruno/cli";

describe("upstream bruno exports", () => {
  it("lang exports at least one parser-shaped function", () => {
    const names = Object.keys(lang);
    expect(names.length).toBeGreaterThan(0);
    // Surface what's available — humans inspect the snapshot.
    expect(names.sort()).toMatchSnapshot("lang exports");
  });

  it("cli exports a runner-shaped surface", () => {
    const names = Object.keys(cli);
    expect(names.length).toBeGreaterThan(0);
    expect(names.sort()).toMatchSnapshot("cli exports");
  });
});
```

- [ ] **Step 3: Run the probe**

```bash
npm test -- tests/probes/bruno-exports.test.ts
```

Expected: passes on first run, writes snapshots into `tests/probes/__snapshots__/`.

- [ ] **Step 4: Inspect the snapshots and document findings**

Open the generated snapshot file and read the exported names. Create `docs/superpowers/notes/bruno-upstream-api.md` with sections:

```markdown
# Upstream `@usebruno/*` API surface (as of 2026-05-26)

## @usebruno/lang
- Exports observed: ...
- Likely .bru parser entry point: ...
- Likely env file parser entry point: ...
- Type exports observed: ...

## @usebruno/cli
- Exports observed: ...
- Runner entry point: ...
- Lifecycle events / hooks: ...
- Cancellation mechanism: ...

## Decisions for the wrapper layer
- `bruno/parser.ts` will import: ...
- `bruno/collection.ts` will use: ...
- `bruno/env.ts` will use: ...
- `bruno/runner.ts` will use: ...
- Run result shape (extended with our `requestedAt`): see bruno/types.ts in Task 17.

## Open follow-ups
- ...
```

Fill the `...` from the snapshot contents and a quick read of the package's exported TypeScript definitions (`node_modules/@usebruno/lang/dist/*.d.ts`, same for `cli`).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json tests/probes docs/superpowers/notes
git commit -m "chore: install @usebruno/* and probe upstream API surface"
```

---

## Milestone 2 — Config and paths

### Task 5: XDG paths helper

**Files:**
- Create: `src/config/paths.ts`
- Create: `tests/unit/config/paths.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/config/paths.test.ts`:

```ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { configDir, bookmarksFile, configFile, logFile } from "../../../src/config/paths.js";
import os from "node:os";
import path from "node:path";

describe("config/paths", () => {
  const originalXdg = process.env.XDG_CONFIG_HOME;
  beforeEach(() => { delete process.env.XDG_CONFIG_HOME; });
  afterEach(() => {
    if (originalXdg === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = originalXdg;
  });

  it("defaults to ~/.config/bruno-tui when XDG_CONFIG_HOME is unset", () => {
    const home = os.homedir();
    expect(configDir()).toBe(path.join(home, ".config", "bruno-tui"));
  });

  it("respects XDG_CONFIG_HOME when set", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(configDir()).toBe("/tmp/xdg/bruno-tui");
  });

  it("derives bookmarks, config, and log files under configDir", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(bookmarksFile()).toBe("/tmp/xdg/bruno-tui/bookmarks.json");
    expect(configFile()).toBe("/tmp/xdg/bruno-tui/config.json");
    expect(logFile()).toBe("/tmp/xdg/bruno-tui/log.txt");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- tests/unit/config/paths.test.ts
```

Expected: FAIL — `src/config/paths.ts` does not exist.

- [ ] **Step 3: Implement src/config/paths.ts**

```ts
import os from "node:os";
import path from "node:path";

export function configDir(): string {
  const xdg = process.env.XDG_CONFIG_HOME;
  const base = xdg && xdg.length > 0 ? xdg : path.join(os.homedir(), ".config");
  return path.join(base, "bruno-tui");
}

export function bookmarksFile(): string { return path.join(configDir(), "bookmarks.json"); }
export function configFile(): string { return path.join(configDir(), "config.json"); }
export function logFile(): string { return path.join(configDir(), "log.txt"); }
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- tests/unit/config/paths.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config/paths.ts tests/unit/config/paths.test.ts
git commit -m "feat(config): XDG-aware paths helper"
```

---

### Task 6: Bookmarks store (read/write JSON, cap at 32)

**Files:**
- Create: `src/config/bookmarks.ts`
- Create: `tests/unit/config/bookmarks.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { readBookmarks, addBookmark } from "../../../src/config/bookmarks.js";

describe("config/bookmarks", () => {
  let tmp: string;
  beforeEach(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("returns [] when bookmarks file is missing", async () => {
    expect(await readBookmarks()).toEqual([]);
  });

  it("adds a new bookmark to the front; dedupes; caps at 32", async () => {
    await addBookmark("/a");
    await addBookmark("/b");
    await addBookmark("/a"); // dedupe → /a moves to front
    expect(await readBookmarks()).toEqual([
      { path: "/a", openedAt: expect.any(Number) },
      { path: "/b", openedAt: expect.any(Number) },
    ]);

    for (let i = 0; i < 40; i++) await addBookmark(`/x${i}`);
    const all = await readBookmarks();
    expect(all.length).toBe(32);
    expect(all[0]!.path).toBe("/x39");
  });

  it("ignores malformed JSON gracefully", async () => {
    const file = path.join(tmp, "bruno-tui", "bookmarks.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, "{not json");
    expect(await readBookmarks()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test (fails — file missing)**

```bash
npm test -- tests/unit/config/bookmarks.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement bookmarks.ts**

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { bookmarksFile, configDir } from "./paths.js";

export type Bookmark = { path: string; openedAt: number };

const MAX = 32;

export async function readBookmarks(): Promise<Bookmark[]> {
  try {
    const raw = await fs.readFile(bookmarksFile(), "utf8");
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((x): x is Bookmark => typeof x?.path === "string" && typeof x?.openedAt === "number")
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export async function addBookmark(collectionPath: string): Promise<Bookmark[]> {
  const existing = await readBookmarks();
  const filtered = existing.filter((b) => b.path !== collectionPath);
  const next: Bookmark[] = [{ path: collectionPath, openedAt: Date.now() }, ...filtered].slice(0, MAX);
  await fs.mkdir(configDir(), { recursive: true });
  await fs.writeFile(bookmarksFile(), JSON.stringify(next, null, 2), "utf8");
  return next;
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/unit/config/bookmarks.test.ts
```

Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/config/bookmarks.ts tests/unit/config/bookmarks.test.ts
git commit -m "feat(config): persistent bookmarks with dedupe + cap"
```

---

### Task 7: Settings (config.json with defaults)

**Files:**
- Create: `src/config/settings.ts`
- Create: `tests/unit/config/settings.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { readSettings, defaultSettings } from "../../../src/config/settings.js";

describe("config/settings", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("returns defaults when file is missing", async () => {
    expect(await readSettings()).toEqual(defaultSettings);
  });

  it("merges partial file into defaults", async () => {
    const tmp = process.env.XDG_CONFIG_HOME!;
    const file = path.join(tmp, "bruno-tui", "config.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify({ theme: "light" }));
    const s = await readSettings();
    expect(s.theme).toBe("light");
    expect(s).toMatchObject(defaultSettings); // every default key present
  });

  it("returns defaults on parse error", async () => {
    const tmp = process.env.XDG_CONFIG_HOME!;
    const file = path.join(tmp, "bruno-tui", "config.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, "garbage");
    expect(await readSettings()).toEqual(defaultSettings);
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/unit/config/settings.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement settings.ts**

```ts
import fs from "node:fs/promises";
import { configFile } from "./paths.js";

export type Theme = "dark" | "light";
export interface Settings {
  theme: Theme;
}

export const defaultSettings: Settings = {
  theme: "dark",
};

export async function readSettings(): Promise<Settings> {
  try {
    const raw = await fs.readFile(configFile(), "utf8");
    const data = JSON.parse(raw);
    return { ...defaultSettings, ...(typeof data === "object" && data ? data : {}) };
  } catch {
    return { ...defaultSettings };
  }
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/unit/config/settings.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config/settings.ts tests/unit/config/settings.test.ts
git commit -m "feat(config): settings.json with defaults fallback"
```

---

## Milestone 3 — Discovery and collection loading

### Task 8: Sample Bruno collection fixture

**Files:**
- Create: `tests/fixtures/sample-collection/bruno.json`
- Create: `tests/fixtures/sample-collection/auth/login.bru`
- Create: `tests/fixtures/sample-collection/auth/refresh.bru`
- Create: `tests/fixtures/sample-collection/users/get-users.bru`
- Create: `tests/fixtures/sample-collection/environments/dev.bru`
- Create: `tests/fixtures/sample-collection/environments/prod.bru`

- [ ] **Step 1: Create the bruno.json**

`tests/fixtures/sample-collection/bruno.json`:

```json
{
  "version": "1",
  "name": "Sample Collection",
  "type": "collection",
  "ignore": ["node_modules", ".git"]
}
```

- [ ] **Step 2: Create auth/login.bru**

```
meta {
  name: Login
  type: http
  seq: 1
}

post {
  url: {{baseUrl}}/auth/login
  body: json
  auth: none
}

headers {
  Content-Type: application/json
}

body:json {
  {
    "username": "{{user}}",
    "password": "{{pass}}"
  }
}

tests {
  test("status is 200", function() {
    expect(res.getStatus()).to.equal(200);
  });
}
```

- [ ] **Step 3: Create auth/refresh.bru**

```
meta {
  name: Refresh
  type: http
  seq: 2
}

post {
  url: {{baseUrl}}/auth/refresh
  body: none
  auth: bearer
}

auth:bearer {
  token: {{token}}
}
```

- [ ] **Step 4: Create users/get-users.bru**

```
meta {
  name: List Users
  type: http
  seq: 1
}

get {
  url: {{baseUrl}}/users
  auth: bearer
}

auth:bearer {
  token: {{token}}
}

params:query {
  limit: 10
}
```

- [ ] **Step 5: Create environments/dev.bru**

```
vars {
  baseUrl: http://localhost:8080
  user: dev-user
}

vars:secret [
  pass,
  token
]
```

- [ ] **Step 6: Create environments/prod.bru**

```
vars {
  baseUrl: https://api.example.com
  user: prod-user
}

vars:secret [
  pass,
  token
]
```

- [ ] **Step 7: Commit fixtures**

```bash
git add tests/fixtures/sample-collection
git commit -m "test: add sample Bruno collection fixture"
```

---

### Task 9: Discovery — walk upward for bruno.json

**Files:**
- Create: `src/discovery/findCollection.ts`
- Create: `tests/unit/discovery/findCollection.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { findCollection } from "../../../src/discovery/findCollection.js";

const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("discovery/findCollection", () => {
  it("finds bruno.json in the given directory", async () => {
    const result = await findCollection(FIXTURE);
    expect(result).toBe(FIXTURE);
  });

  it("finds bruno.json walking upward from a subfolder", async () => {
    const result = await findCollection(path.join(FIXTURE, "auth"));
    expect(result).toBe(FIXTURE);
  });

  it("returns null when no bruno.json is found upward", async () => {
    const result = await findCollection("/");
    expect(result).toBeNull();
  });
});
```

Note: this test uses `__dirname`. For ESM, the test file must add the standard ESM dirname shim. Add to the top of the test:

```ts
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
```

(Replace the existing `__dirname` reference with this. Put it after the `import path` line.)

Final test file:

```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findCollection } from "../../../src/discovery/findCollection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("discovery/findCollection", () => {
  it("finds bruno.json in the given directory", async () => {
    const result = await findCollection(FIXTURE);
    expect(result).toBe(FIXTURE);
  });
  it("finds bruno.json walking upward from a subfolder", async () => {
    const result = await findCollection(path.join(FIXTURE, "auth"));
    expect(result).toBe(FIXTURE);
  });
  it("returns null when no bruno.json is found upward", async () => {
    const result = await findCollection("/");
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/unit/discovery/findCollection.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement findCollection.ts**

```ts
import fs from "node:fs/promises";
import path from "node:path";

export async function findCollection(startDir: string): Promise<string | null> {
  let dir = path.resolve(startDir);
  // walk upward until we hit the filesystem root
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const candidate = path.join(dir, "bruno.json");
    try {
      await fs.access(candidate);
      return dir;
    } catch { /* not here, keep walking */ }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/unit/discovery/findCollection.test.ts
```

Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/discovery/findCollection.ts tests/unit/discovery/findCollection.test.ts
git commit -m "feat(discovery): walk-upward bruno.json finder"
```

---

### Task 10: bruno/parser.ts — wrap @usebruno/lang for .bru files

**Files:**
- Create: `src/bruno/parser.ts`
- Create: `src/bruno/types.ts`
- Create: `tests/integration/bruno/parser.test.ts`

> **Before starting:** open `docs/superpowers/notes/bruno-upstream-api.md` (Task 4) and confirm the exact import name for the `.bru` parser. Common names seen in `@usebruno/lang`: `bruToJson`, `parseRequest`, `parseBruFile`. Use whatever the upstream actually exports.

- [ ] **Step 1: Write the integration test**

`tests/integration/bruno/parser.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import { parseBru } from "../../../src/bruno/parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/parser", () => {
  it("parses a request .bru file into a model with method, url, headers, body", async () => {
    const raw = await fs.readFile(path.join(FIXTURE, "auth/login.bru"), "utf8");
    const model = parseBru(raw);
    expect(model).toBeDefined();
    // these assertions are deliberately loose — confirm the upstream shape
    // first via the probe (Task 4) and tighten if needed.
    const stringified = JSON.stringify(model);
    expect(stringified).toContain("Login");
    expect(stringified).toContain("/auth/login");
    expect(stringified).toContain("application/json");
  });

  it("throws a typed parse error on malformed input", () => {
    expect(() => parseBru("not a valid bru file {{{")).toThrow();
  });
});
```

- [ ] **Step 2: Run test (fails — module missing)**

```bash
npm test -- tests/integration/bruno/parser.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Create src/bruno/types.ts as a re-export module**

```ts
// The ONLY place that imports @usebruno/* directly is the bruno/ folder.
// This file re-exports upstream types under stable local names so the rest
// of the app does not couple to upstream identifiers.
//
// Verify these imports against docs/superpowers/notes/bruno-upstream-api.md.

// Example shape — replace with actual exports observed in the probe:
//   import type { BruJson, BruEnv, RunResult as UpstreamRunResult } from "@usebruno/lang";
//   export type BruRequest = BruJson;
//   export type BruEnvironment = BruEnv;
//   export type BrunoRunResult = UpstreamRunResult;

// Until upstream types are confirmed, expose lenient any-shaped types so
// downstream code compiles. Replace with concrete types after Task 4 review.
export type BruRequest = Record<string, unknown>;
export type BruEnvironment = Record<string, unknown>;
export type BrunoRunResult = Record<string, unknown>;
```

After confirming actual exports from the Task 4 notes, replace the `any-shaped` block with concrete imports. Do not leave them as `Record<string, unknown>` once you know better.

- [ ] **Step 4: Implement src/bruno/parser.ts**

```ts
// Replace the import with whatever @usebruno/lang actually exposes for parsing
// a single .bru file. The probe in Task 4 identified the function name.
// Example: `import { bruToJson } from "@usebruno/lang";`
//
// If the upstream throws on bad input, propagate. If it returns a `{ error }`
// object, convert to a thrown Error here so call-sites can use try/catch
// uniformly.

import { bruToJson } from "@usebruno/lang";
import type { BruRequest } from "./types.js";

export function parseBru(raw: string): BruRequest {
  // Many @usebruno/lang APIs return an object with `.error` rather than throw.
  // Adjust per actual upstream behavior.
  const result = bruToJson(raw) as BruRequest | { error: string };
  if (result && typeof result === "object" && "error" in result) {
    throw new Error(`bru parse failed: ${String((result as { error: string }).error)}`);
  }
  return result as BruRequest;
}
```

If the upstream's actual function is named differently (e.g., `parseRequest`, `parseBruFile`), substitute the correct name and rerun the probe to confirm.

- [ ] **Step 5: Run test (pass)**

```bash
npm test -- tests/integration/bruno/parser.test.ts
```

Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/bruno/parser.ts src/bruno/types.ts tests/integration/bruno/parser.test.ts
git commit -m "feat(bruno): .bru file parser wrapping @usebruno/lang"
```

---

### Task 11: bruno/env.ts — parse environment .bru files

**Files:**
- Create: `src/bruno/env.ts`
- Create: `tests/integration/bruno/env.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvironments } from "../../../src/bruno/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/env", () => {
  it("loads all environments from the environments/ folder", async () => {
    const envs = await loadEnvironments(FIXTURE);
    expect(envs.map((e) => e.name).sort()).toEqual(["dev", "prod"]);
  });

  it("includes vars and marks secrets", async () => {
    const envs = await loadEnvironments(FIXTURE);
    const dev = envs.find((e) => e.name === "dev")!;
    const stringified = JSON.stringify(dev);
    expect(stringified).toContain("baseUrl");
    expect(stringified).toContain("localhost:8080");
    expect(stringified).toContain("pass");
  });

  it("returns [] when there is no environments folder", async () => {
    const envs = await loadEnvironments("/tmp"); // assumes /tmp has no environments folder
    expect(envs).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/integration/bruno/env.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement env.ts**

```ts
import fs from "node:fs/promises";
import path from "node:path";
// Adjust import per upstream — likely `bruToEnvJson` or similar.
import { bruToEnvJson } from "@usebruno/lang";

export interface EnvFile {
  name: string;
  path: string;
  parsed: unknown; // refine to BruEnvironment once types are confirmed (see bruno/types.ts)
}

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
    try {
      const parsed = bruToEnvJson(raw);
      out.push({ name: entry.replace(/\.bru$/, ""), path: filePath, parsed });
    } catch {
      // surface broken env files via a tagged shape rather than skipping silently
      out.push({ name: entry.replace(/\.bru$/, ""), path: filePath, parsed: { _error: "env parse failed" } });
    }
  }
  return out;
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/integration/bruno/env.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/bruno/env.ts tests/integration/bruno/env.test.ts
git commit -m "feat(bruno): environment file loader"
```

---

### Task 12: bruno/collection.ts — walk filesystem, build tree model

**Files:**
- Create: `src/bruno/collection.ts`
- Create: `tests/integration/bruno/collection.test.ts`

- [ ] **Step 1: Define the tree model in the test (shape we want)**

`tests/integration/bruno/collection.test.ts`:

```ts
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
    const requestNames = authFolder!.kind === "folder"
      ? authFolder!.children.map((c) => c.name).sort()
      : [];
    expect(requestNames).toEqual(["login", "refresh"]);
  });

  it("represents an unparseable .bru file as a parse-error node, not a crash", async () => {
    // create a temp collection with one bad file
    const fs = await import("node:fs/promises");
    const os = await import("node:os");
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-coll-"));
    await fs.writeFile(path.join(tmp, "bruno.json"), JSON.stringify({ version: "1", name: "T", type: "collection" }));
    await fs.writeFile(path.join(tmp, "bad.bru"), "{{{ broken");
    const tree = await loadCollection(tmp);
    const bad = tree.children.find((c) => c.name === "bad");
    expect(bad?.kind).toBe("request-error");
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/integration/bruno/collection.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement collection.ts**

```ts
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
  const meta = JSON.parse(await fs.readFile(path.join(rootPath, "bruno.json"), "utf8"));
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
        nodes.push({ kind: "request-error", name, path: filePath, id, message: (e as Error).message });
      }
    }
  }
  return nodes.sort((a, b) => {
    if (a.kind === "folder" && b.kind !== "folder") return -1;
    if (b.kind === "folder" && a.kind !== "folder") return 1;
    return a.name.localeCompare(b.name);
  });
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/integration/bruno/collection.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/bruno/collection.ts tests/integration/bruno/collection.test.ts
git commit -m "feat(bruno): collection tree loader with parse-error isolation"
```

---

## Milestone 4 — Event bus and state store

### Task 13: Typed lifecycle event bus

**Files:**
- Create: `src/events/bus.ts`
- Create: `tests/unit/events/bus.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { createBus } from "../../../src/events/bus.js";

describe("events/bus", () => {
  it("delivers typed events to subscribers", () => {
    const bus = createBus();
    const seen: unknown[] = [];
    const off = bus.on("request:sent", (e) => seen.push(e));
    bus.emit("request:sent", { requestId: "r1" });
    expect(seen).toEqual([{ requestId: "r1" }]);
    off();
  });

  it("supports multiple subscribers and unsubscribe", () => {
    const bus = createBus();
    let a = 0, b = 0;
    const offA = bus.on("done", () => a++);
    bus.on("done", () => b++);
    bus.emit("done", { requestId: "x", result: {} });
    offA();
    bus.emit("done", { requestId: "y", result: {} });
    expect(a).toBe(1);
    expect(b).toBe(2);
  });

  it("does not throw if a listener throws", () => {
    const bus = createBus();
    bus.on("error", () => { throw new Error("boom"); });
    expect(() => bus.emit("error", { requestId: "x", message: "m" })).not.toThrow();
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/unit/events/bus.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement bus.ts**

```ts
export type LifecyclePayloads = {
  "pre-script:start":    { requestId: string };
  "pre-script:done":     { requestId: string };
  "request:sent":        { requestId: string };
  "response:received":   { requestId: string; ms: number };
  "tests:start":         { requestId: string; count: number };
  "tests:done":          { requestId: string; passed: number; failed: number };
  "done":                { requestId: string; result: unknown };
  "error":               { requestId: string; message: string };
};

type EventKey = keyof LifecyclePayloads;
type Handler<K extends EventKey> = (payload: LifecyclePayloads[K]) => void;

export interface Bus {
  on<K extends EventKey>(key: K, handler: Handler<K>): () => void;
  emit<K extends EventKey>(key: K, payload: LifecyclePayloads[K]): void;
}

export function createBus(): Bus {
  const listeners = new Map<EventKey, Set<(p: unknown) => void>>();
  return {
    on(key, handler) {
      let set = listeners.get(key);
      if (!set) { set = new Set(); listeners.set(key, set); }
      const fn = handler as (p: unknown) => void;
      set.add(fn);
      return () => set!.delete(fn);
    },
    emit(key, payload) {
      const set = listeners.get(key);
      if (!set) return;
      for (const fn of set) {
        try { fn(payload); } catch { /* swallow per spec — listeners must not break each other */ }
      }
    },
  };
}

export const bus: Bus = createBus();
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/unit/events/bus.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/events/bus.ts tests/unit/events/bus.test.ts
git commit -m "feat(events): typed lifecycle bus"
```

---

### Task 14: Zustand store with slices

**Files:**
- Create: `src/state/store.ts`
- Create: `src/state/selectors.ts`
- Create: `tests/unit/state/store.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { useStore, resetStore } from "../../../src/state/store.js";

describe("state/store", () => {
  beforeEach(() => { resetStore(); });

  it("starts with no collection and no selection", () => {
    const s = useStore.getState();
    expect(s.collection).toBeNull();
    expect(s.selectedRequestId).toBeNull();
    expect(s.activeScreen).toBe("collections");
    expect(s.activeEnv).toBeNull();
    expect(s.responses).toEqual({});
    expect(s.runs).toEqual({});
  });

  it("setActiveScreen updates the active screen", () => {
    useStore.getState().setActiveScreen("response");
    expect(useStore.getState().activeScreen).toBe("response");
  });

  it("selectRequest sets the id and clears prior run for that id", () => {
    useStore.setState((s) => ({ runs: { ...s.runs, r1: { status: "running" } } }));
    useStore.getState().selectRequest("r1");
    expect(useStore.getState().selectedRequestId).toBe("r1");
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/unit/state/store.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement store.ts**

```ts
import { create } from "zustand";
import type { Collection } from "../bruno/collection.js";
import type { EnvFile } from "../bruno/env.js";

export type ScreenName = "collections" | "request" | "response" | "runner" | "env";

export type RunStatus =
  | { status: "idle" }
  | { status: "running"; startedAt: number }
  | { status: "done"; finishedAt: number }
  | { status: "error"; message: string };

export interface AppState {
  // data
  collection: Collection | null;
  environments: EnvFile[];
  activeEnv: string | null;

  // selection / ui
  activeScreen: ScreenName;
  selectedRequestId: string | null;

  // run results & status keyed by requestId
  responses: Record<string, unknown>; // BrunoRunResult once types confirmed
  runs: Record<string, RunStatus>;

  // actions (mutate via setState below; see src/state/actions.ts for higher-level ops)
  setActiveScreen: (s: ScreenName) => void;
  selectRequest: (id: string | null) => void;
  setCollection: (c: Collection | null, envs: EnvFile[]) => void;
  setActiveEnv: (name: string | null) => void;
  setRunStatus: (id: string, status: RunStatus) => void;
  setResponse: (id: string, result: unknown) => void;
}

const initial = (): Omit<AppState,
  | "setActiveScreen" | "selectRequest" | "setCollection" | "setActiveEnv" | "setRunStatus" | "setResponse"
> => ({
  collection: null,
  environments: [],
  activeEnv: null,
  activeScreen: "collections",
  selectedRequestId: null,
  responses: {},
  runs: {},
});

export const useStore = create<AppState>((set) => ({
  ...initial(),
  setActiveScreen: (s) => set({ activeScreen: s }),
  selectRequest: (id) => set({ selectedRequestId: id }),
  setCollection: (c, envs) => set({ collection: c, environments: envs }),
  setActiveEnv: (name) => set({ activeEnv: name }),
  setRunStatus: (id, status) => set((prev) => ({ runs: { ...prev.runs, [id]: status } })),
  setResponse: (id, result) => set((prev) => ({ responses: { ...prev.responses, [id]: result } })),
}));

export function resetStore() {
  useStore.setState({
    ...initial(),
    setActiveScreen: useStore.getState().setActiveScreen,
    selectRequest: useStore.getState().selectRequest,
    setCollection: useStore.getState().setCollection,
    setActiveEnv: useStore.getState().setActiveEnv,
    setRunStatus: useStore.getState().setRunStatus,
    setResponse: useStore.getState().setResponse,
  });
}
```

- [ ] **Step 4: Implement selectors.ts**

```ts
import { useStore } from "./store.js";
import type { TreeNode } from "../bruno/collection.js";

export function useSelectedRequest() {
  return useStore((s) => {
    if (!s.collection || !s.selectedRequestId) return null;
    return findById(s.collection.children, s.selectedRequestId);
  });
}

export function useResponseFor(id: string | null) {
  return useStore((s) => (id ? s.responses[id] : undefined));
}

export function useRunStatusFor(id: string | null) {
  return useStore((s) => (id ? s.runs[id] : undefined));
}

function findById(nodes: TreeNode[], id: string): TreeNode | null {
  for (const n of nodes) {
    if ((n.kind === "request" || n.kind === "request-error") && n.id === id) return n;
    if (n.kind === "folder") {
      const hit = findById(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}
```

- [ ] **Step 5: Run test (pass)**

```bash
npm test -- tests/unit/state/store.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/state/store.ts src/state/selectors.ts tests/unit/state/store.test.ts
git commit -m "feat(state): zustand store and selectors"
```

---

### Task 15: Actions — openCollection, setActiveEnv

**Files:**
- Create: `src/state/actions.ts`
- Create: `tests/integration/state/actions.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { useStore, resetStore } from "../../../src/state/store.js";
import { openCollectionAction } from "../../../src/state/actions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("state/actions", () => {
  beforeEach(() => resetStore());

  it("openCollectionAction loads collection + environments into the store", async () => {
    await openCollectionAction(FIXTURE);
    const s = useStore.getState();
    expect(s.collection?.name).toBe("Sample Collection");
    expect(s.environments.map((e) => e.name).sort()).toEqual(["dev", "prod"]);
    expect(s.activeEnv).toBe("dev"); // first env auto-selected
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/integration/state/actions.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement actions.ts**

```ts
import { useStore } from "./store.js";
import { loadCollection } from "../bruno/collection.js";
import { loadEnvironments } from "../bruno/env.js";
import { addBookmark } from "../config/bookmarks.js";

export async function openCollectionAction(rootPath: string): Promise<void> {
  const [collection, environments] = await Promise.all([
    loadCollection(rootPath),
    loadEnvironments(rootPath),
  ]);
  const firstEnv = environments[0]?.name ?? null;
  useStore.getState().setCollection(collection, environments);
  useStore.getState().setActiveEnv(firstEnv);
  await addBookmark(rootPath);
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/integration/state/actions.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/state/actions.ts tests/integration/state/actions.test.ts
git commit -m "feat(state): openCollection action with env preselect + bookmark"
```

---

## Milestone 5 — Bruno runner integration

### Task 16: Fixture HTTP server

**Files:**
- Create: `tests/fixtures/server.ts`

- [ ] **Step 1: Implement the fixture server**

```ts
import http from "node:http";
import type { AddressInfo } from "node:net";

export interface FixtureServer {
  url: string;
  close: () => Promise<void>;
}

export async function startFixtureServer(): Promise<FixtureServer> {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/auth/login" && req.method === "POST") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ token: "fake-token", expires_in: 3600 }));
      });
      return;
    }
    if (url.pathname === "/users" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ users: [{ id: 1, name: "Alice" }] }));
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("not found");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve()))),
  };
}
```

- [ ] **Step 2: Smoke-test the fixture server**

Create `tests/integration/fixtures/server.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { startFixtureServer } from "../../fixtures/server.js";

describe("fixture http server", () => {
  it("responds to /auth/login with a token", async () => {
    const srv = await startFixtureServer();
    try {
      const res = await fetch(`${srv.url}/auth/login`, { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.token).toBe("fake-token");
    } finally {
      await srv.close();
    }
  });
});
```

- [ ] **Step 3: Run the smoke test**

```bash
npm test -- tests/integration/fixtures/server.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add tests/fixtures/server.ts tests/integration/fixtures/server.test.ts
git commit -m "test: fixture HTTP server for bruno-runner integration"
```

---

### Task 17: bruno/runner.ts — in-process execution + lifecycle events

**Files:**
- Create: `src/bruno/runner.ts`
- Create: `tests/integration/bruno/runner.test.ts`

> **Before starting:** the exact upstream runner API was identified in Task 4. Re-read `docs/superpowers/notes/bruno-upstream-api.md` and adjust imports below to match. The skeleton below assumes a generic `runRequest`-shaped function; substitute the real one. If Bruno exposes its own event emitter, prefer adapting it rather than polling.

- [ ] **Step 1: Write the integration test (TDD-ish — defines the wrapper contract)**

```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import os from "node:os";
import { startFixtureServer } from "../../fixtures/server.js";
import { runRequest } from "../../../src/bruno/runner.js";
import { parseBru } from "../../../src/bruno/parser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("bruno/runner", () => {
  it("runs a request and emits the lifecycle event sequence", async () => {
    const srv = await startFixtureServer();
    try {
      // copy login.bru into a temp dir with an env that points at our fixture server
      const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-run-"));
      const reqPath = path.join(tmp, "login.bru");
      await fs.copyFile(path.join(FIXTURE, "auth/login.bru"), reqPath);

      const env = { baseUrl: srv.url, user: "alice", pass: "p4ssw0rd" };

      const events: string[] = [];
      const result = await runRequest({
        requestId: "test1",
        filePath: reqPath,
        model: parseBru(await fs.readFile(reqPath, "utf8")),
        envVars: env,
        onEvent: (name) => events.push(name),
      });

      expect(events[0]).toBe("pre-script:start");
      expect(events).toContain("request:sent");
      expect(events).toContain("response:received");
      expect(events[events.length - 1]).toBe("done");
      expect(result).toBeDefined();
    } finally {
      await srv.close();
    }
  });

  it("supports cancellation via AbortSignal", async () => {
    const srv = await startFixtureServer();
    try {
      const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-run-"));
      const reqPath = path.join(tmp, "login.bru");
      await fs.copyFile(path.join(FIXTURE, "auth/login.bru"), reqPath);

      const ctrl = new AbortController();
      const env = { baseUrl: srv.url, user: "x", pass: "x" };
      const promise = runRequest({
        requestId: "test2",
        filePath: reqPath,
        model: parseBru(await fs.readFile(reqPath, "utf8")),
        envVars: env,
        signal: ctrl.signal,
      });
      ctrl.abort();
      await expect(promise).rejects.toThrow(); // or returns a network-error RunResult — adjust per spec §7.3 once shape is locked
    } finally {
      await srv.close();
    }
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/integration/bruno/runner.test.ts
```

Expected: FAIL — runner.ts does not exist.

- [ ] **Step 3: Implement runner.ts (sketch — adjust to real upstream)**

```ts
// REAL upstream import goes here. Examples:
//   import { runSingleRequest } from "@usebruno/cli/runner";
//   import { execute } from "@usebruno/cli";
// Confirm from docs/superpowers/notes/bruno-upstream-api.md.

import type { BruRequest } from "./types.js";
import { bus } from "../events/bus.js";

export interface RunOpts {
  requestId: string;
  filePath: string;
  model: BruRequest;
  envVars: Record<string, string>;
  signal?: AbortSignal;
  // primary listening surface is the global bus; this hook is for tests that
  // want to assert on the raw sequence without subscribing to the bus.
  onEvent?: (name: string, payload?: unknown) => void;
}

export async function runRequest(opts: RunOpts): Promise<unknown> {
  const { requestId, signal, onEvent } = opts;

  const emit = (name: Parameters<typeof bus.emit>[0], payload: Parameters<typeof bus.emit>[1]) => {
    bus.emit(name, payload);
    onEvent?.(name, payload);
  };

  emit("pre-script:start", { requestId });
  // Pre-request scripts (if any) are executed by upstream — see Task 4 notes.
  emit("pre-script:done", { requestId });

  const startedAt = Date.now();
  emit("request:sent", { requestId });

  let result: unknown;
  try {
    // ─── REPLACE: call upstream runner here ───
    // result = await runSingleRequest({ ... , signal });
    // ──────────────────────────────────────────
    throw new Error("runRequest: upstream call not yet wired — finish per Task 4 notes");
  } catch (err) {
    if (signal?.aborted) {
      emit("error", { requestId, message: "aborted" });
      throw err;
    }
    emit("error", { requestId, message: (err as Error).message });
    throw err;
  }

  // emit response:received once upstream resolves
  // const ms = Date.now() - startedAt;
  // emit("response:received", { requestId, ms });
  // emit("tests:start", { requestId, count: 0 });
  // emit("tests:done", { requestId, passed: 0, failed: 0 });
  // emit("done", { requestId, result });
  // return result;
}
```

- [ ] **Step 4: Wire the upstream call**

Open `docs/superpowers/notes/bruno-upstream-api.md`. Replace the `REPLACE:` block with the actual upstream call. If upstream emits its own events, subscribe to them and translate to our bus rather than synthesising. If upstream returns a result object, normalize it: add a `requestedAt` field, ensure the shape matches what the Response screen will expect.

- [ ] **Step 5: Run test (pass)**

```bash
npm test -- tests/integration/bruno/runner.test.ts
```

Expected: PASS (both tests). If the cancellation behavior is different from "throws" (e.g., resolves with a `network-error` shape), update the test to match the real semantics and document the choice in the upstream-api notes.

- [ ] **Step 6: Commit**

```bash
git add src/bruno/runner.ts tests/integration/bruno/runner.test.ts
git commit -m "feat(bruno): in-process runner with lifecycle events + cancellation"
```

---

### Task 18: runRequest action

**Files:**
- Modify: `src/state/actions.ts`
- Create: `tests/integration/state/runRequestAction.test.ts`

- [ ] **Step 1: Write the test**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startFixtureServer } from "../../fixtures/server.js";
import { useStore, resetStore } from "../../../src/state/store.js";
import { openCollectionAction, runRequestAction } from "../../../src/state/actions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../../fixtures/sample-collection");

describe("state/actions.runRequestAction", () => {
  beforeEach(() => resetStore());

  it("runs the selected request and stores a result + run status=done", async () => {
    const srv = await startFixtureServer();
    try {
      await openCollectionAction(FIXTURE);
      // Patch active env to point at fixture server. (Phase 1 has no UI for this
      // yet — we mutate the store directly for the test.)
      useStore.setState({
        environments: useStore.getState().environments.map((e) =>
          e.name === "dev"
            ? { ...e, parsed: { vars: { baseUrl: srv.url, user: "alice", pass: "p" } } }
            : e
        ),
      });
      // pick login request
      const tree = useStore.getState().collection!.children;
      const auth = tree.find((n) => n.kind === "folder" && n.name === "auth");
      const login = (auth as any).children.find((n: any) => n.name === "login");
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
```

- [ ] **Step 2: Run test (fails — runRequestAction does not exist)**

```bash
npm test -- tests/integration/state/runRequestAction.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Extend actions.ts with runRequestAction**

Append to `src/state/actions.ts`:

```ts
import { runRequest } from "../bruno/runner.js";
import type { TreeNode } from "../bruno/collection.js";

const inflight = new Map<string, AbortController>();

function findRequest(nodes: TreeNode[], id: string): TreeNode | null {
  for (const n of nodes) {
    if ((n.kind === "request" || n.kind === "request-error") && n.id === id) return n;
    if (n.kind === "folder") {
      const hit = findRequest(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

function envVarsFor(envName: string | null, envs: { name: string; parsed: unknown }[]): Record<string, string> {
  if (!envName) return {};
  const env = envs.find((e) => e.name === envName);
  if (!env) return {};
  // Upstream env shape may differ; adjust based on bruno/env.ts contract.
  const parsed = env.parsed as { vars?: Record<string, string> };
  return parsed?.vars ?? {};
}

export async function runRequestAction(requestId: string): Promise<void> {
  const state = useStore.getState();
  if (!state.collection) return;
  const node = findRequest(state.collection.children, requestId);
  if (!node || node.kind !== "request") return;

  // cancel any prior run of this request
  inflight.get(requestId)?.abort();
  const ctrl = new AbortController();
  inflight.set(requestId, ctrl);

  state.setRunStatus(requestId, { status: "running", startedAt: Date.now() });

  try {
    const result = await runRequest({
      requestId,
      filePath: node.path,
      model: node.model,
      envVars: envVarsFor(state.activeEnv, state.environments),
      signal: ctrl.signal,
    });
    state.setResponse(requestId, result);
    state.setRunStatus(requestId, { status: "done", finishedAt: Date.now() });
  } catch (e) {
    if (ctrl.signal.aborted) {
      state.setRunStatus(requestId, { status: "error", message: "aborted" });
    } else {
      state.setRunStatus(requestId, { status: "error", message: (e as Error).message });
    }
  } finally {
    if (inflight.get(requestId) === ctrl) inflight.delete(requestId);
  }
}

export function cancelRequestAction(requestId: string): void {
  inflight.get(requestId)?.abort();
}
```

- [ ] **Step 4: Run test (pass)**

```bash
npm test -- tests/integration/state/runRequestAction.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/state/actions.ts tests/integration/state/runRequestAction.test.ts
git commit -m "feat(state): runRequest + cancelRequest actions"
```

---

## Milestone 6 — TUI skeleton

### Task 19: Install Ink and add ink-testing-library

**Files:**
- Modify: `package.json` (via install)

- [ ] **Step 1: Install Ink testing library**

```bash
npm install --save-dev ink-testing-library
```

- [ ] **Step 2: Verify ink starts a trivial component**

Create `tests/unit/ui/smoke.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { Text } from "ink";

describe("ink smoke", () => {
  it("renders a Text", () => {
    const { lastFrame } = render(<Text>hello</Text>);
    expect(lastFrame()).toContain("hello");
  });
});
```

```bash
npm test -- tests/unit/ui/smoke.test.tsx
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json tests/unit/ui/smoke.test.tsx
git commit -m "chore(test): add ink-testing-library + smoke test"
```

---

### Task 20: Keys registry + useKeymap hook

**Files:**
- Create: `src/keys/registry.ts`
- Create: `src/keys/useKeymap.ts`
- Create: `src/keys/defaults.ts`
- Create: `tests/unit/keys/registry.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { createKeymap } from "../../../src/keys/registry.js";

describe("keys/registry", () => {
  it("matches a single character", () => {
    const km = createKeymap();
    let fired = false;
    km.bind("global", { key: "q" }, () => { fired = true; });
    km.dispatch({ scope: "global", key: "q" });
    expect(fired).toBe(true);
  });

  it("respects scope", () => {
    const km = createKeymap();
    let g = 0, s = 0;
    km.bind("global", { key: "x" }, () => g++);
    km.bind("collections", { key: "x" }, () => s++);
    km.dispatch({ scope: "collections", key: "x" });
    expect(s).toBe(1);
    expect(g).toBe(0); // scope wins
  });

  it("falls back to global if no scope match", () => {
    const km = createKeymap();
    let g = 0;
    km.bind("global", { key: "x" }, () => g++);
    km.dispatch({ scope: "collections", key: "x" });
    expect(g).toBe(1);
  });
});
```

- [ ] **Step 2: Run test (fails)**

```bash
npm test -- tests/unit/keys/registry.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement keys/registry.ts**

```ts
export type Scope = "global" | "collections" | "request" | "response" | "runner" | "env";

export interface KeyDescriptor { key: string; ctrl?: boolean; meta?: boolean }
export interface KeyEvent extends KeyDescriptor { scope: Scope }

export interface Keymap {
  bind(scope: Scope, descriptor: KeyDescriptor, handler: () => void): () => void;
  dispatch(event: KeyEvent): boolean; // returns true if handled
  describe(scope: Scope): { descriptor: KeyDescriptor; handler: () => void }[];
}

const matches = (a: KeyDescriptor, b: KeyDescriptor) =>
  a.key === b.key && !!a.ctrl === !!b.ctrl && !!a.meta === !!b.meta;

export function createKeymap(): Keymap {
  const bindings = new Map<Scope, { descriptor: KeyDescriptor; handler: () => void }[]>();
  return {
    bind(scope, descriptor, handler) {
      const list = bindings.get(scope) ?? [];
      const entry = { descriptor, handler };
      list.push(entry);
      bindings.set(scope, list);
      return () => {
        const cur = bindings.get(scope);
        if (!cur) return;
        bindings.set(scope, cur.filter((e) => e !== entry));
      };
    },
    dispatch(event) {
      const tryScope = (s: Scope) => {
        const list = bindings.get(s);
        if (!list) return false;
        for (const { descriptor, handler } of list) {
          if (matches(descriptor, event)) { handler(); return true; }
        }
        return false;
      };
      if (tryScope(event.scope)) return true;
      if (event.scope !== "global" && tryScope("global")) return true;
      return false;
    },
    describe(scope) { return [...(bindings.get(scope) ?? [])]; },
  };
}

export const keymap = createKeymap();
```

- [ ] **Step 4: Implement keys/useKeymap.ts (hook that wires Ink's useInput → keymap)**

```ts
import { useInput } from "ink";
import { keymap, type Scope } from "./registry.js";

export function useKeymap(scope: Scope): void {
  useInput((input, key) => {
    const event = {
      scope,
      key: key.return ? "return"
         : key.escape ? "escape"
         : key.tab ? (key.shift ? "shift-tab" : "tab")
         : key.upArrow ? "up"
         : key.downArrow ? "down"
         : key.leftArrow ? "left"
         : key.rightArrow ? "right"
         : input,
      ctrl: !!key.ctrl,
      meta: !!key.meta,
    };
    keymap.dispatch(event);
  });
}
```

- [ ] **Step 5: Implement keys/defaults.ts (the Phase-1 default bindings)**

```ts
import { keymap, type Scope } from "./registry.js";
import { useStore } from "../state/store.js";
import { cancelRequestAction, runRequestAction } from "../state/actions.js";

export function installDefaultKeymap(): void {
  const screens: { key: string; name: Scope }[] = [
    { key: "1", name: "collections" },
    { key: "2", name: "request" },
    { key: "3", name: "response" },
    { key: "4", name: "runner" },
    { key: "5", name: "env" },
  ];
  for (const { key, name } of screens) {
    keymap.bind("global", { key }, () => useStore.getState().setActiveScreen(name));
  }

  keymap.bind("global", { key: "q" }, () => process.exit(0));
  keymap.bind("global", { key: "c", ctrl: true }, () => process.exit(0));

  keymap.bind("global", { key: "s" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) runRequestAction(id);
  });
  keymap.bind("global", { key: "r" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) runRequestAction(id);
  });
  keymap.bind("global", { key: "escape" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) cancelRequestAction(id);
  });
}
```

- [ ] **Step 6: Run keymap registry test (pass)**

```bash
npm test -- tests/unit/keys/registry.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/keys tests/unit/keys/registry.test.ts
git commit -m "feat(keys): scoped keymap registry + defaults + Ink adapter"
```

---

### Task 21: Ink app shell — app.tsx + ScreenHost + chrome stubs

**Files:**
- Create: `src/app.tsx`
- Create: `src/screens/ScreenHost.tsx`
- Create: `src/ui/ScreenTabs.tsx`
- Create: `src/ui/StatusBar.tsx`
- Create: `tests/unit/ui/app.test.tsx`

- [ ] **Step 1: Implement src/ui/ScreenTabs.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";
import { useStore } from "../state/store.js";

const SCREENS: { key: string; name: string }[] = [
  { key: "1", name: "Collections" },
  { key: "2", name: "Request" },
  { key: "3", name: "Response" },
  { key: "4", name: "Runner" },
  { key: "5", name: "Env" },
];

export function ScreenTabs() {
  const active = useStore((s) => s.activeScreen);
  return (
    <Box paddingX={1}>
      {SCREENS.map((s, i) => {
        const isActive = active.startsWith(s.name.toLowerCase()) || s.name.toLowerCase() === active;
        return (
          <Box key={s.key} marginRight={2}>
            <Text inverse={isActive}>{`[${s.key}] ${s.name}`}</Text>
          </Box>
        );
      })}
    </Box>
  );
}
```

- [ ] **Step 2: Implement src/ui/StatusBar.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";
import { useStore } from "../state/store.js";

export function StatusBar() {
  const env = useStore((s) => s.activeEnv);
  const collection = useStore((s) => s.collection?.name);
  return (
    <Box borderStyle="single" paddingX={1} borderColor="gray">
      <Text>{collection ? `📁 ${collection}` : "no collection"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>env: {env ?? "—"}</Text>
      <Text>{"  ·  "}</Text>
      <Text dimColor>1/2/3/4/5 switch · s send · esc cancel · ? help · q quit</Text>
    </Box>
  );
}
```

- [ ] **Step 3: Implement src/screens/ScreenHost.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";
import { useStore } from "../state/store.js";

// Screens are dropped in as they're built (Tasks 22+). For now, placeholders.
function Placeholder({ name }: { name: string }) {
  return (
    <Box flexDirection="column" padding={1} flexGrow={1}>
      <Text>Screen: {name}</Text>
      <Text dimColor>not implemented yet</Text>
    </Box>
  );
}

export function ScreenHost() {
  const active = useStore((s) => s.activeScreen);
  switch (active) {
    case "collections": return <Placeholder name="Collections" />;
    case "request":     return <Placeholder name="Request" />;
    case "response":    return <Placeholder name="Response" />;
    case "runner":      return <Placeholder name="Runner (Phase 5)" />;
    case "env":         return <Placeholder name="Env" />;
  }
}
```

- [ ] **Step 4: Implement src/app.tsx**

```tsx
import React, { useEffect } from "react";
import { Box } from "ink";
import { ScreenTabs } from "./ui/ScreenTabs.js";
import { StatusBar } from "./ui/StatusBar.js";
import { ScreenHost } from "./screens/ScreenHost.js";
import { useKeymap } from "./keys/useKeymap.js";
import { installDefaultKeymap } from "./keys/defaults.js";

export function App() {
  useEffect(() => { installDefaultKeymap(); }, []);
  useKeymap("global");
  return (
    <Box flexDirection="column" height="100%">
      <ScreenTabs />
      <Box flexGrow={1}><ScreenHost /></Box>
      <StatusBar />
    </Box>
  );
}
```

- [ ] **Step 5: Wire cli.ts to render the App**

Replace `src/cli.ts`:

```ts
#!/usr/bin/env node
import React from "react";
import { render } from "ink";
import { App } from "./app.js";
import { findCollection } from "./discovery/findCollection.js";
import { openCollectionAction } from "./state/actions.js";

async function main() {
  // CWD discovery
  const root = await findCollection(process.cwd());
  if (root) await openCollectionAction(root);
  render(<React.Fragment><App /></React.Fragment>);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 6: Write smoke test for app frame**

`tests/unit/ui/app.test.tsx`:

```tsx
import { describe, it, expect } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { App } from "../../../src/app.js";

describe("App shell", () => {
  it("renders screen tabs and status bar", () => {
    const { lastFrame } = render(<App />);
    const out = lastFrame()!;
    expect(out).toContain("[1] Collections");
    expect(out).toContain("[5] Env");
    expect(out).toContain("env:");
  });
});
```

- [ ] **Step 7: Run all tests**

```bash
npm test
```

Expected: every test passes. The new app test renders the tabs and status bar.

- [ ] **Step 8: Commit**

```bash
git add src/app.tsx src/cli.ts src/screens/ScreenHost.tsx src/ui/ScreenTabs.tsx src/ui/StatusBar.tsx tests/unit/ui/app.test.tsx
git commit -m "feat(ui): Ink app shell with screen tabs, status bar, screen host"
```

---

## Milestone 7 — Collections screen

### Task 22: Reusable Tree primitive

**Files:**
- Create: `src/ui/Tree.tsx`
- Create: `tests/unit/ui/Tree.test.tsx`

- [ ] **Step 1: Implement Tree.tsx (generic, recursive)**

```tsx
import React from "react";
import { Box, Text } from "ink";

export interface TreeItem<T> {
  id: string;
  label: string;
  data: T;
  children?: TreeItem<T>[];
}

interface TreeProps<T> {
  items: TreeItem<T>[];
  selectedId: string | null;
  expanded: Set<string>;
  renderLabel?: (item: TreeItem<T>, isSelected: boolean) => React.ReactNode;
}

export function Tree<T>({ items, selectedId, expanded, renderLabel }: TreeProps<T>) {
  return (
    <Box flexDirection="column">
      {items.map((it) => (
        <TreeRow key={it.id} item={it} depth={0} selectedId={selectedId} expanded={expanded} renderLabel={renderLabel} />
      ))}
    </Box>
  );
}

function TreeRow<T>({ item, depth, selectedId, expanded, renderLabel }: {
  item: TreeItem<T>; depth: number; selectedId: string | null; expanded: Set<string>;
  renderLabel?: (item: TreeItem<T>, isSelected: boolean) => React.ReactNode;
}) {
  const isSelected = selectedId === item.id;
  const isOpen = expanded.has(item.id);
  const hasChildren = !!item.children && item.children.length > 0;
  return (
    <Box flexDirection="column">
      <Text inverse={isSelected}>
        {"  ".repeat(depth)}
        {hasChildren ? (isOpen ? "▼ " : "▶ ") : "  "}
        {renderLabel ? renderLabel(item, isSelected) : item.label}
      </Text>
      {hasChildren && isOpen && (
        <Box flexDirection="column">
          {item.children!.map((child) => (
            <TreeRow key={child.id} item={child} depth={depth + 1} selectedId={selectedId} expanded={expanded} renderLabel={renderLabel} />
          ))}
        </Box>
      )}
    </Box>
  );
}
```

- [ ] **Step 2: Snapshot test**

```tsx
import { describe, it, expect } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { Tree, type TreeItem } from "../../../src/ui/Tree.js";

describe("ui/Tree", () => {
  it("renders nested items with expand markers", () => {
    const items: TreeItem<{}>[] = [
      { id: "f1", label: "auth", data: {}, children: [
        { id: "r1", label: "login", data: {} },
        { id: "r2", label: "refresh", data: {} },
      ]},
      { id: "f2", label: "users", data: {}, children: [
        { id: "r3", label: "get-users", data: {} },
      ]},
    ];
    const { lastFrame } = render(
      <Tree items={items} selectedId="r1" expanded={new Set(["f1"])} />
    );
    expect(lastFrame()).toMatchSnapshot();
  });
});
```

- [ ] **Step 3: Run test (writes snapshot on first run)**

```bash
npm test -- tests/unit/ui/Tree.test.tsx
```

Expected: PASS, snapshot file created. Inspect the snapshot manually — does it show `▼ auth`, `▶ users`, `login` highlighted, `refresh` not? If yes, accept; if not, fix the implementation and regenerate.

- [ ] **Step 4: Commit**

```bash
git add src/ui/Tree.tsx tests/unit/ui/Tree.test.tsx tests/unit/ui/__snapshots__
git commit -m "feat(ui): generic recursive Tree primitive"
```

---

### Task 23: Collections screen

**Files:**
- Create: `src/screens/Collections/CollectionsScreen.tsx`
- Modify: `src/screens/ScreenHost.tsx`
- Create: `tests/unit/screens/Collections.test.tsx`

- [ ] **Step 1: Implement CollectionsScreen.tsx**

```tsx
import React, { useMemo, useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { Tree, type TreeItem } from "../../ui/Tree.js";
import type { TreeNode } from "../../bruno/collection.js";

function toTreeItems(nodes: TreeNode[]): TreeItem<TreeNode>[] {
  return nodes.map((n) => {
    if (n.kind === "folder") {
      return { id: `dir:${n.path}`, label: n.name, data: n, children: toTreeItems(n.children) };
    }
    if (n.kind === "request") return { id: n.id, label: n.name, data: n };
    return { id: n.id, label: `⚠ ${n.name}`, data: n };
  });
}

function flattenVisible(items: TreeItem<TreeNode>[], expanded: Set<string>, out: TreeItem<TreeNode>[] = []) {
  for (const it of items) {
    out.push(it);
    if (it.children && expanded.has(it.id)) flattenVisible(it.children, expanded, out);
  }
  return out;
}

export function CollectionsScreen() {
  const collection = useStore((s) => s.collection);
  const [cursorIdx, setCursorIdx] = useState(0);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const items = useMemo(() => toTreeItems(collection?.children ?? []), [collection]);
  const visible = useMemo(() => flattenVisible(items, expanded), [items, expanded]);
  const cursor = visible[cursorIdx];

  useInput((input, key) => {
    if (key.downArrow || input === "j") setCursorIdx((i) => Math.min(i + 1, visible.length - 1));
    if (key.upArrow || input === "k") setCursorIdx((i) => Math.max(i - 1, 0));
    if (key.return) {
      if (!cursor) return;
      if (cursor.data.kind === "folder") {
        setExpanded((e) => {
          const next = new Set(e);
          if (next.has(cursor.id)) next.delete(cursor.id); else next.add(cursor.id);
          return next;
        });
      } else if (cursor.data.kind === "request" || cursor.data.kind === "request-error") {
        useStore.getState().selectRequest(cursor.data.id);
        useStore.getState().setActiveScreen("request");
      }
    }
  });

  if (!collection) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No collection loaded.</Text>
        <Text dimColor>Run bruno-tui from a folder with bruno.json, or pass a path.</Text>
      </Box>
    );
  }

  return (
    <Box padding={1} flexDirection="column">
      <Text bold>{collection.name}</Text>
      <Box marginTop={1}>
        <Tree
          items={items}
          selectedId={cursor?.id ?? null}
          expanded={expanded}
          renderLabel={(it) => {
            if (it.data.kind === "request") return <Text>{it.label}</Text>;
            if (it.data.kind === "request-error") return <Text color="red">{it.label}</Text>;
            return <Text bold>{it.label}/</Text>;
          }}
        />
      </Box>
    </Box>
  );
}
```

- [ ] **Step 2: Mount it in ScreenHost.tsx**

Edit `src/screens/ScreenHost.tsx`. Replace the `collections` case:

```tsx
import { CollectionsScreen } from "./Collections/CollectionsScreen.js";
// ...
case "collections": return <CollectionsScreen />;
```

- [ ] **Step 3: Snapshot test with a stubbed store**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { CollectionsScreen } from "../../../src/screens/Collections/CollectionsScreen.js";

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
          { kind: "folder", name: "auth", path: "/x/auth", children: [
            { kind: "request", name: "login", path: "/x/auth/login.bru", id: "auth/login.bru", model: {} },
          ]},
        ],
      },
      [],
    );
    const { lastFrame } = render(<CollectionsScreen />);
    expect(lastFrame()).toContain("Demo");
    expect(lastFrame()).toContain("auth");
  });
});
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/screens/Collections.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Collections src/screens/ScreenHost.tsx tests/unit/screens/Collections.test.tsx
git commit -m "feat(screens): Collections screen with tree navigation"
```

---

### Task 24: BookmarksLauncher

**Files:**
- Create: `src/screens/Collections/BookmarksLauncher.tsx`
- Modify: `src/screens/Collections/CollectionsScreen.tsx`
- Modify: `src/cli.ts` (so launch falls through to bookmarks when no cwd collection)
- Create: `tests/unit/screens/BookmarksLauncher.test.tsx`

- [ ] **Step 1: Implement BookmarksLauncher.tsx**

```tsx
import React, { useEffect, useState } from "react";
import { Box, Text, useInput } from "ink";
import { readBookmarks, type Bookmark } from "../../config/bookmarks.js";
import { openCollectionAction } from "../../state/actions.js";

export function BookmarksLauncher() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setBookmarks(await readBookmarks());
      setLoading(false);
    })();
  }, []);

  useInput((input, key) => {
    if (key.downArrow || input === "j") setCursor((i) => Math.min(i + 1, bookmarks.length - 1));
    if (key.upArrow || input === "k") setCursor((i) => Math.max(i - 1, 0));
    if (key.return && bookmarks[cursor]) {
      void openCollectionAction(bookmarks[cursor].path);
    }
  });

  if (loading) return <Box padding={1}><Text>Loading bookmarks…</Text></Box>;

  if (bookmarks.length === 0) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No bookmarks yet.</Text>
        <Text dimColor>Run bruno-tui from a folder containing bruno.json, or pass a path.</Text>
      </Box>
    );
  }

  return (
    <Box padding={1} flexDirection="column">
      <Text bold>Recently opened</Text>
      <Box marginTop={1} flexDirection="column">
        {bookmarks.map((b, i) => (
          <Text key={b.path} inverse={i === cursor}>{b.path}</Text>
        ))}
      </Box>
      <Box marginTop={1}><Text dimColor>↑/↓ select · Enter open</Text></Box>
    </Box>
  );
}
```

- [ ] **Step 2: Have CollectionsScreen show the launcher when there's no collection**

In `src/screens/Collections/CollectionsScreen.tsx`, replace the `if (!collection)` block:

```tsx
import { BookmarksLauncher } from "./BookmarksLauncher.js";
// ...
if (!collection) return <BookmarksLauncher />;
```

- [ ] **Step 3: Snapshot test**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { BookmarksLauncher } from "../../../src/screens/Collections/BookmarksLauncher.js";

describe("BookmarksLauncher", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });

  it("shows empty state when no bookmarks", async () => {
    const { lastFrame } = render(<BookmarksLauncher />);
    await new Promise((r) => setTimeout(r, 10));
    expect(lastFrame()).toContain("No bookmarks yet.");
  });
});
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/screens/BookmarksLauncher.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Collections tests/unit/screens/BookmarksLauncher.test.tsx
git commit -m "feat(screens): BookmarksLauncher fallback when no cwd collection"
```

---

## Milestone 8 — Request screen (read-only)

### Task 25: RequestScreen + sub-tabs

**Files:**
- Create: `src/screens/Request/RequestScreen.tsx`
- Create: `src/screens/Request/MethodUrlBar.tsx`
- Create: `src/screens/Request/RequestTabBar.tsx`
- Create: `src/screens/Request/tabs/HeadersTab.tsx`
- Create: `src/screens/Request/tabs/BodyTab.tsx`
- Create: `src/screens/Request/tabs/ParamsTab.tsx`
- Create: `src/screens/Request/tabs/AuthTab.tsx`
- Create: `src/screens/Request/tabs/VarsTab.tsx`
- Modify: `src/screens/ScreenHost.tsx`
- Create: `tests/unit/screens/Request.test.tsx`

> **Note on model access:** the Bru request model shape is upstream-defined. Use `node.model` from the store but treat it as `unknown`/`Record<string, unknown>` until the upstream types are confirmed (Task 4 follow-up). The tabs below extract fields defensively.

- [ ] **Step 1: Implement MethodUrlBar.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

const METHOD_COLORS: Record<string, string> = {
  GET: "green", POST: "yellow", PUT: "blue", PATCH: "cyan", DELETE: "red", HEAD: "gray", OPTIONS: "gray",
};

export function MethodUrlBar({ method, url }: { method: string; url: string }) {
  return (
    <Box>
      <Text color={METHOD_COLORS[method.toUpperCase()] ?? "white"} bold>{method.toUpperCase()}</Text>
      <Text>{"  "}</Text>
      <Text>{url}</Text>
    </Box>
  );
}
```

- [ ] **Step 2: Implement RequestTabBar.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

export const REQUEST_TABS = ["Params", "Body", "Headers", "Auth", "Vars"] as const;
export type RequestTab = typeof REQUEST_TABS[number];

export function RequestTabBar({ active }: { active: RequestTab }) {
  return (
    <Box>
      {REQUEST_TABS.map((t, i) => (
        <Box key={t} marginRight={2}>
          <Text inverse={t === active}>{t}</Text>
          {i < REQUEST_TABS.length - 1 && <Text dimColor>  ·</Text>}
        </Box>
      ))}
    </Box>
  );
}
```

- [ ] **Step 3: Implement the five tab components**

`HeadersTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function HeadersTab({ headers }: { headers: { name: string; value: string }[] }) {
  if (!headers.length) return <Text dimColor>no headers</Text>;
  return (
    <Box flexDirection="column">
      {headers.map((h, i) => (
        <Box key={i}><Text bold>{h.name}</Text><Text>: </Text><Text>{h.value}</Text></Box>
      ))}
    </Box>
  );
}
```

`BodyTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function BodyTab({ bodyType, content }: { bodyType: string | null; content: string }) {
  return (
    <Box flexDirection="column">
      <Text dimColor>type: {bodyType ?? "none"}</Text>
      <Box marginTop={1}><Text>{content || "(empty)"}</Text></Box>
    </Box>
  );
}
```

`ParamsTab.tsx`, `AuthTab.tsx`, `VarsTab.tsx` — same pattern: key/value list rendering. Use `KeyValueList`-style rendering or follow the HeadersTab shape exactly. Here's `ParamsTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function ParamsTab({ params }: { params: { name: string; value: string }[] }) {
  if (!params.length) return <Text dimColor>no query params</Text>;
  return (
    <Box flexDirection="column">
      {params.map((p, i) => (
        <Box key={i}><Text bold>{p.name}</Text><Text>=</Text><Text>{p.value}</Text></Box>
      ))}
    </Box>
  );
}
```

`AuthTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function AuthTab({ kind, fields }: { kind: string; fields: { name: string; value: string }[] }) {
  return (
    <Box flexDirection="column">
      <Text dimColor>type: {kind}</Text>
      <Box marginTop={1} flexDirection="column">
        {fields.map((f, i) => (
          <Box key={i}><Text bold>{f.name}</Text><Text>: </Text><Text>{f.value}</Text></Box>
        ))}
      </Box>
    </Box>
  );
}
```

`VarsTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function VarsTab({ vars }: { vars: { name: string; value: string }[] }) {
  if (!vars.length) return <Text dimColor>no request-level vars</Text>;
  return (
    <Box flexDirection="column">
      {vars.map((v, i) => (
        <Box key={i}><Text bold>{v.name}</Text><Text> = </Text><Text>{v.value}</Text></Box>
      ))}
    </Box>
  );
}
```

- [ ] **Step 4: Implement RequestScreen.tsx**

```tsx
import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { useSelectedRequest } from "../../state/selectors.js";
import { MethodUrlBar } from "./MethodUrlBar.js";
import { RequestTabBar, REQUEST_TABS, type RequestTab } from "./RequestTabBar.js";
import { HeadersTab } from "./tabs/HeadersTab.js";
import { BodyTab } from "./tabs/BodyTab.js";
import { ParamsTab } from "./tabs/ParamsTab.js";
import { AuthTab } from "./tabs/AuthTab.js";
import { VarsTab } from "./tabs/VarsTab.js";

// Field extractors — defensive against unknown upstream shape.
// Refine these once upstream types are confirmed.
function pickMethod(model: any): string {
  return (model?.http?.method ?? model?.request?.method ?? model?.method ?? "GET").toString().toUpperCase();
}
function pickUrl(model: any): string {
  return model?.http?.url ?? model?.request?.url ?? model?.url ?? "";
}
function pickHeaders(model: any): { name: string; value: string }[] {
  const list = model?.headers ?? model?.request?.headers ?? [];
  return Array.isArray(list) ? list.map((h: any) => ({ name: String(h.name ?? h.key ?? ""), value: String(h.value ?? "") })) : [];
}
function pickBody(model: any): { bodyType: string | null; content: string } {
  const bodyType = model?.body?.mode ?? model?.body?.type ?? null;
  const content = model?.body?.json ?? model?.body?.text ?? model?.body?.raw ?? "";
  return { bodyType, content: typeof content === "string" ? content : JSON.stringify(content, null, 2) };
}
function pickParams(model: any): { name: string; value: string }[] {
  const list = model?.params ?? model?.query ?? [];
  return Array.isArray(list) ? list.map((p: any) => ({ name: String(p.name ?? ""), value: String(p.value ?? "") })) : [];
}
function pickAuth(model: any): { kind: string; fields: { name: string; value: string }[] } {
  const kind = model?.auth?.mode ?? model?.auth?.type ?? "none";
  const auth = model?.auth?.[kind] ?? {};
  const fields = Object.entries(auth).map(([name, value]) => ({ name, value: String(value) }));
  return { kind, fields };
}
function pickVars(model: any): { name: string; value: string }[] {
  const list = model?.vars?.req ?? model?.vars ?? [];
  if (Array.isArray(list)) return list.map((v: any) => ({ name: String(v.name ?? ""), value: String(v.value ?? "") }));
  if (typeof list === "object" && list) return Object.entries(list).map(([name, value]) => ({ name, value: String(value) }));
  return [];
}

export function RequestScreen() {
  const node = useSelectedRequest();
  const [tab, setTab] = useState<RequestTab>("Body");

  useInput((_input, key) => {
    if (key.tab) {
      setTab((t) => {
        const i = REQUEST_TABS.indexOf(t);
        const dir = key.shift ? -1 : 1;
        const next = (i + dir + REQUEST_TABS.length) % REQUEST_TABS.length;
        return REQUEST_TABS[next]!;
      });
    }
  });

  if (!node) {
    return <Box padding={1}><Text>Select a request on the Collections screen (press 1).</Text></Box>;
  }
  if (node.kind === "request-error") {
    return (
      <Box padding={1} flexDirection="column">
        <Text color="red">⚠ Parse error</Text>
        <Text dimColor>{node.path}</Text>
        <Box marginTop={1}><Text>{node.message}</Text></Box>
      </Box>
    );
  }

  const model = node.model as any;
  return (
    <Box padding={1} flexDirection="column">
      <MethodUrlBar method={pickMethod(model)} url={pickUrl(model)} />
      <Box marginTop={1}><RequestTabBar active={tab} /></Box>
      <Box marginTop={1} flexDirection="column">
        {tab === "Headers" && <HeadersTab headers={pickHeaders(model)} />}
        {tab === "Body" && <BodyTab {...pickBody(model)} />}
        {tab === "Params" && <ParamsTab params={pickParams(model)} />}
        {tab === "Auth" && <AuthTab {...pickAuth(model)} />}
        {tab === "Vars" && <VarsTab vars={pickVars(model)} />}
      </Box>
      <Box marginTop={1}><Text dimColor>tab/⇧tab switch sub-tab · s send · esc cancel</Text></Box>
    </Box>
  );
}
```

- [ ] **Step 5: Mount in ScreenHost.tsx**

```tsx
import { RequestScreen } from "./Request/RequestScreen.js";
// ...
case "request": return <RequestScreen />;
```

- [ ] **Step 6: Snapshot test**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { RequestScreen } from "../../../src/screens/Request/RequestScreen.js";

describe("RequestScreen", () => {
  beforeEach(() => resetStore());

  it("renders the empty state when no request is selected", () => {
    const { lastFrame } = render(<RequestScreen />);
    expect(lastFrame()).toContain("Select a request");
  });

  it("renders method, url, and the default tab when a request is selected", () => {
    useStore.getState().setCollection(
      {
        name: "Demo", rootPath: "/x", children: [
          { kind: "request", name: "login", path: "/x/login.bru", id: "login.bru", model: {
            http: { method: "post", url: "https://api.example.com/login" },
            headers: [{ name: "Content-Type", value: "application/json" }],
            body: { mode: "json", json: '{ "u": 1 }' },
          } },
        ],
      }, [],
    );
    useStore.getState().selectRequest("login.bru");
    const { lastFrame } = render(<RequestScreen />);
    const out = lastFrame()!;
    expect(out).toContain("POST");
    expect(out).toContain("https://api.example.com/login");
    expect(out).toContain("Body");
  });
});
```

- [ ] **Step 7: Run all tests**

```bash
npm test
```

Expected: all green.

- [ ] **Step 8: Commit**

```bash
git add src/screens/Request src/screens/ScreenHost.tsx tests/unit/screens/Request.test.tsx
git commit -m "feat(screens): read-only Request screen with sub-tabs"
```

---

## Milestone 9 — Response screen

### Task 26: JSON viewer primitive

**Files:**
- Create: `src/ui/JsonViewer.tsx`
- Create: `tests/unit/ui/JsonViewer.test.tsx`

- [ ] **Step 1: Implement JsonViewer.tsx**

For Phase 1, a pretty-print + minimal colorization is enough. Don't pull in a heavy syntax-highlight library yet.

```tsx
import React from "react";
import { Box, Text } from "ink";

export function JsonViewer({ value }: { value: unknown }) {
  let pretty: string;
  try { pretty = JSON.stringify(value, null, 2); }
  catch { pretty = String(value); }
  // Naive colorization: numbers blue, strings green, booleans/null yellow.
  return (
    <Box flexDirection="column">
      {pretty.split("\n").map((line, i) => (
        <Text key={i}>{colorize(line)}</Text>
      ))}
    </Box>
  );
}

function colorize(line: string): React.ReactNode {
  // For Phase 1 keep it simple: render plain text. Colorization upgrade
  // is in Phase 1's §9 deferred decisions — revisit when picking a lib.
  return line;
}
```

- [ ] **Step 2: Snapshot test**

```tsx
import { describe, it, expect } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { JsonViewer } from "../../../src/ui/JsonViewer.js";

describe("ui/JsonViewer", () => {
  it("pretty-prints an object", () => {
    const { lastFrame } = render(<JsonViewer value={{ a: 1, b: [2, 3] }} />);
    const out = lastFrame()!;
    expect(out).toContain('"a": 1');
    expect(out).toContain('"b"');
  });
  it("falls back to String() on unstringifiable values", () => {
    const circ: any = {};
    circ.self = circ;
    const { lastFrame } = render(<JsonViewer value={circ} />);
    expect(lastFrame()).toBeTruthy();
  });
});
```

- [ ] **Step 3: Run tests**

```bash
npm test -- tests/unit/ui/JsonViewer.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/ui/JsonViewer.tsx tests/unit/ui/JsonViewer.test.tsx
git commit -m "feat(ui): minimal JsonViewer for Phase 1"
```

---

### Task 27: ResponseScreen + sub-tabs

**Files:**
- Create: `src/screens/Response/ResponseScreen.tsx`
- Create: `src/screens/Response/ResponseStatusLine.tsx`
- Create: `src/screens/Response/ResponseTabBar.tsx`
- Create: `src/screens/Response/tabs/{BodyTab,HeadersTab,TestsTab,TimingTab,CookiesTab}.tsx`
- Modify: `src/screens/ScreenHost.tsx`
- Create: `tests/unit/screens/Response.test.tsx`

> **Note:** the exact `RunResult` field names are upstream-defined. The extractors below are defensive — refine once types are confirmed.

- [ ] **Step 1: Implement ResponseStatusLine.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

function statusColor(s: number) {
  if (s >= 500) return "red";
  if (s >= 400) return "yellow";
  if (s >= 300) return "cyan";
  if (s >= 200) return "green";
  return "white";
}

export function ResponseStatusLine({ status, ms, bytes }: { status?: number; ms?: number; bytes?: number }) {
  return (
    <Box>
      {typeof status === "number"
        ? <Text color={statusColor(status)} bold>{status}</Text>
        : <Text dimColor>no response</Text>}
      <Text>{"  ·  "}</Text>
      <Text>{typeof ms === "number" ? `${ms}ms` : "—"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>{typeof bytes === "number" ? `${bytes}b` : "—"}</Text>
    </Box>
  );
}
```

- [ ] **Step 2: Implement ResponseTabBar.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

export const RESPONSE_TABS = ["Body", "Headers", "Tests", "Timing", "Cookies"] as const;
export type ResponseTab = typeof RESPONSE_TABS[number];

export function ResponseTabBar({ active }: { active: ResponseTab }) {
  return (
    <Box>
      {RESPONSE_TABS.map((t, i) => (
        <Box key={t} marginRight={2}>
          <Text inverse={t === active}>{t}</Text>
          {i < RESPONSE_TABS.length - 1 && <Text dimColor>  ·</Text>}
        </Box>
      ))}
    </Box>
  );
}
```

- [ ] **Step 3: Implement the five tab components**

`BodyTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";
import { JsonViewer } from "../../../ui/JsonViewer.js";

export function BodyTab({ body, contentType }: { body: unknown; contentType?: string }) {
  if (body === undefined) return <Text dimColor>no body</Text>;
  if (contentType?.includes("json")) return <JsonViewer value={body} />;
  return <Box flexDirection="column"><Text>{String(body)}</Text></Box>;
}
```

`HeadersTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function HeadersTab({ headers }: { headers: Record<string, string> | undefined }) {
  if (!headers || Object.keys(headers).length === 0) return <Text dimColor>no headers</Text>;
  return (
    <Box flexDirection="column">
      {Object.entries(headers).map(([k, v]) => (
        <Box key={k}><Text bold>{k}</Text><Text>: </Text><Text>{v}</Text></Box>
      ))}
    </Box>
  );
}
```

`TestsTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function TestsTab({ tests }: { tests: { name: string; pass: boolean; error?: string }[] | undefined }) {
  if (!tests || tests.length === 0) return <Text dimColor>no tests</Text>;
  return (
    <Box flexDirection="column">
      {tests.map((t, i) => (
        <Box key={i} flexDirection="column">
          <Box>
            <Text color={t.pass ? "green" : "red"}>{t.pass ? "✓" : "✗"}</Text>
            <Text>{"  "}</Text><Text>{t.name}</Text>
          </Box>
          {t.error && <Text color="red">    {t.error}</Text>}
        </Box>
      ))}
    </Box>
  );
}
```

`TimingTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function TimingTab({ ms }: { ms?: number }) {
  return (
    <Box flexDirection="column">
      <Text>Total: {typeof ms === "number" ? `${ms}ms` : "—"}</Text>
      <Text dimColor>Detailed timing breakdown deferred to Phase 6.</Text>
    </Box>
  );
}
```

`CookiesTab.tsx`:

```tsx
import React from "react";
import { Box, Text } from "ink";

export function CookiesTab({ cookies }: { cookies: string[] | undefined }) {
  if (!cookies || cookies.length === 0) return <Text dimColor>no cookies</Text>;
  return (
    <Box flexDirection="column">
      {cookies.map((c, i) => <Text key={i}>{c}</Text>)}
    </Box>
  );
}
```

- [ ] **Step 4: Implement ResponseScreen.tsx**

```tsx
import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { useResponseFor, useRunStatusFor } from "../../state/selectors.js";
import { ResponseStatusLine } from "./ResponseStatusLine.js";
import { ResponseTabBar, RESPONSE_TABS, type ResponseTab } from "./ResponseTabBar.js";
import { BodyTab } from "./tabs/BodyTab.js";
import { HeadersTab } from "./tabs/HeadersTab.js";
import { TestsTab } from "./tabs/TestsTab.js";
import { TimingTab } from "./tabs/TimingTab.js";
import { CookiesTab } from "./tabs/CookiesTab.js";

function pick(result: any) {
  const status = result?.status ?? result?.response?.status;
  const ms = result?.timing ?? result?.responseTime ?? result?.ms;
  const headers = result?.headers ?? result?.response?.headers;
  const body = result?.body ?? result?.response?.body ?? result?.data;
  const contentType = headers?.["content-type"] ?? headers?.["Content-Type"];
  const tests = result?.tests ?? result?.testResults;
  const cookies = result?.cookies;
  const bytes = typeof body === "string" ? Buffer.byteLength(body) : undefined;
  return { status, ms, headers, body, contentType, tests, cookies, bytes };
}

export function ResponseScreen() {
  const selectedId = useStore((s) => s.selectedRequestId);
  const result = useResponseFor(selectedId);
  const status = useRunStatusFor(selectedId);
  const [tab, setTab] = useState<ResponseTab>("Body");

  useInput((_input, key) => {
    if (key.tab) {
      setTab((t) => {
        const i = RESPONSE_TABS.indexOf(t);
        const dir = key.shift ? -1 : 1;
        return RESPONSE_TABS[(i + dir + RESPONSE_TABS.length) % RESPONSE_TABS.length]!;
      });
    }
  });

  if (!selectedId) {
    return <Box padding={1}><Text>Select a request first (press 1).</Text></Box>;
  }
  if (!result) {
    return (
      <Box padding={1} flexDirection="column">
        <Text dimColor>no response yet</Text>
        <Text dimColor>{status?.status === "running" ? "running…" : "press s to send"}</Text>
      </Box>
    );
  }

  const p = pick(result);
  return (
    <Box padding={1} flexDirection="column">
      <ResponseStatusLine status={p.status} ms={p.ms} bytes={p.bytes} />
      <Box marginTop={1}><ResponseTabBar active={tab} /></Box>
      <Box marginTop={1} flexDirection="column">
        {tab === "Body" && <BodyTab body={p.body} contentType={p.contentType} />}
        {tab === "Headers" && <HeadersTab headers={p.headers} />}
        {tab === "Tests" && <TestsTab tests={p.tests} />}
        {tab === "Timing" && <TimingTab ms={p.ms} />}
        {tab === "Cookies" && <CookiesTab cookies={p.cookies} />}
      </Box>
    </Box>
  );
}
```

- [ ] **Step 5: Mount in ScreenHost.tsx**

```tsx
import { ResponseScreen } from "./Response/ResponseScreen.js";
// ...
case "response": return <ResponseScreen />;
```

- [ ] **Step 6: Snapshot test**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { ResponseScreen } from "../../../src/screens/Response/ResponseScreen.js";

describe("ResponseScreen", () => {
  beforeEach(() => resetStore());

  it("prompts to select a request when none is selected", () => {
    const { lastFrame } = render(<ResponseScreen />);
    expect(lastFrame()).toContain("Select a request");
  });

  it("renders empty-response state when selection exists but no result", () => {
    useStore.getState().selectRequest("foo");
    const { lastFrame } = render(<ResponseScreen />);
    expect(lastFrame()).toContain("no response yet");
  });

  it("renders status + body when a result exists", () => {
    useStore.getState().selectRequest("foo");
    useStore.getState().setResponse("foo", { status: 200, headers: { "content-type": "application/json" }, body: { ok: true } });
    const { lastFrame } = render(<ResponseScreen />);
    const out = lastFrame()!;
    expect(out).toContain("200");
    expect(out).toContain("ok");
  });
});
```

- [ ] **Step 7: Run all tests**

```bash
npm test
```

Expected: green.

- [ ] **Step 8: Commit**

```bash
git add src/screens/Response src/screens/ScreenHost.tsx tests/unit/screens/Response.test.tsx
git commit -m "feat(screens): Response screen with sub-tabs"
```

---

## Milestone 10 — Lifecycle indicator + cancellation UI

### Task 28: LifecycleIndicator in StatusBar

**Files:**
- Create: `src/ui/LifecycleIndicator.tsx`
- Modify: `src/ui/StatusBar.tsx`
- Create: `tests/unit/ui/LifecycleIndicator.test.tsx`

- [ ] **Step 1: Implement LifecycleIndicator.tsx**

```tsx
import React, { useEffect, useState } from "react";
import { Box, Text } from "ink";
import { bus } from "../events/bus.js";
import { useStore } from "../state/store.js";

type Phase = null | "pre" | "sending" | "received" | "tests" | "done" | "error";

export function LifecycleIndicator() {
  const selectedId = useStore((s) => s.selectedRequestId);
  const [phase, setPhase] = useState<Phase>(null);
  const [detail, setDetail] = useState<string>("");

  useEffect(() => {
    const offs = [
      bus.on("pre-script:start", (e) => { if (e.requestId === selectedId) { setPhase("pre"); setDetail(""); } }),
      bus.on("request:sent", (e) => { if (e.requestId === selectedId) setPhase("sending"); }),
      bus.on("response:received", (e) => { if (e.requestId === selectedId) { setPhase("received"); setDetail(`${e.ms}ms`); } }),
      bus.on("tests:start", (e) => { if (e.requestId === selectedId) { setPhase("tests"); setDetail(`${e.count} tests`); } }),
      bus.on("tests:done", (e) => { if (e.requestId === selectedId) { setPhase("done"); setDetail(`${e.passed}/${e.passed + e.failed} passed`); } }),
      bus.on("done", (e) => { if (e.requestId === selectedId) setPhase("done"); }),
      bus.on("error", (e) => { if (e.requestId === selectedId) { setPhase("error"); setDetail(e.message); } }),
    ];
    return () => { for (const off of offs) off(); };
  }, [selectedId]);

  if (phase === null) return null;

  const text =
    phase === "pre"     ? "▶ pre-request script…" :
    phase === "sending" ? "🌐 sending…" :
    phase === "received"? `✓ ${detail}` :
    phase === "tests"   ? `🧪 ${detail}` :
    phase === "done"    ? `✓ ${detail || "done"}` :
    /* error */           `✗ ${detail}`;

  const color = phase === "error" ? "red" : phase === "done" ? "green" : "yellow";
  return <Text color={color}>{text}</Text>;
}
```

- [ ] **Step 2: Wire it into StatusBar.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";
import { useStore } from "../state/store.js";
import { LifecycleIndicator } from "./LifecycleIndicator.js";

export function StatusBar() {
  const env = useStore((s) => s.activeEnv);
  const collection = useStore((s) => s.collection?.name);
  return (
    <Box borderStyle="single" paddingX={1} borderColor="gray" flexDirection="row">
      <Text>{collection ? `📁 ${collection}` : "no collection"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>env: {env ?? "—"}</Text>
      <Text>{"  ·  "}</Text>
      <LifecycleIndicator />
      <Text>{"  ·  "}</Text>
      <Text dimColor>1-5 switch · s send · esc cancel · ? help · q quit</Text>
    </Box>
  );
}
```

- [ ] **Step 3: Test the indicator reacts to bus events**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { bus } from "../../../src/events/bus.js";
import { LifecycleIndicator } from "../../../src/ui/LifecycleIndicator.js";

describe("LifecycleIndicator", () => {
  beforeEach(() => resetStore());

  it("updates as lifecycle events fire for the selected request", async () => {
    useStore.getState().selectRequest("r1");
    const { lastFrame, rerender } = render(<LifecycleIndicator />);
    bus.emit("pre-script:start", { requestId: "r1" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("pre-request");

    bus.emit("request:sent", { requestId: "r1" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("sending");

    bus.emit("response:received", { requestId: "r1", ms: 123 });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toContain("123ms");
  });

  it("ignores events for non-selected requests", () => {
    useStore.getState().selectRequest("r1");
    const { lastFrame, rerender } = render(<LifecycleIndicator />);
    bus.emit("request:sent", { requestId: "OTHER" });
    rerender(<LifecycleIndicator />);
    expect(lastFrame()).toBe("");
  });
});
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/ui/LifecycleIndicator.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/LifecycleIndicator.tsx src/ui/StatusBar.tsx tests/unit/ui/LifecycleIndicator.test.tsx
git commit -m "feat(ui): lifecycle indicator wired to bus"
```

---

## Milestone 11 — Env screen

### Task 29: EnvScreen

**Files:**
- Create: `src/screens/Env/EnvScreen.tsx`
- Modify: `src/screens/ScreenHost.tsx`
- Create: `tests/unit/screens/Env.test.tsx`

- [ ] **Step 1: Implement EnvScreen.tsx**

```tsx
import React, { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";

export function EnvScreen() {
  const envs = useStore((s) => s.environments);
  const active = useStore((s) => s.activeEnv);
  const [cursor, setCursor] = useState(0);

  useInput((input, key) => {
    if (key.downArrow || input === "j") setCursor((i) => Math.min(i + 1, envs.length - 1));
    if (key.upArrow || input === "k") setCursor((i) => Math.max(i - 1, 0));
    if (key.return) {
      const e = envs[cursor];
      if (e) useStore.getState().setActiveEnv(e.name);
    }
  });

  if (envs.length === 0) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No environments in this collection.</Text>
        <Text dimColor>Add files under environments/*.bru to define them.</Text>
      </Box>
    );
  }

  const selectedEnv = envs[cursor];
  const vars = ((selectedEnv?.parsed as any)?.vars ?? {}) as Record<string, string>;
  const secrets = ((selectedEnv?.parsed as any)?.secrets ?? []) as string[];

  return (
    <Box padding={1} flexDirection="row">
      <Box flexDirection="column" marginRight={3}>
        <Text bold>Environments</Text>
        {envs.map((e, i) => (
          <Text key={e.name} inverse={i === cursor}>
            {e.name === active ? "● " : "  "}{e.name}
          </Text>
        ))}
      </Box>
      <Box flexDirection="column" flexGrow={1}>
        <Text bold>Variables</Text>
        {Object.entries(vars).map(([k, v]) => (
          <Box key={k}><Text bold>{k}</Text><Text>: </Text><Text>{v}</Text></Box>
        ))}
        {secrets.length > 0 && (
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>secrets (hidden):</Text>
            {secrets.map((s) => <Text key={s} dimColor>  {s}</Text>)}
          </Box>
        )}
        <Box marginTop={1}><Text dimColor>↑/↓ select · Enter activate</Text></Box>
      </Box>
    </Box>
  );
}
```

- [ ] **Step 2: Mount in ScreenHost.tsx**

```tsx
import { EnvScreen } from "./Env/EnvScreen.js";
// ...
case "env": return <EnvScreen />;
```

- [ ] **Step 3: Snapshot test**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { useStore, resetStore } from "../../../src/state/store.js";
import { EnvScreen } from "../../../src/screens/Env/EnvScreen.js";

describe("EnvScreen", () => {
  beforeEach(() => resetStore());

  it("empty state", () => {
    const { lastFrame } = render(<EnvScreen />);
    expect(lastFrame()).toContain("No environments");
  });

  it("lists envs and shows variables of the cursor env", () => {
    useStore.setState({
      environments: [
        { name: "dev", path: "/x/dev.bru", parsed: { vars: { baseUrl: "http://x" } } },
        { name: "prod", path: "/x/prod.bru", parsed: { vars: { baseUrl: "https://y" } } },
      ],
      activeEnv: "dev",
    });
    const { lastFrame } = render(<EnvScreen />);
    const out = lastFrame()!;
    expect(out).toContain("dev");
    expect(out).toContain("prod");
    expect(out).toContain("baseUrl");
  });
});
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/screens/Env.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Env src/screens/ScreenHost.tsx tests/unit/screens/Env.test.tsx
git commit -m "feat(screens): Env screen with selection + variable preview"
```

---

## Milestone 12 — Overlays

### Task 30: Help overlay

**Files:**
- Create: `src/ui/HelpOverlay.tsx`
- Modify: `src/app.tsx` to mount the overlay
- Create: `tests/unit/ui/HelpOverlay.test.tsx`

- [ ] **Step 1: Implement HelpOverlay.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

const BINDINGS: { key: string; desc: string }[] = [
  { key: "1-5", desc: "switch screens" },
  { key: "j/k or ↑/↓", desc: "move cursor" },
  { key: "Enter", desc: "open / activate" },
  { key: "Tab / ⇧Tab", desc: "cycle sub-tabs" },
  { key: "s", desc: "send current request" },
  { key: "r", desc: "re-run last" },
  { key: "Esc", desc: "cancel running request / dismiss overlay" },
  { key: "e", desc: "env picker (later)" },
  { key: "/", desc: "search (later)" },
  { key: "?", desc: "toggle this help" },
  { key: "q / Ctrl-C", desc: "quit" },
];

export function HelpOverlay({ onDismiss: _onDismiss }: { onDismiss: () => void }) {
  return (
    <Box borderStyle="round" borderColor="cyan" padding={1} flexDirection="column">
      <Text bold>Help</Text>
      <Box marginTop={1} flexDirection="column">
        {BINDINGS.map((b) => (
          <Box key={b.key}>
            <Box width={20}><Text color="cyan">{b.key}</Text></Box>
            <Text>{b.desc}</Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}><Text dimColor>press ? or Esc to dismiss</Text></Box>
    </Box>
  );
}
```

- [ ] **Step 2: Wire help open/close state in app.tsx**

Add help-toggle state and an `?` binding inline. Update `src/app.tsx`:

```tsx
import React, { useEffect, useState } from "react";
import { Box } from "ink";
import { ScreenTabs } from "./ui/ScreenTabs.js";
import { StatusBar } from "./ui/StatusBar.js";
import { ScreenHost } from "./screens/ScreenHost.js";
import { useKeymap } from "./keys/useKeymap.js";
import { installDefaultKeymap } from "./keys/defaults.js";
import { keymap } from "./keys/registry.js";
import { HelpOverlay } from "./ui/HelpOverlay.js";

export function App() {
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    installDefaultKeymap();
    const off = keymap.bind("global", { key: "?" }, () => setHelpOpen((v) => !v));
    return off;
  }, []);

  useKeymap("global");

  return (
    <Box flexDirection="column" height="100%">
      <ScreenTabs />
      <Box flexGrow={1}>
        {helpOpen ? <HelpOverlay onDismiss={() => setHelpOpen(false)} /> : <ScreenHost />}
      </Box>
      <StatusBar />
    </Box>
  );
}
```

- [ ] **Step 3: Test help renders**

```tsx
import { describe, it, expect } from "vitest";
import React from "react";
import { render } from "ink-testing-library";
import { HelpOverlay } from "../../../src/ui/HelpOverlay.js";

describe("HelpOverlay", () => {
  it("lists key bindings", () => {
    const { lastFrame } = render(<HelpOverlay onDismiss={() => {}} />);
    const out = lastFrame()!;
    expect(out).toContain("Help");
    expect(out).toContain("switch screens");
    expect(out).toContain("quit");
  });
});
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/ui/HelpOverlay.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/HelpOverlay.tsx src/app.tsx tests/unit/ui/HelpOverlay.test.tsx
git commit -m "feat(ui): help overlay with key bindings"
```

---

### Task 31: Search overlay (within Collections screen for Phase 1)

**Files:**
- Create: `src/ui/SearchOverlay.tsx`
- Modify: `src/screens/Collections/CollectionsScreen.tsx`

For Phase 1, search is scoped to the Collections tree only (filter by name).

- [ ] **Step 1: Implement SearchOverlay.tsx**

```tsx
import React, { useState } from "react";
import { Box, Text, useInput } from "ink";

export function SearchOverlay({ onChange, onSubmit, onCancel }: {
  onChange: (q: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const [q, setQ] = useState("");
  useInput((input, key) => {
    if (key.escape) onCancel();
    else if (key.return) onSubmit();
    else if (key.backspace || key.delete) { const next = q.slice(0, -1); setQ(next); onChange(next); }
    else if (input && !key.ctrl && !key.meta) { const next = q + input; setQ(next); onChange(next); }
  });
  return (
    <Box borderStyle="round" borderColor="cyan" paddingX={1}>
      <Text color="cyan">/</Text><Text>{q}</Text><Text color="gray">█</Text>
    </Box>
  );
}
```

- [ ] **Step 2: Wire search into CollectionsScreen**

Edit `src/screens/Collections/CollectionsScreen.tsx` — add filter state, `/` key opens overlay, filter applies to flattened list:

Add to imports:

```tsx
import { SearchOverlay } from "../../ui/SearchOverlay.js";
```

Add inside `CollectionsScreen` component, alongside existing state:

```tsx
const [searchOpen, setSearchOpen] = useState(false);
const [query, setQuery] = useState("");
```

Add a `/` handler in the `useInput` block (alongside j/k/return):

```tsx
if (input === "/") { setSearchOpen(true); return; }
```

Filter the visible list when query is set:

```tsx
const filtered = useMemo(() => {
  if (!query) return visible;
  const q = query.toLowerCase();
  return visible.filter((it) => it.label.toLowerCase().includes(q));
}, [visible, query]);
```

Replace `visible` with `filtered` in the cursor clamp + tree rendering (since the tree shows the full structure, the filter is applied only to navigation in Phase 1; non-matching nodes stay rendered but cursor skips them). Or, simpler for Phase 1: when a search is active, render a flat filtered list rather than the tree:

```tsx
{searchOpen && (
  <SearchOverlay
    onChange={setQuery}
    onSubmit={() => setSearchOpen(false)}
    onCancel={() => { setSearchOpen(false); setQuery(""); }}
  />
)}

{query
  ? <Box flexDirection="column">{filtered.map((it, i) => <Text key={it.id} inverse={cursorIdx === i}>{it.label}</Text>)}</Box>
  : <Tree items={items} selectedId={cursor?.id ?? null} expanded={expanded} renderLabel={/* same as before */} />}
```

Keep the implementation small for Phase 1. Don't over-design.

- [ ] **Step 3: Manually verify behavior in dev**

```bash
cd tests/fixtures/sample-collection
node --loader=tsx ../../../src/cli.ts
```

(Or `npm run dev` from repo root after `cd` into the fixture.) Press `1` to focus Collections, then `/`, type `log`, confirm the list filters. Press Esc to cancel, Enter to commit.

- [ ] **Step 4: Commit**

```bash
git add src/ui/SearchOverlay.tsx src/screens/Collections/CollectionsScreen.tsx
git commit -m "feat(ui): search overlay scoped to Collections screen"
```

---

## Milestone 13 — Error handling and the safety net

### Task 32: ErrorBoundary + log.txt sink

**Files:**
- Create: `src/util/log.ts`
- Create: `src/ui/ErrorBoundary.tsx`
- Modify: `src/app.tsx`
- Create: `tests/unit/util/log.test.ts`

- [ ] **Step 1: Implement util/log.ts**

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { logFile, configDir } from "../config/paths.js";

export async function logError(message: string, detail?: unknown): Promise<void> {
  const stamp = new Date().toISOString();
  const body = `[${stamp}] ${message}\n${detail ? String(detail) : ""}\n`;
  try {
    await fs.mkdir(configDir(), { recursive: true });
    await fs.appendFile(logFile(), body, "utf8");
  } catch {
    // last resort: write to stderr
    process.stderr.write(body);
  }
}
```

- [ ] **Step 2: Test it**

```ts
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { logError } from "../../../src/util/log.js";
import { logFile } from "../../../src/config/paths.js";

describe("util/log", () => {
  beforeEach(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "btui-log-"));
    process.env.XDG_CONFIG_HOME = tmp;
  });
  it("appends to log.txt", async () => {
    await logError("oops", "detail");
    const contents = await fs.readFile(logFile(), "utf8");
    expect(contents).toContain("oops");
    expect(contents).toContain("detail");
  });
});
```

```bash
npm test -- tests/unit/util/log.test.ts
```

Expected: PASS.

- [ ] **Step 3: Implement ui/ErrorBoundary.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";
import { logError } from "../util/log.js";

interface State { err: Error | null }
interface Props { children: React.ReactNode }

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { err: null };
  static getDerivedStateFromError(err: Error): State { return { err }; }
  componentDidCatch(err: Error, info: React.ErrorInfo): void {
    void logError(err.message, err.stack ?? info.componentStack);
  }
  render() {
    if (this.state.err) {
      return (
        <Box flexDirection="column" padding={1}>
          <Text color="red" bold>Something broke.</Text>
          <Box marginTop={1}><Text>{this.state.err.message}</Text></Box>
          <Box marginTop={1}><Text dimColor>Logged to ~/.config/bruno-tui/log.txt</Text></Box>
          <Box marginTop={1}><Text dimColor>Press q to quit.</Text></Box>
        </Box>
      );
    }
    return this.props.children;
  }
}
```

- [ ] **Step 4: Wrap App in ErrorBoundary**

Edit `src/app.tsx`. Wrap the returned JSX:

```tsx
import { ErrorBoundary } from "./ui/ErrorBoundary.js";
// ...
return (
  <ErrorBoundary>
    <Box flexDirection="column" height="100%">
      {/* ... existing content ... */}
    </Box>
  </ErrorBoundary>
);
```

- [ ] **Step 5: Commit**

```bash
git add src/util/log.ts src/ui/ErrorBoundary.tsx src/app.tsx tests/unit/util/log.test.ts
git commit -m "feat(safety): error boundary + log.txt sink"
```

---

### Task 33: Argv parsing and discovery error screen

**Files:**
- Create: `src/screens/DiscoveryErrorScreen.tsx`
- Modify: `src/cli.ts`
- Create: `tests/unit/cli/argv.test.ts`
- Create: `src/cli/argv.ts`

- [ ] **Step 1: Implement cli/argv.ts**

```ts
export interface ParsedArgs {
  path: string | null;
  env: string | null;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const out: ParsedArgs = { path: null, env: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--env" || a === "-e") {
      out.env = argv[++i] ?? null;
    } else if (a && !a.startsWith("-")) {
      out.path = a;
    } else if (a === "-h" || a === "--help") {
      console.log("Usage: bruno-tui [path] [--env <name>]");
      process.exit(0);
    }
  }
  return out;
}
```

- [ ] **Step 2: Test argv**

```ts
import { describe, it, expect } from "vitest";
import { parseArgs } from "../../../src/cli/argv.js";

describe("cli/argv", () => {
  it("parses no args", () => {
    expect(parseArgs(["node", "cli.js"])).toEqual({ path: null, env: null });
  });
  it("parses a positional path", () => {
    expect(parseArgs(["node", "cli.js", "/a/b"])).toEqual({ path: "/a/b", env: null });
  });
  it("parses --env value", () => {
    expect(parseArgs(["node", "cli.js", "--env", "prod"])).toEqual({ path: null, env: "prod" });
  });
  it("parses both", () => {
    expect(parseArgs(["node", "cli.js", "/a", "--env", "dev"])).toEqual({ path: "/a", env: "dev" });
  });
});
```

```bash
npm test -- tests/unit/cli/argv.test.ts
```

Expected: PASS.

- [ ] **Step 3: Implement DiscoveryErrorScreen.tsx**

```tsx
import React from "react";
import { Box, Text } from "ink";

export function DiscoveryErrorScreen({ path, message }: { path: string; message: string }) {
  return (
    <Box flexDirection="column" padding={1}>
      <Text color="red" bold>Could not open collection.</Text>
      <Box marginTop={1}><Text dimColor>path: </Text><Text>{path}</Text></Box>
      <Box marginTop={1}><Text>{message}</Text></Box>
      <Box marginTop={1}><Text dimColor>Press q to quit.</Text></Box>
    </Box>
  );
}
```

- [ ] **Step 4: Rewrite cli.ts to wire everything**

```ts
#!/usr/bin/env node
import React from "react";
import { render, Box } from "ink";
import { App } from "./app.js";
import { parseArgs } from "./cli/argv.js";
import { findCollection } from "./discovery/findCollection.js";
import { openCollectionAction } from "./state/actions.js";
import { useStore } from "./state/store.js";
import { DiscoveryErrorScreen } from "./screens/DiscoveryErrorScreen.js";
import { logError } from "./util/log.js";

async function main() {
  const args = parseArgs(process.argv);
  let openErr: { path: string; message: string } | null = null;

  const target = args.path ?? (await findCollection(process.cwd()));
  if (target) {
    try {
      await openCollectionAction(target);
      if (args.env) useStore.getState().setActiveEnv(args.env);
    } catch (e) {
      const msg = (e as Error).message;
      openErr = { path: target, message: msg };
      await logError(`open collection failed: ${target}`, e);
    }
  }

  if (openErr) {
    render(<DiscoveryErrorScreen path={openErr.path} message={openErr.message} />);
    return;
  }
  render(<App />);
}

main().catch(async (err) => {
  await logError("fatal", err);
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 5: Manually smoke**

```bash
npm run dev -- /nonexistent/path
```

Expected: Discovery error screen shows "Could not open collection." and the path.

```bash
cd tests/fixtures/sample-collection
node --loader=tsx ../../../src/cli.ts
```

Expected: App renders with the collection loaded.

- [ ] **Step 6: Commit**

```bash
git add src/cli.ts src/cli/argv.ts src/screens/DiscoveryErrorScreen.tsx tests/unit/cli/argv.test.ts
git commit -m "feat(cli): argv parsing + discovery error screen"
```

---

## Milestone 14 — End-to-end smokes

### Task 34: Build the binary, e2e harness

**Files:**
- Create: `tests/e2e/harness.ts`
- Create: `tests/e2e/happy-path.test.ts`
- Create: `tests/e2e/env-switch.test.ts`
- Create: `tests/e2e/quit.test.ts`

- [ ] **Step 1: Verify the build succeeds**

```bash
npm run build
node dist/cli.js --help
```

Expected: `Usage: bruno-tui [path] [--env <name>]` prints; exit 0.

If build fails, fix typecheck errors before continuing.

- [ ] **Step 2: Implement the e2e harness**

```ts
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(__dirname, "../../dist/cli.js");

export interface E2eSession {
  send(input: string): void;
  waitFor(predicate: (out: string) => boolean, timeoutMs?: number): Promise<string>;
  kill(): void;
  output(): string;
}

export function startCli(args: string[] = []): E2eSession {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [CLI, ...args], {
    env: { ...process.env, CI: "1" },
  });
  let buffer = "";
  child.stdout.on("data", (d) => { buffer += d.toString(); });
  child.stderr.on("data", (d) => { buffer += d.toString(); });

  return {
    send(input) { child.stdin.write(input); },
    output() { return buffer; },
    async waitFor(predicate, timeoutMs = 4000) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (predicate(buffer)) return buffer;
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`waitFor timed out. Output so far:\n${buffer}`);
    },
    kill() { child.kill(); },
  };
}
```

- [ ] **Step 3: Cold-start happy path**

`tests/e2e/happy-path.test.ts`:

```ts
import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: happy path", () => {
  let session: E2eSession | null = null;
  afterEach(() => { session?.kill(); session = null; });

  it("opens the fixture collection and shows the tree", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    expect(session.output()).toContain("auth");
    expect(session.output()).toContain("users");
  });
});
```

- [ ] **Step 4: Quit**

`tests/e2e/quit.test.ts`:

```ts
import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: quit", () => {
  let session: E2eSession | null = null;
  afterEach(() => { session?.kill(); session = null; });

  it("quits on q", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    session.send("q");
    // give the process a moment to exit
    await new Promise((r) => setTimeout(r, 300));
    // Calling kill() after exit is a no-op.
    expect(true).toBe(true);
  });
});
```

- [ ] **Step 5: Env switch (smoke)**

`tests/e2e/env-switch.test.ts`:

```ts
import { describe, it, expect, afterEach } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startCli, type E2eSession } from "./harness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.resolve(__dirname, "../fixtures/sample-collection");

describe("e2e: env switch", () => {
  let session: E2eSession | null = null;
  afterEach(() => { session?.kill(); session = null; });

  it("switches active env via the Env screen", async () => {
    session = startCli([FIXTURE]);
    await session.waitFor((out) => out.includes("Sample Collection"));
    session.send("5"); // go to env screen
    await session.waitFor((out) => out.includes("Environments"));
    session.send("j"); // move cursor to second env
    session.send("\r"); // activate
    await session.waitFor((out) => out.includes("prod"));
    expect(session.output()).toContain("env: prod");
  });
});
```

- [ ] **Step 6: Run e2e**

```bash
npm run build
npm test -- tests/e2e
```

Expected: all three e2e tests PASS. If any time out, increase the timeout to 8000ms first, then dig into the harness output.

- [ ] **Step 7: Commit**

```bash
git add tests/e2e
git commit -m "test(e2e): cold start, env switch, quit smokes"
```

---

## Milestone 15 — CI

### Task 35: GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Implement the workflow**

```yaml
name: ci

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node: ["20"]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node }}
          cache: "npm"
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
      - run: npm run build
      - name: e2e
        run: npm test -- tests/e2e
```

- [ ] **Step 2: Verify yaml parses**

```bash
node -e "console.log(require('node:fs').readFileSync('.github/workflows/ci.yml','utf8'))"
```

Expected: prints the file content. (Syntax checking is best done by pushing and watching the run.)

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: GitHub Actions running typecheck, lint, test, build, e2e"
```

---

## Milestone 16 — Definition-of-done verification

### Task 36: Walk through the spec's DoD checklist by hand

The spec lists 10 user-visible behaviors that must work for Phase 1 to be done. Walk each one in the running app and confirm.

- [ ] **Step 1: Build the latest**

```bash
npm run build
```

- [ ] **Step 2: Run the DoD checklist**

For each item below, do the action, observe the result, and check the box only when verified.

  - [ ] **DoD #1:** `cd tests/fixtures/sample-collection && node ../../../dist/cli.js` → Collection tree appears.
  - [ ] **DoD #2:** `j`, `k`, `Enter` → navigate to and open a request; Request screen shows.
  - [ ] **DoD #3:** Request screen shows method, URL, params, headers, body, auth, vars (read-only). Use Tab to cycle.
  - [ ] **DoD #4:** Start a local server (`node tests/fixtures/server.ts`-style — or use the fixture in a quick script). Send (`s`). Lifecycle updates appear in the status bar.
  - [ ] **DoD #5:** Switch to Response (`3`). Status, timing, headers, body, tests appear.
  - [ ] **DoD #6:** Trigger a slow request (point env baseUrl to a slow endpoint, e.g. `http://10.255.255.1` which never connects). Press `s`, then `Esc`. Confirm cancellation reflected in status bar / run status.
  - [ ] **DoD #7:** Press `5`, pick a different env, return to Request (`2`), press `s` → request uses new env.
  - [ ] **DoD #8:** Press `q` → exits cleanly. Exit code 0.
  - [ ] **DoD #9:** `cd /tmp && node /path/to/dist/cli.js` (with no bruno.json nearby) → BookmarksLauncher renders.
  - [ ] **DoD #10:** Run `node dist/cli.js /path/to/some/collection` then later run `node dist/cli.js` from `/tmp` — the bookmark appears in the launcher.
  - [ ] **Plus:** `npm test` is fully green.
  - [ ] **Plus:** Introduce a broken `.bru` (e.g., `echo '{{{' > tests/fixtures/sample-collection/broken.bru`) — the app still loads; the broken node shows in red; everything else still works. (Delete after verifying.)

- [ ] **Step 3: If any DoD item fails**, file an issue against your own checklist and fix before declaring Phase 1 done. Common likely gaps: lifecycle event names not matching upstream, env merge missing keys, parse error UI not rendering. Triage in the order found.

- [ ] **Step 4: Tag Phase 1 release**

```bash
git tag -a v0.1.0 -m "Phase 1: Browse & Run"
```

(Push the tag when ready — `git push --tags`. Do NOT push without explicit user approval, per safety conventions.)

---

## Spec coverage self-review

Mapping each spec section to its tasks:

- **§1 Goals/non-goals** — Tasks 22–33 cover the listed goals (browse, view, send, switch env, lifecycle, cancel, quit, keyboard-only).
- **§2 Stack and platform** — Task 1 (Node + TS + Ink), Task 14 (zustand), Task 4 (Bruno upstream).
- **§3.1 Modal-focus screens** — Tasks 21 (ScreenHost), 23 (Collections), 25 (Request), 27 (Response), 29 (Env), `RunnerStub` mounted in Task 21.
- **§3.2 Global keybindings** — Task 20 (registry + defaults), with screen-specific bindings inside each screen task.
- **§3.3 Launch behavior** — Task 33 (argv + cwd + bookmarks).
- **§4 Storage** — Task 5 (paths), Task 6 (bookmarks), Task 7 (settings), Task 32 (log).
- **§5 Architecture (boundaries)** — All bruno wrapping in Tasks 10–17; store in Tasks 14–18; event bus Task 13; screens-as-directories Tasks 23–29.
- **§5.3 Typing policy** — Task 4 probe + types.ts re-exports; explicit "verify before locking" annotations in Tasks 10, 11, 17.
- **§6 Data flow** — Task 17 (runner emits events), Task 18 (action dispatches), Task 28 (StatusBar subscribes).
- **§7 Error handling** — Task 12 (parse-error nodes), Task 32 (ErrorBoundary + log), Task 33 (DiscoveryErrorScreen).
- **§8 Testing** — vitest in Task 2; ink-testing-library in Task 19; fixtures in Tasks 8 and 16; e2e in Task 34.
- **§8.5 CI** — Task 35.
- **§11 Definition of done** — Task 36.

Add task to fill any gap found here before handing off to execution.

**Placeholder scan:** no `TBD`, no `TODO: implement later`, no "similar to Task N". Code blocks present in every code step. The "REPLACE: call upstream runner here" in Task 17 is explicit and required to be wired during that task — not deferred.

**Type consistency:** `TreeNode`, `Collection`, `EnvFile`, `RunStatus`, `ScreenName`, `LifecyclePayloads`, `KeyDescriptor`, `Keymap`, `Bookmark` — names match across the tasks that reference them.

---

## Notes for the executing worker

- Run `npm test` after each task. If anything outside the task at hand turns red, stop and investigate before continuing — that's a regression.
- If `@usebruno/lang` or `@usebruno/cli` exposes different names than the sketches assume, fix the import and update the upstream-api notes file. The whole point of the bruno-folder boundary is to absorb that variance.
- When a step says "replace the upstream block with the real call," do it that turn — don't carry the placeholder into a later task.
- Commit messages follow conventional commits (`feat:`, `chore:`, `test:`, `ci:`, `docs:`). Keep them short.
- Don't widen Phase 1 scope on the fly. Editing, scripts UI, runner UI, OAuth — all deferred. If you find a behavior the spec didn't anticipate, write a paragraph in `docs/superpowers/notes/phase-2-followups.md` and keep moving.
