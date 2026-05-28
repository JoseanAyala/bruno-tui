import { Box, Text } from "ink";
import { JsonViewer } from "../../../ui/JsonViewer.js";

export function BodyTab({ body, contentType }: { body: unknown; contentType?: string }) {
  if (body === undefined) return <Text dimColor>no body</Text>;
  if (contentType?.includes("json")) return <JsonViewer value={body} />;
  return (
    <Box flexDirection="column">
      <Text>{String(body)}</Text>
    </Box>
  );
}
