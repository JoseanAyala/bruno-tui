import { parseRequest } from "@usebruno/filestore";
import type { BruRequest } from "./types.js";

// parseRequest's return type from filestore is `any` (the .d.ts doesn't refine it).
// We cast to BruRequest = BrunoItem since that is the documented payload shape.
// Default format in filestore is "yml"; we always want the canonical .bru grammar.
export function parseBru(raw: string): BruRequest {
  return parseRequest(raw, { format: "bru" }) as BruRequest;
}
