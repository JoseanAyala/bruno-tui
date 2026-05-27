import { Box, Text } from "ink";
import { useStore } from "../state/store.js";

export function StatusBar() {
  const env = useStore((s) => s.activeEnv);
  const collection = useStore((s) => s.collection?.name);
  return (
    <Box borderStyle="single" paddingX={1} borderColor="gray">
      <Text>{collection ? `📁 ${collection}` : "no collection"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>env: {env ?? "—"}</Text>
      <Text>{"  ·  "}</Text>
      <Text dimColor>1/2/3/4/5 switch · s send · esc cancel · ? help · q quit</Text>
    </Box>
  );
}
