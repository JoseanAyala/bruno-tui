import { useMemo, useState } from "react";
import { Box, Text, useInput } from "ink";
import { useStore } from "../../state/store.js";
import { Tree, type TreeItem } from "../../ui/Tree.js";
import type { TreeNode } from "../../bruno/collection.js";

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

  const items = useMemo(() => toTreeItems(collection?.children ?? []), [collection]);
  const visible = useMemo(() => flattenVisible(items, expanded), [items, expanded]);
  const cursor = visible[cursorIdx];

  useInput((input, key) => {
    if (key.downArrow || input === "j") {
      setCursorIdx((i) => Math.min(i + 1, visible.length - 1));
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

  if (!collection) {
    return (
      <Box padding={1} flexDirection="column">
        <Text>No collection loaded.</Text>
        <Text dimColor>Run bruno-tui from a folder with bruno.json, or pass a path.</Text>
      </Box>
    );
  }

  return (
    <Box padding={1} flexDirection="column">
      <Text bold>{collection.name}</Text>
      <Box marginTop={1}>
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
      </Box>
    </Box>
  );
}
