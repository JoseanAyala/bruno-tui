import { Box, Text } from "ink";
import { useStore } from "../state/store.js";

const SCREENS: { key: string; name: string }[] = [
  { key: "1", name: "Collections" },
  { key: "2", name: "Request" },
  { key: "3", name: "Response" },
  { key: "4", name: "Runner" },
  { key: "5", name: "Env" },
];

export function ScreenTabs() {
  const active = useStore((s) => s.activeScreen);
  return (
    <Box paddingX={1}>
      {SCREENS.map((s) => {
        const isActive = active.startsWith(s.name.toLowerCase()) || s.name.toLowerCase() === active;
        return (
          <Box key={s.key} marginRight={2}>
            <Text inverse={isActive}>{`[${s.key}] ${s.name}`}</Text>
          </Box>
        );
      })}
    </Box>
  );
}
