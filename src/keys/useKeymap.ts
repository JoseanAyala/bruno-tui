import { useInput } from "ink";
import { keymap, type Scope } from "./registry.js";

export function useKeymap(scope: Scope): void {
  useInput((input, key) => {
    const event = {
      scope,
      key: key.return
        ? "return"
        : key.escape
          ? "escape"
          : key.tab
            ? key.shift
              ? "shift-tab"
              : "tab"
            : key.upArrow
              ? "up"
              : key.downArrow
                ? "down"
                : key.leftArrow
                  ? "left"
                  : key.rightArrow
                    ? "right"
                    : input,
      ctrl: !!key.ctrl,
      meta: !!key.meta,
    };
    keymap.dispatch(event);
  });
}
