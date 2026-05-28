import { Box, Text } from "ink";
import { useStore } from "../state/store.js";
import { LifecycleIndicator } from "./LifecycleIndicator.js";

export function StatusBar() {
  const env = useStore((s) => s.activeEnv);
  const collection = useStore((s) => s.collection?.name);
  return (
    <Box borderStyle="single" paddingX={1} borderColor="gray" flexDirection="row">
      <Text>{collection ? `📁 ${collection}` : "no collection"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>env: {env ?? "—"}</Text>
      <Text>{"  ·  "}</Text>
      <LifecycleIndicator />
      <Text>{"  ·  "}</Text>
      <Text dimColor>1-5 switch · s send · esc cancel · ? help · q quit</Text>
    </Box>
  );
}
