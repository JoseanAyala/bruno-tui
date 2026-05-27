import { useStore } from "./store.js";
import { loadCollection } from "../bruno/collection.js";
import { loadEnvironments } from "../bruno/env.js";
import { addBookmark } from "../config/bookmarks.js";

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
