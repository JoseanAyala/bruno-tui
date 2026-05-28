import { Box, Text } from "ink";

export const REQUEST_TABS = ["Params", "Body", "Headers", "Auth", "Vars"] as const;
export type RequestTab = (typeof REQUEST_TABS)[number];

export function RequestTabBar({ active }: { active: RequestTab }) {
  return (
    <Box>
      {REQUEST_TABS.map((t, i) => (
        <Box key={t} marginRight={2}>
          <Text inverse={t === active}>{t}</Text>
          {i < REQUEST_TABS.length - 1 && <Text dimColor> ·</Text>}
        </Box>
      ))}
    </Box>
  );
}
