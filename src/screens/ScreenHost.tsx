import { Box, Text } from "ink";
import { useStore } from "../state/store.js";
import { CollectionsScreen } from "./Collections/CollectionsScreen.js";
import { EnvScreen } from "./Env/EnvScreen.js";
import { RequestScreen } from "./Request/RequestScreen.js";
import { ResponseScreen } from "./Response/ResponseScreen.js";

function Placeholder({ name }: { name: string }) {
  return (
    <Box flexDirection="column" padding={1} flexGrow={1}>
      <Text>Screen: {name}</Text>
      <Text dimColor>not implemented yet</Text>
    </Box>
  );
}

export function ScreenHost() {
  const active = useStore((s) => s.activeScreen);
  switch (active) {
    case "collections":
      return <CollectionsScreen />;
    case "request":
      return <RequestScreen />;
    case "response":
      return <ResponseScreen />;
    case "runner":
      return <Placeholder name="Runner (Phase 5)" />;
    case "env":
      return <EnvScreen />;
    default:
      return null;
  }
}
