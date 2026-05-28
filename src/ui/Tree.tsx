import { Box, Text } from "ink";
import type { ReactNode } from "react";

export interface TreeItem<T> {
  id: string;
  label: string;
  data: T;
  children?: TreeItem<T>[];
}

interface TreeProps<T> {
  items: TreeItem<T>[];
  selectedId: string | null;
  expanded: Set<string>;
  renderLabel?: (item: TreeItem<T>, isSelected: boolean) => ReactNode;
}

export function Tree<T>({ items, selectedId, expanded, renderLabel }: TreeProps<T>) {
  return (
    <Box flexDirection="column">
      {items.map((it) => (
        <TreeRow
          key={it.id}
          item={it}
          depth={0}
          selectedId={selectedId}
          expanded={expanded}
          renderLabel={renderLabel}
        />
      ))}
    </Box>
  );
}

function TreeRow<T>({
  item,
  depth,
  selectedId,
  expanded,
  renderLabel,
}: {
  item: TreeItem<T>;
  depth: number;
  selectedId: string | null;
  expanded: Set<string>;
  renderLabel?: (item: TreeItem<T>, isSelected: boolean) => ReactNode;
}) {
  const isSelected = selectedId === item.id;
  const isOpen = expanded.has(item.id);
  const hasChildren = !!item.children && item.children.length > 0;
  return (
    <Box flexDirection="column">
      <Text inverse={isSelected}>
        {"  ".repeat(depth)}
        {hasChildren ? (isOpen ? "▼ " : "▶ ") : "  "}
        {renderLabel ? renderLabel(item, isSelected) : item.label}
      </Text>
      {hasChildren && isOpen && (
        <Box flexDirection="column">
          {item.children!.map((child) => (
            <TreeRow
              key={child.id}
              item={child}
              depth={depth + 1}
              selectedId={selectedId}
              expanded={expanded}
              renderLabel={renderLabel}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}
