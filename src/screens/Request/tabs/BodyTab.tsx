import { Box, Text } from "ink";

export function BodyTab({ bodyType, content }: { bodyType: string | null; content: string }) {
  return (
    <Box flexDirection="column">
      <Text dimColor>type: {bodyType ?? "none"}</Text>
      <Box marginTop={1}>
        <Text>{content || "(empty)"}</Text>
      </Box>
    </Box>
  );
}
