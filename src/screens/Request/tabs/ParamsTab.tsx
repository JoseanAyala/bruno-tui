import { Box, Text } from "ink";

export function ParamsTab({ params }: { params: { name: string; value: string }[] }) {
  if (!params.length) return <Text dimColor>no query params</Text>;
  return (
    <Box flexDirection="column">
      {params.map((p, i) => (
        <Box key={i}>
          <Text bold>{p.name}</Text>
          <Text>=</Text>
          <Text>{p.value}</Text>
        </Box>
      ))}
    </Box>
  );
}
