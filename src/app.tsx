import { useEffect, useState } from "react";
import { Box } from "ink";
import { ScreenTabs } from "./ui/ScreenTabs.js";
import { StatusBar } from "./ui/StatusBar.js";
import { ScreenHost } from "./screens/ScreenHost.js";
import { useKeymap } from "./keys/useKeymap.js";
import { installDefaultKeymap } from "./keys/defaults.js";
import { keymap } from "./keys/registry.js";
import { HelpOverlay } from "./ui/HelpOverlay.js";
import { ErrorBoundary } from "./ui/ErrorBoundary.js";

export function App() {
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    installDefaultKeymap();
    const off = keymap.bind("global", { key: "?" }, () => setHelpOpen((v) => !v));
    return off;
  }, []);

  useKeymap("global");

  return (
    <ErrorBoundary>
      <Box flexDirection="column" height="100%">
        <ScreenTabs />
        <Box flexGrow={1}>
          {helpOpen ? <HelpOverlay onDismiss={() => setHelpOpen(false)} /> : <ScreenHost />}
        </Box>
        <StatusBar />
      </Box>
    </ErrorBoundary>
  );
}
