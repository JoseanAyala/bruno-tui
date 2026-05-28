import { Box, Text } from "ink";

export function CookiesTab({ cookies }: { cookies: string[] | undefined }) {
  if (!cookies || cookies.length === 0) return <Text dimColor>no cookies</Text>;
  return (
    <Box flexDirection="column">
      {cookies.map((c, i) => (
        <Text key={i}>{c}</Text>
      ))}
    </Box>
  );
}
