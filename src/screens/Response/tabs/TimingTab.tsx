import { Box, Text } from "ink";

export function TimingTab({ ms }: { ms?: number }) {
  return (
    <Box flexDirection="column">
      <Text>Total: {typeof ms === "number" ? `${ms}ms` : "—"}</Text>
      <Text dimColor>Detailed timing breakdown deferred to Phase 6.</Text>
    </Box>
  );
}
