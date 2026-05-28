import { Box, Text } from "ink";

export function AuthTab({
  kind,
  fields,
}: {
  kind: string;
  fields: { name: string; value: string }[];
}) {
  return (
    <Box flexDirection="column">
      <Text dimColor>type: {kind}</Text>
      <Box marginTop={1} flexDirection="column">
        {fields.map((f, i) => (
          <Box key={i}>
            <Text bold>{f.name}</Text>
            <Text>: </Text>
            <Text>{f.value}</Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
