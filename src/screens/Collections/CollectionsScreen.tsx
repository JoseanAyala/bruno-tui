import { useMemo, useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { Tree, type TreeItem } from "../../ui/Tree.js";
import type { TreeNode } from "../../bruno/collection.js";
import { BookmarksLauncher } from "./BookmarksLauncher.js";
import { SearchOverlay } from "../../ui/SearchOverlay.js";

function toTreeItems(nodes: TreeNode[]): TreeItem<TreeNode>[] {
  return nodes.map((n) => {
    if (n.kind === "folder") {
      return {
        id: `dir:${n.path}`,
        label: n.name,
        data: n,
        children: toTreeItems(n.children),
      };
    }
    if (n.kind === "request") return { id: n.id, label: n.name, data: n };
    return { id: n.id, label: `⚠ ${n.name}`, data: n };
  });
}

function flattenVisible(
  items: TreeItem<TreeNode>[],
  expanded: Set<string>,
  out: TreeItem<TreeNode>[] = [],
): TreeItem<TreeNode>[] {
  for (const it of items) {
    out.push(it);
    if (it.children && expanded.has(it.id)) flattenVisible(it.children, expanded, out);
  }
  return out;
}

export function CollectionsScreen() {
  const collection = useStore((s) => s.collection);
  const [cursorIdx, setCursorIdx] = useState(0);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const items = useMemo(() => toTreeItems(collection?.children ?? []), [collection]);
  const visible = useMemo(() => flattenVisible(items, expanded), [items, expanded]);
  const filtered = useMemo(() => {
    if (!query) return visible;
    const q = query.toLowerCase();
    return visible.filter((it) => it.label.toLowerCase().includes(q));
  }, [visible, query]);
  const cursor = filtered[cursorIdx];

  useInput((input, key) => {
    if (searchOpen) return;
    if (input === "/") {
      setSearchOpen(true);
      return;
    }
    if (key.downArrow || input === "j") {
      setCursorIdx((i) => Math.min(i + 1, filtered.length - 1));
    }
    if (key.upArrow || input === "k") {
      setCursorIdx((i) => Math.max(i - 1, 0));
    }
    if (key.return) {
      if (!cursor) return;
      if (cursor.data.kind === "folder") {
        setExpanded((e) => {
          const next = new Set(e);
          if (next.has(cursor.id)) next.delete(cursor.id);
          else next.add(cursor.id);
          return next;
        });
      } else if (cursor.data.kind === "request" || cursor.data.kind === "request-error") {
        useStore.getState().selectRequest(cursor.data.id);
        useStore.getState().setActiveScreen("request");
      }
    }
  });

  if (!collection) return <BookmarksLauncher />;

  return (
    <Box padding={1} flexDirection="column">
      <Text bold>{collection.name}</Text>
      {searchOpen && (
        <Box marginTop={1}>
          <SearchOverlay
            onChange={setQuery}
            onSubmit={() => setSearchOpen(false)}
            onCancel={() => {
              setSearchOpen(false);
              setQuery("");
              setCursorIdx(0);
            }}
          />
        </Box>
      )}
      <Box marginTop={1}>
        {query ? (
          <Box flexDirection="column">
            {filtered.length === 0 ? (
              <Text dimColor>no matches</Text>
            ) : (
              filtered.map((it, i) => (
                <Text key={it.id} inverse={cursorIdx === i}>
                  {it.label}
                </Text>
              ))
            )}
          </Box>
        ) : (
          <Tree
            items={items}
            selectedId={cursor?.id ?? null}
            expanded={expanded}
            renderLabel={(it) => {
              if (it.data.kind === "request") return <Text>{it.label}</Text>;
              if (it.data.kind === "request-error") return <Text color="red">{it.label}</Text>;
              return <Text bold>{it.label}/</Text>;
            }}
          />
        )}
      </Box>
    </Box>
  );
}
