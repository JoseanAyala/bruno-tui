import { useEffect } from "react";
import { Box } from "ink";
import { ScreenTabs } from "./ui/ScreenTabs.js";
import { StatusBar } from "./ui/StatusBar.js";
import { ScreenHost } from "./screens/ScreenHost.js";
import { useKeymap } from "./keys/useKeymap.js";
import { installDefaultKeymap } from "./keys/defaults.js";

export function App() {
  useEffect(() => {
    installDefaultKeymap();
  }, []);
  useKeymap("global");
  return (
    <Box flexDirection="column" height="100%">
      <ScreenTabs />
      <Box flexGrow={1}>
        <ScreenHost />
      </Box>
      <StatusBar />
    </Box>
  );
}
