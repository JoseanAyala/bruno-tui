# Bruno TUI — Phase 1 Design (Browse & Run)

**Status:** Draft for review
**Date:** 2026-05-26
**Scope:** First shippable cut of `bruno-tui` — read-only browsing of Bruno collections + in-process request execution. Not editing, not scripts UI, not runner UI, not OAuth2.
**Project goal (long-term):** Feature parity with the Bruno desktop app, delivered as a keyboard-first TUI.

---

## 1. Goals and non-goals

### Goals (Phase 1)

- Discover a Bruno collection (cwd-relative + bookmarks), open it, browse its tree.
- Display request details (method, URL, params, headers, body, auth, vars) read-only.
- Send a request and view the response (status, headers, body, tests, timing, cookies).
- Switch active environment.
- Stream Bruno's lifecycle live (pre-script → sending → response → tests) to the status bar.
- Cancel an in-flight request cleanly.
- Quit, restart, no surprises.
- Keyboard-only operation. Mouse is not required at any step.

### Non-goals (Phase 1 — deferred to later phases)

- Editing requests or environments (Phase 2)
- Full env management UI: create / delete / secrets editor (Phase 3)
- Script editing, test editing, JS REPL (Phase 4)
- Collection runner UI (Phase 5)
- OAuth2 device flow, AWS Sig wizard, cookie-jar UI, code generators (Phase 6)
- Persistent response history beyond the running session

---

## 2. Stack and platform

- **Runtime:** Node.js ≥ 20.
- **UI:** [Ink](https://github.com/vadimdemedes/ink) (React for terminals) + TypeScript.
- **State:** [zustand](https://github.com/pmndrs/zustand) — small store, selector subscriptions, works outside React (needed so non-React event handlers can dispatch).
- **Bruno integration:** in-process via `@usebruno/cli`, `@usebruno/lang`, and Bruno's runner package. **No subprocess.** This is what enables zero-cold-start execution, live lifecycle events, clean cancellation, and the future REPL.
- **Distribution (later milestone):** publish to npm as `bruno-tui`; provide a Homebrew tap formula that installs the npm package globally.

### Why in-process Bruno

Subprocess `bru run` pays ~150–300ms of Node startup per invocation, only delivers final JSON, and offers no inspection or cancellation hooks. In-process integration gives:

- Live lifecycle events streamed into the status bar.
- Instant re-run on keystroke (no cold start).
- Clean `AbortController` cancellation.
- Access to Bruno's JS sandbox for the later REPL (Phase 4).
- Tracks Bruno's upstream evolution via `npm update` rather than chasing a redeclared parser.

The cost is a Node runtime requirement on user machines. Acceptable for this audience.

---

## 3. Top-level UX model

### 3.1 Modal-focus screens (k9s / lazygit pattern)

One screen visible at a time. Number keys switch screens. Maximizes per-pane real estate and gives a clean keyboard model.

| Key | Screen | Phase 1 state |
|-----|--------|---------------|
| `1` | Collections | Functional |
| `2` | Request     | Functional (read-only) |
| `3` | Response    | Functional |
| `4` | Runner      | Stub — shows "Phase 5" |
| `5` | Env         | Functional (read-only env switching) |

### 3.2 Global keybindings (Phase 1)

| Key | Action |
|-----|--------|
| `1`–`5` | Switch active screen |
| `j` / `↓` | Move cursor down |
| `k` / `↑` | Move cursor up |
| `Enter` | Activate (open request from tree; send from Request screen) |
| `s` | Send / re-run current request |
| `r` | Re-run last (alias) |
| `Esc` | Cancel in-flight request / dismiss overlay |
| `Tab` / `Shift-Tab` | Cycle sub-tabs within current screen |
| `e` | Open env-picker overlay |
| `/` | Open search overlay (within current screen) |
| `?` | Open help overlay |
| `q` or `Ctrl-C` | Quit |

Keybindings live in a registry (`src/keys/`) so future phases can introduce per-screen bindings and user overrides without scattering input handling.

### 3.3 Launch behavior

1. `bruno-tui` (no args) → walk upward from CWD looking for `bruno.json`. If found, open it. Otherwise show the **Bookmarks launcher** (Collections screen variant listing recently-opened collections).
2. `bruno-tui <path>` → open that collection. Add to bookmarks.
3. `bruno-tui --env <name>` → preselect that environment after open.

---

## 4. Storage

- `~/.config/bruno-tui/bookmarks.json` — list of recently-opened collection paths (most-recent-first; capped at 32).
- `~/.config/bruno-tui/config.json` — app settings (theme, future keymap overrides). Optional file; defaults if absent.
- `~/.config/bruno-tui/log.txt` — runtime error log; appended to.
- **No persistent response history in Phase 1.** Responses live in-memory only.

Paths resolve via an XDG-style helper (`config/paths.ts`), honoring `$XDG_CONFIG_HOME` if set.

---

## 5. Architecture

### 5.1 Locked boundaries

These are commitments that survive into the codebase. Everything else may evolve as it's written.

- **`src/bruno/` is the only place that imports `@usebruno/*`.** Insulates the rest of the app from upstream API churn.
- **A single zustand store** is the source of truth for app state. Screens read via selectors and dispatch via actions; they do not hold long-lived local state.
- **A single typed event bus** carries Bruno's lifecycle events into the UI. Runner code emits; UI hooks subscribe.
- **Screens are directories**, not single files. Each screen's entry component composes — it does not implement — its sub-parts.
- **Soft file-size cap of ~200 lines.** When a file outgrows that, split.
- **Hooks for shared logic** so screens stay declarative and composable.

### 5.2 Starting sketch (not a contract)

```
src/
├── cli.ts                      # argv → app
├── app.tsx                     # providers + screen router
│
├── config/                     # paths, bookmarks, settings
├── discovery/                  # find collection (cwd walk), open collection
├── bruno/                      # @usebruno/* lives here only
├── state/                      # zustand store + actions + selectors
├── events/                     # typed lifecycle bus
├── hooks/                      # reusable React hooks
│
├── screens/
│   ├── ScreenHost.tsx
│   ├── Collections/
│   ├── Request/
│   ├── Response/
│   ├── Runner/                 # stub
│   └── Env/
│
├── ui/                         # primitives + chrome + viewers + overlays
└── keys/                       # registry + hook
```

Sub-component breakdowns inside each screen and inside `ui/` are intentionally not enumerated here. They emerge from the implementation — pre-creating empty folders for hypothetical files invites either over-engineering or rework.

### 5.3 Typing policy

- `bruno/types.ts` is a **re-export module**. It pulls types from `@usebruno/lang`, `@usebruno/cli`, and the relevant runner package, and re-exports them under stable local names. If upstream renames or moves a type, only this file changes.
- **Local type declarations are reserved for app-domain concepts** Bruno does not model: UI state shape, our error taxonomy, bookmark records, config shape.
- **Where we extend an upstream shape** (e.g., adding our own metadata to a run result), we compose rather than redeclare: `type RunResult = BrunoRunResult & { requestedAt: number }`.
- **Verification before locking:** any type sketched in this spec without first having read the upstream `.d.ts` is annotated *"reuse from `@usebruno/*` — verify before locking"*. The implementation plan calls these out for confirmation at the top of the work.

---

## 6. Data flow

### 6.1 Request execution

```
User presses Enter / s on Request screen
        │
        ▼
state.actions.runRequest(requestId)
        │
        ▼
bruno/runner.ts: runRequest(requestModel, env, signal)   ← in-process
        │
        ├── emits typed events on events/bus:
        │     'pre-script:start'   → StatusBar: "▶ pre-request script…"
        │     'pre-script:done'
        │     'request:sent'       → StatusBar: "🌐 sending…"
        │     'response:received'  → StatusBar: shows ms
        │     'tests:start'        → StatusBar: "🧪 running N tests…"
        │     'tests:done'         → StatusBar: "✓ all passed" / "✗ N failed"
        │     'done' { result }    → terminal event
        │     'error' { err }      → terminal event (rare; see §7)
        │
        ▼
state.actions: store result under store.responses[requestId]
        │
        ▼
Response screen re-renders via selector subscription
```

### 6.2 Properties

- **No polling.** `useRunnerLifecycle()` subscribes once; events push.
- **Cancellable.** `bruno/runner.ts` exposes a cancellation hook to the action layer; `Esc` dispatches `cancelRequest(id)`, which invokes that hook. The concrete mechanism (an `AbortSignal` we pass in, a stop function we receive back, or a different shape) is verified against Bruno's actual runner API at the start of implementation — see §9.
- **One run per request at a time.** Pressing send while running cancels the previous run for that request. (Configurable later; not exposed in Phase 1.)
- **Concurrent across distinct requests.** Run state is keyed by `requestId`; multiple requests can be in flight simultaneously.
- **Pure result objects.** `RunResult` (Bruno's shape, possibly extended) is the only thing the Response screen reads — no live Bruno coupling beyond `bruno/runner.ts`.

### 6.3 Read-side flows

- **App start →** discovery walks upward from CWD for `bruno.json`. If found, `bruno/collection.ts` loads it and emits a tree model into the store. Otherwise `BookmarksLauncher` renders.
- **Collection screen navigation →** local cursor state in the tree; on `Enter`, dispatch `selectRequest(id)` → store updates → screens 2 and 3 reactively show that request's data and last response.
- **Env screen →** env files parsed once at collection load; selecting one dispatches `setActiveEnv(name)`. Next `runRequest` uses it.

---

## 7. Error handling

### 7.1 Principle

**Run-time results are not errors.** A `500` response, a network timeout, a failing test assertion — these are *successful runs with unhappy outcomes* and flow through `RunResult`. Errors are reserved for "we couldn't even attempt the operation."

### 7.2 App error taxonomy (our declaration — not from Bruno)

```ts
type AppError =
  | { kind: 'discovery'; path: string; cause: unknown }
  | { kind: 'parse'; file: string; line?: number; message: string }
  | { kind: 'config'; message: string }
  | { kind: 'runtime'; message: string; stack?: string }
```

### 7.3 Run-result shape (reuse from `@usebruno/*` — verify before locking)

Conceptually:

- `kind: 'http'` — got an HTTP response, regardless of status code. Carries status, headers, body, timing, tests.
- `kind: 'network-error'` — never got an HTTP response. Carries phase (`dns | connect | tls | timeout | aborted`) and a message.
- `kind: 'script-error'` — a pre-request, post-response, or test script threw. Carries phase, message, stack.

The exact discriminator and field names align with what Bruno's runner already provides; we extend rather than redeclare.

### 7.4 Surfaces

| Bucket | Where it renders | Recoverable? |
|--------|------------------|--------------|
| `discovery` at startup | Full-screen `ErrorScreen`; offers BookmarksLauncher | Yes |
| `parse` for one `.bru` | Tree node renders as "⚠ parse error"; selecting it shows the message + offending line on the Request screen | Yes — fix file, app re-reads on focus |
| `parse` for `bruno.json` | Treated like `discovery` — collection unusable | Yes |
| `config` | Toast on startup; fall back to defaults | Yes |
| `runtime` (unexpected) | StatusBar shows red error; full detail in a `?`-accessible last-error overlay | Logged; app continues |
| `RunResult.network-error` | Response screen renders phase + message in red | Yes — `r` retries |
| `RunResult.script-error` | Response screen "Tests" tab shows the script error + stack | Yes |

### 7.5 Safety net

- A top-level `<ErrorBoundary>` in `app.tsx` catches anything the layered handling misses, renders the `runtime` overlay, and writes to `~/.config/bruno-tui/log.txt`. The app does not crash on user-visible errors.
- One bad `.bru` file does not break the collection. Errors are isolated to the offending node.
- No auto-retries. The user retries via `r` if they want to.

---

## 8. Testing

### 8.1 Tooling

- `vitest` — runner + assertions. Native TS, fast.
- `ink-testing-library` — render screens, capture frames, drive input.
- `tests/fixtures/sample-collection/` — a real Bruno collection on disk (bruno.json, a folder, 2-3 `.bru` files, 1-2 environments).
- `tests/fixtures/server.ts` — tiny `http.createServer`-based local HTTP server for deterministic network responses.

### 8.2 Layers

1. **Unit (fast, isolated)** — pure modules: discovery, config, selectors, util. Plain function tests. Use real temp dirs (`os.tmpdir()`) over fs mocks where practical.
2. **Bruno-integration** — exercises `bruno/parser`, `bruno/collection`, `bruno/env`, `bruno/runner` against the fixture collection and fixture HTTP server. Asserts parsed tree shape, lifecycle event order, `RunResult` correctness.
3. **Screen / component** — `ink-testing-library` renders each screen with a stubbed store in known states (`loading`, `loaded`, `empty`, `error`). Asserts on text + input handling. Golden snapshot per state; reviewed manually on change.
4. **End-to-end smoke** — spawn the built CLI against the fixture collection in a temp dir, drive via stdin, assert on key frames. **Three tests, not thirty:** cold-start happy path, env switch + send, quit.

### 8.3 TDD policy

- **TDD-first** where the shape is clear and the test is fast: parsers, selectors, key registry, discovery walker.
- **Implement-then-snapshot** for Ink screens. Don't TDD pixel-perfect terminal frames.
- Trust `@usebruno/*` to handle HTTP, scripts, and auth correctly — we test the seams, not their internals.

### 8.4 Out of scope for Phase 1 tests

- Editing flows (Phase 2)
- Script-error UI paths beyond basic render (Phase 4)
- Runner UI (Phase 5)
- OAuth2 flows (Phase 6)

### 8.5 CI

GitHub Actions runs `vitest run` plus the three e2e smokes on push and PR. No coverage threshold gate — coverage is information, not a barrier.

---

## 9. Open questions deferred to implementation

These are intentionally not decided here; they are decided when the relevant code is written:

- Exact sub-component breakdowns within each screen directory.
- Whether `ui/chrome/` and `ui/layout/` stay separate or merge.
- Exact upstream type names and import paths from `@usebruno/*` — verified at the start of implementation.
- Exact cancellation API on Bruno's runner (AbortSignal vs stop-function vs other) — verified at the start of implementation.
- Whether StatusBar warrants its own folder yet.
- Specific JSON pretty-printer / highlighter (`cli-highlight`, `chalk-based`, or a small hand-rolled one).
- Tree rendering specifics (collapse persistence, lazy vs eager expansion).

---

## 10. Future-phase preview

For shared context. Each phase will get its own brainstorm → spec → plan cycle.

- **Phase 2 — Edit & Save:** make the Request screen editable; round-trip `.bru` files via `@usebruno/lang`; undo/redo; save indicator.
- **Phase 3 — Environments & Variables:** full env CRUD on screen 5, secrets handling, live variable inspector.
- **Phase 4 — Scripts, Tests, REPL:** pre-request / post-response script editing; live test results pane; the scratch JS console against Bruno's sandbox.
- **Phase 5 — Runner:** screen 4 — folder / collection runner with per-request pass/fail, summary, drill-in.
- **Phase 6 — Auth flows & polish:** OAuth2 (device-code flow — no embedded webview), AWS Sig wizard, cookie-jar UI, code generators, persistent history.

---

## 11. Definition of done for Phase 1

A user can:

1. Run `bruno-tui` in a directory that contains (or is below) a `bruno.json`, and see their collection tree.
2. Navigate the tree with `j/k` and `Enter` into a request.
3. See the request's method, URL, params, headers, body, auth, and vars on screen 2 (read-only).
4. Press `s` and see lifecycle updates in the status bar in real time.
5. See the response on screen 3 with status, timing, headers, body, and any test results.
6. Press `Esc` mid-run and have the request cancel cleanly.
7. Open screen 5, switch to a different environment, return to screen 2, send again, and see the new environment applied.
8. Press `q` and exit cleanly.
9. Run `bruno-tui` with no `bruno.json` nearby and get the BookmarksLauncher.
10. Run `bruno-tui /path/to/collection` and have that path remembered for next time.

Plus: vitest suite is green; the three e2e smokes are green; no crashes from a malformed `.bru` file in the collection (it shows as an error node and the rest of the collection still works).
