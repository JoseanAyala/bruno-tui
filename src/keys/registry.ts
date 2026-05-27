export type Scope = "global" | "collections" | "request" | "response" | "runner" | "env";

export interface KeyDescriptor {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
}
export interface KeyEvent extends KeyDescriptor {
  scope: Scope;
}

export interface Keymap {
  bind(scope: Scope, descriptor: KeyDescriptor, handler: () => void): () => void;
  dispatch(event: KeyEvent): boolean;
  describe(scope: Scope): { descriptor: KeyDescriptor; handler: () => void }[];
}

const matches = (a: KeyDescriptor, b: KeyDescriptor) =>
  a.key === b.key && !!a.ctrl === !!b.ctrl && !!a.meta === !!b.meta;

export function createKeymap(): Keymap {
  const bindings = new Map<Scope, { descriptor: KeyDescriptor; handler: () => void }[]>();
  return {
    bind(scope, descriptor, handler) {
      const list = bindings.get(scope) ?? [];
      const entry = { descriptor, handler };
      list.push(entry);
      bindings.set(scope, list);
      return () => {
        const cur = bindings.get(scope);
        if (!cur) return;
        bindings.set(
          scope,
          cur.filter((e) => e !== entry),
        );
      };
    },
    dispatch(event) {
      const tryScope = (s: Scope) => {
        const list = bindings.get(s);
        if (!list) return false;
        for (const { descriptor, handler } of list) {
          if (matches(descriptor, event)) {
            handler();
            return true;
          }
        }
        return false;
      };
      if (tryScope(event.scope)) return true;
      if (event.scope !== "global" && tryScope("global")) return true;
      return false;
    },
    describe(scope) {
      return [...(bindings.get(scope) ?? [])];
    },
  };
}

export const keymap = createKeymap();
