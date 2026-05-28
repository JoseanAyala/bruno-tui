import { Box, Text } from "ink";

function statusColor(s: number) {
  if (s >= 500) return "red";
  if (s >= 400) return "yellow";
  if (s >= 300) return "cyan";
  if (s >= 200) return "green";
  return "white";
}

export function ResponseStatusLine({
  status,
  ms,
  bytes,
}: {
  status?: number;
  ms?: number;
  bytes?: number;
}) {
  return (
    <Box>
      {typeof status === "number" ? (
        <Text color={statusColor(status)} bold>
          {status}
        </Text>
      ) : (
        <Text dimColor>no response</Text>
      )}
      <Text>{"  ·  "}</Text>
      <Text>{typeof ms === "number" ? `${ms}ms` : "—"}</Text>
      <Text>{"  ·  "}</Text>
      <Text>{typeof bytes === "number" ? `${bytes}b` : "—"}</Text>
    </Box>
  );
}
