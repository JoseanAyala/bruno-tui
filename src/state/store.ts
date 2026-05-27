import { create } from "zustand";
import type { Collection } from "../bruno/collection.js";
import type { EnvFile } from "../bruno/env.js";

export type ScreenName = "collections" | "request" | "response" | "runner" | "env";

export type RunStatus =
  | { status: "idle" }
  | { status: "running"; startedAt: number }
  | { status: "done"; finishedAt: number }
  | { status: "error"; message: string };

export interface AppState {
  collection: Collection | null;
  environments: EnvFile[];
  activeEnv: string | null;
  activeScreen: ScreenName;
  selectedRequestId: string | null;
  responses: Record<string, unknown>;
  runs: Record<string, RunStatus>;
  setActiveScreen: (s: ScreenName) => void;
  selectRequest: (id: string | null) => void;
  setCollection: (c: Collection | null, envs: EnvFile[]) => void;
  setActiveEnv: (name: string | null) => void;
  setRunStatus: (id: string, status: RunStatus) => void;
  setResponse: (id: string, result: unknown) => void;
}

const initial = (): Omit<
  AppState,
  | "setActiveScreen"
  | "selectRequest"
  | "setCollection"
  | "setActiveEnv"
  | "setRunStatus"
  | "setResponse"
> => ({
  collection: null,
  environments: [],
  activeEnv: null,
  activeScreen: "collections",
  selectedRequestId: null,
  responses: {},
  runs: {},
});

export const useStore = create<AppState>((set) => ({
  ...initial(),
  setActiveScreen: (s) => set({ activeScreen: s }),
  selectRequest: (id) => set({ selectedRequestId: id }),
  setCollection: (c, envs) => set({ collection: c, environments: envs }),
  setActiveEnv: (name) => set({ activeEnv: name }),
  setRunStatus: (id, status) =>
    set((prev) => ({ runs: { ...prev.runs, [id]: status } })),
  setResponse: (id, result) =>
    set((prev) => ({ responses: { ...prev.responses, [id]: result } })),
}));

export function resetStore(): void {
  useStore.setState({
    ...initial(),
    setActiveScreen: useStore.getState().setActiveScreen,
    selectRequest: useStore.getState().selectRequest,
    setCollection: useStore.getState().setCollection,
    setActiveEnv: useStore.getState().setActiveEnv,
    setRunStatus: useStore.getState().setRunStatus,
    setResponse: useStore.getState().setResponse,
  });
}
