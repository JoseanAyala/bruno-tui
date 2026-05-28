import { Box, Text } from "ink";

export function DiscoveryErrorScreen({ path, message }: { path: string; message: string }) {
  return (
    <Box flexDirection="column" padding={1}>
      <Text color="red" bold>
        Could not open collection.
      </Text>
      <Box marginTop={1}>
        <Text dimColor>path: </Text>
        <Text>{path}</Text>
      </Box>
      <Box marginTop={1}>
        <Text>{message}</Text>
      </Box>
      <Box marginTop={1}>
        <Text dimColor>Press q to quit.</Text>
      </Box>
    </Box>
  );
}
