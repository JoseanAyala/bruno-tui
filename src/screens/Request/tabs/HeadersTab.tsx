import { Box, Text } from "ink";

export function HeadersTab({ headers }: { headers: { name: string; value: string }[] }) {
  if (!headers.length) return <Text dimColor>no headers</Text>;
  return (
    <Box flexDirection="column">
      {headers.map((h, i) => (
        <Box key={i}>
          <Text bold>{h.name}</Text>
          <Text>: </Text>
          <Text>{h.value}</Text>
        </Box>
      ))}
    </Box>
  );
}
