import { Box, Text } from "ink";

export function TestsTab({
  tests,
}: {
  tests: { name: string; pass: boolean; error?: string }[] | undefined;
}) {
  if (!tests || tests.length === 0) return <Text dimColor>no tests</Text>;
  return (
    <Box flexDirection="column">
      {tests.map((t, i) => (
        <Box key={i} flexDirection="column">
          <Box>
            <Text color={t.pass ? "green" : "red"}>{t.pass ? "✓" : "✗"}</Text>
            <Text>{"  "}</Text>
            <Text>{t.name}</Text>
          </Box>
          {t.error && <Text color="red"> {t.error}</Text>}
        </Box>
      ))}
    </Box>
  );
}
