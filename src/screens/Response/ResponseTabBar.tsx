import { Box, Text } from "ink";

export const RESPONSE_TABS = ["Body", "Headers", "Tests", "Timing", "Cookies"] as const;
export type ResponseTab = (typeof RESPONSE_TABS)[number];

export function ResponseTabBar({ active }: { active: ResponseTab }) {
  return (
    <Box>
      {RESPONSE_TABS.map((t, i) => (
        <Box key={t} marginRight={2}>
          <Text inverse={t === active}>{t}</Text>
          {i < RESPONSE_TABS.length - 1 && <Text dimColor> ·</Text>}
        </Box>
      ))}
    </Box>
  );
}
