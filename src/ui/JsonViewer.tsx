import { Box, Text } from "ink";

export function JsonViewer({ value }: { value: unknown }) {
  let pretty: string;
  try {
    pretty = JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    pretty = String(value);
  }
  // Phase 1: pretty-print only; colorization deferred (no syntax-highlight lib).
  return (
    <Box flexDirection="column">
      {pretty.split("\n").map((line, i) => (
        <Text key={i}>{line}</Text>
      ))}
    </Box>
  );
}
