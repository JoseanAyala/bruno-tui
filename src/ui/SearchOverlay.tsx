import { useState } from "react";
import { Box, Text, useInput } from "ink";

export function SearchOverlay({
  onChange,
  onSubmit,
  onCancel,
}: {
  onChange: (q: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const [q, setQ] = useState("");
  useInput((input, key) => {
    if (key.escape) {
      onCancel();
    } else if (key.return) {
      onSubmit();
    } else if (key.backspace || key.delete) {
      const next = q.slice(0, -1);
      setQ(next);
      onChange(next);
    } else if (input && !key.ctrl && !key.meta) {
      const next = q + input;
      setQ(next);
      onChange(next);
    }
  });
  return (
    <Box borderStyle="round" borderColor="cyan" paddingX={1}>
      <Text color="cyan">/</Text>
      <Text>{q}</Text>
      <Text color="gray">█</Text>
    </Box>
  );
}
