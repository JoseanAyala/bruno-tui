# Upstream `@usebruno/*` API surface (as of 2026-05-26)

Packages installed directly (versions pinned by pnpm):
- `@usebruno/lang@0.36.0`
- `@usebruno/cli@3.4.2`
- `@usebruno/filestore@0.9.0` (added as explicit dep — we import from it directly, do not rely on it being transitive)
- `@usebruno/common@0.22.0` (added as explicit dep — we import from `@usebruno/common/runner` directly)

Transitive Bruno packages pulled in via the CLI (available for import but NOT pinned by us — relying on them is risky):
- `@usebruno/converters@0.20.0`
- `@usebruno/js@0.48.0` (script/test runtimes)
- `@usebruno/requests@0.17.0` (axios setup, proxy, OAuth1, CA certs, `initializeShellEnv`)
- `@usebruno/query@0.2.2`
- `@usebruno/schema@0.26.0`

## @usebruno/lang
- Exports observed (from snapshot):
  - `bruToJsonV2` — parse a `.bru` request file string -> JSON
  - `jsonToBruV2` — inverse of above
  - `bruToEnvJsonV2` — parse a `.bru` environment file string -> JSON
  - `envJsonToBruV2` — inverse of above
  - `dotenvToJson` — parse a `.env`-format string -> `Record<string, string>` (thin wrapper around the `dotenv` package)
  - `collectionBruToJson` — parse a `collection.bru` file (collection-level meta/auth/headers/scripts)
  - `jsonToCollectionBru` — inverse
- Likely `.bru` parser entry point: **`bruToJsonV2`** (request files) and **`collectionBruToJson`** (collection.bru)
- Likely env file parser entry point: **`bruToEnvJsonV2`** for `environments/*.bru`, **`dotenvToJson`** for `.env`
- Type exports observed: **NONE.** Package has no `types`/`typings` field in `package.json` and ships no `.d.ts` files. Source is plain JS using ohm-js grammars (`v2/src/*.js`). Any TS use of these symbols will be implicitly `any` unless we declare local types — or use `@usebruno/filestore` (see below), which wraps `@usebruno/lang` and DOES ship types.

## @usebruno/cli
- Exports observed (from snapshot):
  - `run` — the only export
- Runner entry point: `run()` is **not a programmatic runner**. It is the yargs-driven CLI bootstrap (`src/index.js`): calls `initializeShellEnv()`, parses `process.argv`, dispatches to `commands/run.js` or `commands/import.js`. Calling it from our process would clobber argv handling and write to `console`.
- The real per-request runner lives at `src/runner/run-single-request.js` and is **not re-exported** from the package root:
  ```js
  const runSingleRequest = async function (
    item, collectionPath, runtimeVariables, envVariables, processEnvVars,
    brunoConfig, collectionRoot, externalSecretVariables, runtime, collection,
    runSingleRequestByPathname, globalEnvVars = {}
  ) { ... }
  ```
  Return shape (relevant fields): `{ test: { filename }, request: { method, url, headers, data }, response: { status, statusText, headers, data, url, responseTime, duration, size }, error, status: 'pass' | 'error', assertionResults, testResults, preRequestTestResults, postResponseTestResults, nextRequestName, shouldStopRunnerExecution }`.
- Lifecycle events / hooks: **None exposed via the package API.** Inside the orchestrator (`commands/run.js`) the script/test phases are driven by `@usebruno/js` (`ScriptRuntime`, `TestRuntime`, `VarsRuntime`, `AssertRuntime`). Console output is captured with `onConsoleLog` callbacks but those are internal. There is no event emitter, observable, or subscribable hook surface.
- Cancellation mechanism: **None.** No `AbortSignal` parameter, no `.cancel()` on the return value. `grep -nE "AbortSignal|abort|cancel" src/runner/* src/commands/run.js` is empty. The only timeout knob is via axios per-request config built inside `prepareRequest`.

## @usebruno/common (transitive — preferred type source for runner results)
- Subpath: `@usebruno/common/runner` (declared in `exports` map). Ships `dist/runner/index.d.ts`.
- Useful exported runtime helpers:
  - `getRunnerSummary(results)` — aggregates an array of per-request execution results into a summary.
  - `generateHtmlReport({ runnerResults, ... })`
  - `walkAndMask(node, { secretValues })` — secret redaction for response bodies/headers.
- Type aliases (all named `T_*`, exported transitively via the runtime functions' signatures): `T_RunnerResults`, `T_RunnerRequestExecutionResult`, `T_RunSummary`, `T_Request` / `T_EmptyRequest`, `T_Response` / `T_EmptyResponse` / `T_SkippedResponse`, `T_AssertionResult` (pass/fail), `T_TestResult` (pass/fail).
  - Caveat: in the source these types are declared `type` (not `export type`); they are reachable only through the parameter types of the exported functions. We may need to `Parameters<typeof getRunnerSummary>[0][number]` or write a local re-export shim.

## @usebruno/filestore (transitive — preferred parse/stringify surface)
- Ships `dist/index.d.ts` with proper named exports:
  - `parseRequest(content, options?: ParseOptions): any`
  - `parseRequestAndRedactBody(content, options?)`
  - `stringifyRequest(requestObj: BrunoItem, options?: StringifyOptions): string`
  - `parseRequestViaWorker(content, { format, filename? }): Promise<any>`
  - `stringifyRequestViaWorker(requestObj, { format }): Promise<string>`
  - `parseCollection(content, options?): any`
  - `stringifyCollection(collectionObj: BrunoCollection, brunoConfig, options?): string`
  - `parseFolder(content, options?): any`
  - `stringifyFolder(folderObj, options?): string`
  - `parseEnvironment(content, options?): any`
  - `stringifyEnvironment(envObj: BrunoEnvironment, options?): string`
  - `parseDotEnv(content): Record<string, string>`
- Type exports: `CollectionFormat = 'bru' | 'yml'`, `ParseOptions`, `StringifyOptions`, plus re-exports of `BrunoCollection`, `BrunoItem`, `BrunoEnvironment` from `@usebruno/schema-types`.
- `@usebruno/cli`'s own `commands/run.js` uses `parseDotEnv` and `parseEnvironment` from filestore directly — this is the upstream-blessed parse surface.

## Decisions for the wrapper layer
- `bruno/parser.ts` will import: `parseRequest` and (optionally) `parseFolder` from `@usebruno/filestore`. Fall back to `bruToJsonV2` / `collectionBruToJson` from `@usebruno/lang` only if filestore's wrappers prove insufficient (e.g. need raw AST). Prefer filestore so we inherit `BrunoItem` / `BrunoCollection` typings instead of `any`.
- `bruno/collection.ts` will use: `parseCollection` from `@usebruno/filestore` for the top-level `collection.bru`; walks the filesystem ourselves (the upstream CLI does this in `utils/collection.js` — `findItemInCollection`, `createCollectionJsonFromPathname`, `getCallStack` — but these are not exported, so we'll re-implement the directory walk against `BrunoCollection` / `BrunoItem` types).
- `bruno/env.ts` will use: `parseEnvironment` (for `environments/*.bru`) and `parseDotEnv` (for `.env`) from `@usebruno/filestore`. These already wrap `bruToEnvJsonV2` and `dotenvToJson` respectively.
- `bruno/runner.ts` will use: **a forked invocation of `runSingleRequest`**, imported via the deep path `@usebruno/cli/src/runner/run-single-request` (NOT re-exported, so this is a deep import — we accept the version-pinning risk and pin `@usebruno/cli` exactly). Lifecycle and cancellation must be layered on top by us:
  - Lifecycle: wrap each call site to emit our own `request-start` / `request-end` events around the async call.
  - Cancellation: pre-compute requests, check an `AbortSignal` between each, and reject the in-flight axios call by setting a `signal` on the prepared request OR by racing the promise against `abortPromise`. Since `runSingleRequest` does not accept a signal, the cleanest path is "abort between requests" + an axios-level timeout knob; true mid-request abort requires patching `prepareRequest`/`makeAxiosInstance` calls.
- Run result shape (extended with our `requestedAt`): see `bruno/types.ts` in Task 17. Base type: `T_RunnerRequestExecutionResult` from `@usebruno/common/runner`. Our extension adds `requestedAt: number` (ms epoch captured before the `runSingleRequest` await).

## Decision required before Task 17

Task 17 wires the per-request runner. The current plan is to deep-import the unexported `runSingleRequest` from `@usebruno/cli`. This is brittle and we must pick a path before Task 17 starts.

**Pick before Task 17 starts.**

### Option A: Deep-import `@usebruno/cli/src/runner/run-single-request.js` (current plan)
- Pro: Smallest amount of new code; we get the full upstream behavior (scripts, tests, assertions, vars interpolation, OAuth, axios setup) for free.
- Risks / cons:
  - Path is **not in the package `exports` map** — any minor bump can move/rename the file.
  - File is **CJS-only** (`module.exports = runSingleRequest`); requires `createRequire` or `--experimental-require-module` from our ESM project.
  - **Untyped** — no `.d.ts` for the file or its internal helpers.
  - **12-parameter undocumented signature** — every positional argument must be reverse-engineered from `commands/run.js`.
  - Function depends on many other internal helpers (`prepareRequest`, `interpolateVars`, `runtime` instance) that may also shift.
  - No `AbortSignal` support; cancellation has to be layered on between requests only.

### Option B: Reimplement using the lower-level building blocks
- Build our own per-request orchestrator using the already-exposed packages: `@usebruno/filestore` (parse), `@usebruno/requests` (axios + OAuth + proxy), `@usebruno/js` (`ScriptRuntime`, `TestRuntime`, `VarsRuntime`, `AssertRuntime`), `@usebruno/common/runner` (result types + `getRunnerSummary`).
- Pro: Stable public surfaces only; full TS types; we control cancellation (pass `AbortSignal` straight to axios) and lifecycle events natively.
- Risks / cons:
  - More code to write and maintain in our repo.
  - Must manually track upstream changes to script/test phase ordering and request preparation semantics (e.g. var interpolation order, secret masking, redirect handling).
  - Behavior parity with the official CLI is on us to keep current.

## Open follow-ups
- Confirm whether the deep import `@usebruno/cli/src/runner/run-single-request` works under Node ESM (our project is currently CJS-friendly; verify when we wire it up in Task 12). Relevant only if Option A is chosen.
- `@usebruno/common/runner` types are not `export`ed as types in the `.d.ts`. We will need `Parameters<typeof getRunnerSummary>[0][number]` (or similar `infer`-based extraction) to surface `T_RunnerRequestExecutionResult` in our public API. Alternative: file an upstream PR to mark them `export type`.
- `@usebruno/cli`'s `run` (yargs bootstrap) is useless to us; consider whether we want to keep `@usebruno/cli` as a dep at all once we no longer rely on its transitive packages (now that `@usebruno/filestore` and `@usebruno/common` are direct deps). Under Option B, `@usebruno/cli` becomes dead weight; under Option A, pinning it exactly is mandatory.
- No upstream `AbortSignal` support — track an issue/PR to add `signal` to `runSingleRequest` so we can cancel mid-flight cleanly (only matters if we stay on Option A).
