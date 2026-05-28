import { Box, Text } from "ink";

const METHOD_COLORS: Record<string, string> = {
  GET: "green",
  POST: "yellow",
  PUT: "blue",
  PATCH: "cyan",
  DELETE: "red",
  HEAD: "gray",
  OPTIONS: "gray",
};

export function MethodUrlBar({ method, url }: { method: string; url: string }) {
  return (
    <Box>
      <Text color={METHOD_COLORS[method.toUpperCase()] ?? "white"} bold>
        {method.toUpperCase()}
      </Text>
      <Text>{"  "}</Text>
      <Text>{url}</Text>
    </Box>
  );
}
