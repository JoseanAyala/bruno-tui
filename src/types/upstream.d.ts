// Upstream @usebruno/* packages that ship no type declarations.
// See docs/superpowers/notes/bruno-upstream-api.md. Typed wrappers
// live in @usebruno/filestore and @usebruno/common/runner; these
// raw entry points are accessed via probe + (later) deep imports.
declare module "@usebruno/lang";
declare module "@usebruno/cli";

// `@usebruno/requests` ships `.d.ts` files but they `import` from `axios`,
// which is a transitive dep (not hoisted into top-level node_modules under
// pnpm). Rather than adding axios as a direct dep, we declare a minimal
// surface for just the symbols runner.ts touches. Expand on demand.
declare module "@usebruno/requests" {
  // Loose shape — the real types live behind an axios import we don't have.
  // `request()` takes any axios-style config and returns a response promise.
  interface AxiosLikeInstance {
    request(config: unknown): Promise<{
      status: number;
      statusText: string;
      headers: unknown;
      data: unknown;
    }>;
  }
  export function makeAxiosInstance(customRequestConfig?: unknown): AxiosLikeInstance;
}
