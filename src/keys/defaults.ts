import { keymap } from "./registry.js";
import { useStore, type ScreenName } from "../state/store.js";
import { cancelRequestAction, runRequestAction } from "../state/actions.js";

export function installDefaultKeymap(): void {
  const screens: { key: string; name: ScreenName }[] = [
    { key: "1", name: "collections" },
    { key: "2", name: "request" },
    { key: "3", name: "response" },
    { key: "4", name: "runner" },
    { key: "5", name: "env" },
  ];
  for (const { key, name } of screens) {
    keymap.bind("global", { key }, () => useStore.getState().setActiveScreen(name));
  }

  keymap.bind("global", { key: "q" }, () => process.exit(0));
  keymap.bind("global", { key: "c", ctrl: true }, () => process.exit(0));

  keymap.bind("global", { key: "s" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) runRequestAction(id);
  });
  keymap.bind("global", { key: "r" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) runRequestAction(id);
  });
  keymap.bind("global", { key: "escape" }, () => {
    const id = useStore.getState().selectedRequestId;
    if (id) cancelRequestAction(id);
  });
}
