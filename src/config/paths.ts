import os from "node:os";
import path from "node:path";

export function configDir(): string {
  const xdg = process.env.XDG_CONFIG_HOME;
  const base = xdg && xdg.length > 0 ? xdg : path.join(os.homedir(), ".config");
  return path.join(base, "bruno-tui");
}

export function bookmarksFile(): string {
  return path.join(configDir(), "bookmarks.json");
}
export function configFile(): string {
  return path.join(configDir(), "config.json");
}
export function logFile(): string {
  return path.join(configDir(), "log.txt");
}
