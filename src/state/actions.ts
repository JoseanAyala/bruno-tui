import { useStore } from "./store.js";
import { loadCollection } from "../bruno/collection.js";
import { loadEnvironments } from "../bruno/env.js";
import { addBookmark } from "../config/bookmarks.js";
import { runRequest } from "../bruno/runner.js";
import type { TreeNode } from "../bruno/collection.js";

export async function openCollectionAction(rootPath: string): Promise<void> {
  const [collection, environmentsRaw] = await Promise.all([
    loadCollection(rootPath),
    loadEnvironments(rootPath),
  ]);
  const environments = [...environmentsRaw].sort((a, b) => a.name.localeCompare(b.name));
  const firstEnv = environments[0]?.name ?? null;
  useStore.getState().setCollection(collection, environments);
  useStore.getState().setActiveEnv(firstEnv);
  await addBookmark(rootPath);
}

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

function envVarsFor(
  envName: string | null,
  envs: { name: string; parsed: unknown }[],
): Record<string, string> {
  if (!envName) return {};
  const env = envs.find((e) => e.name === envName);
  if (!env) return {};
  // The actual env.parsed shape from @usebruno/filestore is { variables: Array<{ name, value, secret? }> }.
  // The test patches it to { vars: Record<string,string> } for convenience.
  // Support both:
  const parsed = env.parsed as {
    vars?: Record<string, string>;
    variables?: Array<{ name: string; value: string }>;
  };
  if (parsed?.vars) return parsed.vars;
  if (Array.isArray(parsed?.variables)) {
    const out: Record<string, string> = {};
    for (const v of parsed.variables) out[v.name] = v.value;
    return out;
  }
  return {};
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
