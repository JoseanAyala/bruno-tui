import fs from "node:fs/promises";
import { configFile } from "./paths.js";

export type Theme = "dark" | "light";
export interface Settings {
  theme: Theme;
}

export const defaultSettings: Settings = {
  theme: "dark",
};

export async function readSettings(): Promise<Settings> {
  try {
    const raw = await fs.readFile(configFile(), "utf8");
    const data = JSON.parse(raw);
    return { ...defaultSettings, ...(typeof data === "object" && data ? data : {}) };
  } catch {
    return { ...defaultSettings };
  }
}
