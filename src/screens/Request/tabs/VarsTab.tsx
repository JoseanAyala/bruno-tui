import { Box, Text } from "ink";

export function VarsTab({ vars }: { vars: { name: string; value: string }[] }) {
  if (!vars.length) return <Text dimColor>no request-level vars</Text>;
  return (
    <Box flexDirection="column">
      {vars.map((v, i) => (
        <Box key={i}>
          <Text bold>{v.name}</Text>
          <Text> = </Text>
          <Text>{v.value}</Text>
        </Box>
      ))}
    </Box>
  );
}
