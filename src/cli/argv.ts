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
    } else if (a === "-h" || a === "--help") {
      console.log("Usage: bruno-tui [path] [--env <name>]");
      process.exit(0);
    } else if (a && !a.startsWith("-")) {
      out.path = a;
    }
  }
  return out;
}
