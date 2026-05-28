import { useEffect, useState } from "react";
import { Box, Text, useInput } from "ink";
import { readBookmarks, type Bookmark } from "../../config/bookmarks.js";
import { openCollectionAction } from "../../state/actions.js";

export function BookmarksLauncher() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setBookmarks(await readBookmarks());
      setLoading(false);
    })();
  }, []);

  useInput((input, key) => {
    if (key.downArrow || input === "j") {
      setCursor((i) => Math.min(i + 1, bookmarks.length - 1));
    }
    if (key.upArrow || input === "k") {
      setCursor((i) => Math.max(i - 1, 0));
    }
    if (key.return) {
      const selected = bookmarks[cursor];
      if (selected) void openCollectionAction(selected.path);
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text>Loading bookmarks…</Text>
      </Box>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No bookmarks yet.</Text>
        <Text dimColor>Run bruno-tui from a folder containing bruno.json, or pass a path.</Text>
      </Box>
    );
  }

  return (
    <Box padding={1} flexDirection="column">
      <Text bold>Recently opened</Text>
      <Box marginTop={1} flexDirection="column">
        {bookmarks.map((b, i) => (
          <Text key={b.path} inverse={i === cursor}>
            {b.path}
          </Text>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text dimColor>↑/↓ select · Enter open</Text>
      </Box>
    </Box>
  );
}
