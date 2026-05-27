// ---------------------------------------------------------------------------
// bruno/runner.ts — in-process per-request orchestrator.
//
// Task 17 of the Phase 1 plan. See docs/superpowers/notes/bruno-upstream-api.md
// (Option B): rather than deep-importing the unexported `runSingleRequest` from
// `@usebruno/cli` we build our own orchestrator on top of stable upstream
// building blocks. This buys us:
//   - native AbortSignal cancellation (CLI's runner ignores signals),
//   - lifecycle events emitted at the points the TUI actually needs,
//   - a stable seam for layering on pre/post scripts later without rewriting.
//
// Upstream symbols we depend on:
//   * `makeAxiosInstance` from `@usebruno/requests` — pre-configured axios
//     instance with Bruno's defaults (timeouts, redirect handling, proxy
//     awareness). Using this instead of hand-rolling axios keeps us aligned
//     with what Bruno itself ships, and is the upstream-blessed wrapper.
//   * `BrunoItem` from `@usebruno/schema-types` (re-exported here as
//     `BruRequest`) for the parsed request shape — same model the rest of
//     bruno/ already uses.
//
// Phase 1 scope cuts (each documented in code where it lives):
//   - NO pre-request script execution. The `pre-script:start`/`pre-script:done`
//     events are still emitted as boundary markers so the TUI's event sequence
//     is uniform across phases. Hooking up `@usebruno/js`'s ScriptRuntime is a
//     later task.
//   - NO post-response test execution. The `tests:start`/`tests:done` pair is
//     emitted with count=0 for the same boundary-marker reason. The fixture's
//     `tests { ... }` block is intentionally ignored.
//   - NO OAuth, NO proxy config, NO cookie jar, NO client certs. Just the
//     plain axios instance from `makeAxiosInstance()`.
//   - NO param/path-variable interpolation beyond `{{var}}` template substitution
//     in url / header values / body string. Bruno's full var/expression engine
//     is a later task.
//
// `@usebruno/requests` and `@usebruno/js` are pinned as direct dependencies
// even though we only touch `makeAxiosInstance` today — they protect us from
// transitive churn (same rationale as @usebruno/filestore and
// @usebruno/common). Future tasks (pre-script execution, full test runtime)
// will pull more symbols from them.
// ---------------------------------------------------------------------------

import { makeAxiosInstance } from "@usebruno/requests";
import type { Requests as BrunoRequests } from "@usebruno/schema-types";
import { bus } from "../events/bus.js";
import type { BruRequest } from "./types.js";

type HttpRequest = BrunoRequests.HttpRequest;
type HttpRequestBody = BrunoRequests.HttpRequestBody;

// Local structural type for the axios response we care about. We avoid an
// `import type { AxiosResponse } from "axios"` because axios is a transitive
// dep (see src/types/upstream.d.ts for the same rationale).
interface AxiosResponseLike {
  status: number;
  statusText: string;
  headers: unknown;
  data: unknown;
}

export interface RunOpts {
  requestId: string;
  /** Absolute path to the .bru file — kept for future use (script cwd, attachments). */
  filePath: string;
  model: BruRequest;
  envVars: Record<string, string>;
  signal?: AbortSignal;
  /** Test-friendly side channel; the global `bus` is always emitted to as well. */
  onEvent?: (name: string, payload?: unknown) => void;
}

export interface PreparedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  data?: unknown;
}

export interface RunResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: unknown;
  responseTime: number;
  size: number;
}

export interface RunResult {
  requestedAt: number;
  request: PreparedRequest;
  response?: RunResponse;
  error?: { message: string };
  /** Empty in Phase 1 — see scope cuts. */
  testResults?: Array<{ description: string; status: "pass" | "fail"; error?: string }>;
  status: "pass" | "error";
}

// Cached axios instance — `makeAxiosInstance` creates a fresh one each call;
// reuse it across requests for connection pooling.
const axiosInstance = makeAxiosInstance();

export async function runRequest(opts: RunOpts): Promise<RunResult> {
  const { requestId, model, envVars, signal, onEvent } = opts;

  // Typed emit to the global bus + the optional test callback. We keep the
  // payload type loose at this boundary because `onEvent` is name-only; the
  // bus.emit call is checked against LifecyclePayloads.
  const emit = (name: keyof typeof emitters, payload: unknown): void => {
    emitters[name](payload);
    onEvent?.(name, payload);
  };

  // Pre-script lifecycle markers. No script execution in Phase 1 — see scope
  // cuts in the header comment. We emit start+done back-to-back so the TUI's
  // state machine sees the full sequence regardless of phase.
  emit("pre-script:start", { requestId });
  emit("pre-script:done", { requestId });

  const prepared = prepareRequest(model, envVars);
  const requestedAt = Date.now();
  emit("request:sent", { requestId });

  let axiosResp: AxiosResponseLike;
  try {
    const config = {
      method: prepared.method,
      url: prepared.url,
      headers: prepared.headers,
      data: prepared.data,
      signal,
      // We capture status non-throwingly: HTTP error statuses are valid
      // responses to surface to the user, not exceptions.
      validateStatus: () => true,
    };
    axiosResp = await axiosInstance.request(config);
  } catch (err) {
    const message = signal?.aborted ? "aborted" : (err as Error).message;
    emit("error", { requestId, message });
    throw err;
  }

  const responseTime = Date.now() - requestedAt;
  emit("response:received", { requestId, ms: responseTime });

  // Tests lifecycle markers. No test execution in Phase 1 — see scope cuts.
  emit("tests:start", { requestId, count: 0 });
  emit("tests:done", { requestId, passed: 0, failed: 0 });

  const result: RunResult = {
    requestedAt,
    request: prepared,
    response: {
      status: axiosResp.status,
      statusText: axiosResp.statusText,
      headers: normalizeHeaders(axiosResp.headers),
      data: axiosResp.data,
      responseTime,
      size: estimateSize(axiosResp.data),
    },
    status: "pass",
  };
  emit("done", { requestId, result });
  return result;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

// `bus.emit` is strongly typed per event key. We wrap each key into a uniform
// `(payload: unknown) => void` so the `emit` indirection above can fan out
// to both the bus and the test callback without losing type-safety on the bus
// side. Adding a new lifecycle event means adding a row both here AND in the
// LifecyclePayloads map in events/bus.ts.
const emitters = {
  "pre-script:start": (p: unknown) => bus.emit("pre-script:start", p as { requestId: string }),
  "pre-script:done": (p: unknown) => bus.emit("pre-script:done", p as { requestId: string }),
  "request:sent": (p: unknown) => bus.emit("request:sent", p as { requestId: string }),
  "response:received": (p: unknown) =>
    bus.emit("response:received", p as { requestId: string; ms: number }),
  "tests:start": (p: unknown) => bus.emit("tests:start", p as { requestId: string; count: number }),
  "tests:done": (p: unknown) =>
    bus.emit("tests:done", p as { requestId: string; passed: number; failed: number }),
  done: (p: unknown) => bus.emit("done", p as { requestId: string; result: unknown }),
  error: (p: unknown) => bus.emit("error", p as { requestId: string; message: string }),
} as const;

function prepareRequest(model: BruRequest, vars: Record<string, string>): PreparedRequest {
  // `model.request` is optional on the schema (could be a folder), and the
  // typed union is HttpRequest | GrpcRequest | WebSocketRequest. The caller
  // only invokes `runRequest` for http-request items, so we narrow here
  // rather than threading a discriminant through the type. If a non-http
  // item ever reaches us we surface a clear error instead of crashing on
  // a missing `method` field.
  const req = model.request;
  if (!req) {
    throw new Error("runRequest: model has no `request` block");
  }
  if (model.type !== "http-request" && model.type !== "graphql-request") {
    throw new Error(`runRequest: unsupported item type "${model.type}" (Phase 1: http only)`);
  }
  const httpReq = req as HttpRequest;

  const method = (httpReq.method ?? "GET").toUpperCase();
  const url = interpolate(httpReq.url ?? "", vars);

  const headers: Record<string, string> = {};
  for (const h of httpReq.headers ?? []) {
    if (h.enabled === false) continue;
    if (!h.name) continue;
    headers[h.name] = interpolate(h.value ?? "", vars);
  }

  const data = prepareBody(httpReq.body ?? null, vars);
  return { method, url, headers, data };
}

function prepareBody(body: HttpRequestBody | null, vars: Record<string, string>): unknown {
  if (!body || body.mode === "none") return undefined;
  switch (body.mode) {
    case "json": {
      // body.json is the raw JSON text from the .bru file. Interpolate first,
      // then parse so that template values like {{user}} land inside string
      // literals correctly. If parse fails we pass the raw string through —
      // axios will send it as-is with the request's Content-Type header.
      const raw = interpolate(body.json ?? "", vars);
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    }
    case "text":
      return interpolate(body.text ?? "", vars);
    case "xml":
      return interpolate(body.xml ?? "", vars);
    case "sparql":
      return interpolate(body.sparql ?? "", vars);
    case "formUrlEncoded": {
      const out: Record<string, string> = {};
      for (const kv of body.formUrlEncoded ?? []) {
        if (kv.enabled === false || !kv.name) continue;
        out[kv.name] = interpolate(kv.value ?? "", vars);
      }
      return out;
    }
    // multipartForm / graphql / file: Phase 1 scope cut — pass through unchanged.
    // The TUI will not surface these request types until a later task.
    default:
      return undefined;
  }
}

function interpolate(s: string, vars: Record<string, string>): string {
  return s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
}

function normalizeHeaders(h: AxiosResponseLike["headers"]): Record<string, string> {
  const out: Record<string, string> = {};
  // Axios returns either a plain object or an AxiosHeaders instance — both
  // are iterable via Object.entries on their serialized form.
  for (const [k, v] of Object.entries(h ?? {})) {
    if (v == null) continue;
    out[k] = Array.isArray(v) ? v.join(", ") : String(v);
  }
  return out;
}

function estimateSize(data: unknown): number {
  if (data == null) return 0;
  if (typeof data === "string") return Buffer.byteLength(data);
  if (Buffer.isBuffer(data)) return data.length;
  try {
    return Buffer.byteLength(JSON.stringify(data));
  } catch {
    return 0;
  }
}
