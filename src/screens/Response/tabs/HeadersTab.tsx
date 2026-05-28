import { Box, Text } from "ink";

export function HeadersTab({ headers }: { headers: Record<string, string> | undefined }) {
  if (!headers || Object.keys(headers).length === 0) return <Text dimColor>no headers</Text>;
  return (
    <Box flexDirection="column">
      {Object.entries(headers).map(([k, v]) => (
        <Box key={k}>
          <Text bold>{k}</Text>
          <Text>: </Text>
          <Text>{v}</Text>
        </Box>
      ))}
    </Box>
  );
}
