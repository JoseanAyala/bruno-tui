// Stable local aliases for upstream Bruno types.
// The ONLY place that imports @usebruno/* directly is the bruno/ folder.
// See docs/superpowers/notes/bruno-upstream-api.md for the full surface.

// `@usebruno/filestore` re-uses these types in its `.d.ts` but does NOT re-export
// them from its index. We import them directly from `@usebruno/schema-types`
// (pinned to the version filestore depends on) — see notes file.
import type { BrunoItem, BrunoCollection, BrunoEnvironment } from "@usebruno/schema-types";

export type BruRequest = BrunoItem;
export type BruCollection = BrunoCollection;
export type BruEnvironment = BrunoEnvironment;
