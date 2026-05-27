export type LifecyclePayloads = {
  "pre-script:start":    { requestId: string };
  "pre-script:done":     { requestId: string };
  "request:sent":        { requestId: string };
  "response:received":   { requestId: string; ms: number };
  "tests:start":         { requestId: string; count: number };
  "tests:done":          { requestId: string; passed: number; failed: number };
  "done":                { requestId: string; result: unknown };
  "error":               { requestId: string; message: string };
};

type EventKey = keyof LifecyclePayloads;
type Handler<K extends EventKey> = (payload: LifecyclePayloads[K]) => void;

export interface Bus {
  on<K extends EventKey>(key: K, handler: Handler<K>): () => void;
  emit<K extends EventKey>(key: K, payload: LifecyclePayloads[K]): void;
}

export function createBus(): Bus {
  const listeners = new Map<EventKey, Set<(p: unknown) => void>>();
  return {
    on(key, handler) {
      let set = listeners.get(key);
      if (!set) { set = new Set(); listeners.set(key, set); }
      const fn = handler as (p: unknown) => void;
      set.add(fn);
      return () => set!.delete(fn);
    },
    emit(key, payload) {
      const set = listeners.get(key);
      if (!set) return;
      for (const fn of set) {
        try { fn(payload); } catch { /* swallow per spec — listeners must not break each other */ }
      }
    },
  };
}

export const bus: Bus = createBus();
