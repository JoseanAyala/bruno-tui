import fs from "node:fs/promises";
import { logFile, configDir } from "../config/paths.js";

export async function logError(message: string, detail?: unknown): Promise<void> {
  const stamp = new Date().toISOString();
  const body = `[${stamp}] ${message}\n${detail ? String(detail) : ""}\n`;
  try {
    await fs.mkdir(configDir(), { recursive: true });
    await fs.appendFile(logFile(), body, "utf8");
  } catch {
    process.stderr.write(body);
  }
}
