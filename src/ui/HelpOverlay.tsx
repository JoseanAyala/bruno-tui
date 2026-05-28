import { Box, Text } from "ink";

const BINDINGS: { key: string; desc: string }[] = [
  { key: "1-5", desc: "switch screens" },
  { key: "j/k or ↑/↓", desc: "move cursor" },
  { key: "Enter", desc: "open / activate" },
  { key: "Tab / ⇧Tab", desc: "cycle sub-tabs" },
  { key: "s", desc: "send current request" },
  { key: "r", desc: "re-run last" },
  { key: "Esc", desc: "cancel running request / dismiss overlay" },
  { key: "e", desc: "env picker (later)" },
  { key: "/", desc: "search (later)" },
  { key: "?", desc: "toggle this help" },
  { key: "q / Ctrl-C", desc: "quit" },
];

export function HelpOverlay({ onDismiss: _onDismiss }: { onDismiss: () => void }) {
  return (
    <Box borderStyle="round" borderColor="cyan" padding={1} flexDirection="column">
      <Text bold>Help</Text>
      <Box marginTop={1} flexDirection="column">
        {BINDINGS.map((b) => (
          <Box key={b.key}>
            <Box width={20}>
              <Text color="cyan">{b.key}</Text>
            </Box>
            <Text>{b.desc}</Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text dimColor>press ? or Esc to dismiss</Text>
      </Box>
    </Box>
  );
}
