import { useStore } from "./store.js";
import type { TreeNode } from "../bruno/collection.js";

export function useSelectedRequest(): TreeNode | null {
  return useStore((s) => {
    if (!s.collection || !s.selectedRequestId) return null;
    return findById(s.collection.children, s.selectedRequestId);
  });
}

export function useResponseFor(id: string | null): unknown {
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
