// Upstream @usebruno/* packages that ship no type declarations.
// See docs/superpowers/notes/bruno-upstream-api.md. Typed wrappers
// live in @usebruno/filestore and @usebruno/common/runner; these
// raw entry points are accessed via probe + (later) deep imports.
declare module "@usebruno/lang";
declare module "@usebruno/cli";
