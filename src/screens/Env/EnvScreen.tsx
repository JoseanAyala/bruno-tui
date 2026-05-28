/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";

function pickVars(parsed: unknown): { vars: Record<string, string>; secrets: string[] } {
  const p = parsed as any;
  // Real upstream shape from @usebruno/filestore: { variables: [{ name, value, secret? }, ...] }
  if (Array.isArray(p?.variables)) {
    const vars: Record<string, string> = {};
    const secrets: string[] = [];
    for (const v of p.variables) {
      vars[v.name] = String(v.value ?? "");
      if (v.secret) secrets.push(v.name);
    }
    return { vars, secrets };
  }
  // Test shortcut: { vars: {...}, secrets: [...] }
  const vars = (p?.vars ?? {}) as Record<string, string>;
  const secrets = (p?.secrets ?? []) as string[];
  return { vars, secrets };
}

export function EnvScreen() {
  const envs = useStore((s) => s.environments);
  const active = useStore((s) => s.activeEnv);
  const [cursor, setCursor] = useState(0);

  useInput((input, key) => {
    if (key.downArrow || input === "j") {
      setCursor((i) => Math.min(i + 1, envs.length - 1));
    }
    if (key.upArrow || input === "k") {
      setCursor((i) => Math.max(i - 1, 0));
    }
    if (key.return) {
      const e = envs[cursor];
      if (e) useStore.getState().setActiveEnv(e.name);
    }
  });

  if (envs.length === 0) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No environments in this collection.</Text>
        <Text dimColor>Add files under environments/*.bru to define them.</Text>
      </Box>
    );
  }

  const selectedEnv = envs[cursor];
  const { vars, secrets } = pickVars(selectedEnv?.parsed);

  return (
    <Box padding={1} flexDirection="row">
      <Box flexDirection="column" marginRight={3}>
        <Text bold>Environments</Text>
        {envs.map((e, i) => (
          <Text key={e.name} inverse={i === cursor}>
            {e.name === active ? "● " : "  "}
            {e.name}
          </Text>
        ))}
      </Box>
      <Box flexDirection="column" flexGrow={1}>
        <Text bold>Variables</Text>
        {Object.entries(vars).map(([k, v]) => (
          <Box key={k}>
            <Text bold>{k}</Text>
            <Text>: </Text>
            <Text>{v}</Text>
          </Box>
        ))}
        {secrets.length > 0 && (
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>secrets (hidden):</Text>
            {secrets.map((s) => (
              <Text key={s} dimColor>
                {"  "}
                {s}
              </Text>
            ))}
          </Box>
        )}
        <Box marginTop={1}>
          <Text dimColor>↑/↓ select · Enter activate</Text>
        </Box>
      </Box>
    </Box>
  );
}
