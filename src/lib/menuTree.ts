import type { MenuItemNode } from "@/types/menu";

/**
 * Calculate the tree height (depth) of a node and its descendants.
 * A leaf node has height 1.
 */
export const height = (node: { children?: any[] }): number => {
  if (!node.children || node.children.length === 0) return 1;
  return 1 + Math.max(0, ...node.children.map(height));
};

/**
 * Count all descendants of a node (excluding the node itself).
 */
export const countAll = (node: { children?: any[] }): number => {
  if (!node.children) return 0;
  return node.children.reduce((sum, child) => sum + 1 + countAll(child), 0);
};

/**
 * Find the breadcrumb path of nodes from the root down to the target key.
 * Returns an array where path[0] is root and path[path.length - 1] is the target node.
 */
export const findPath = <T extends { _k: string; children: T[] }>(
  items: T[],
  key: string,
  trail: T[] = []
): T[] | null => {
  for (const item of items) {
    if (item._k === key) return [...trail, item];
    const found = findPath(item.children, key, [...trail, item]);
    if (found) return found;
  }
  return null;
};

/**
 * Find a single node by its unique `_k` key.
 */
export const findNode = <T extends { _k: string; children: T[] }>(
  items: T[],
  key: string
): T | null => {
  for (const item of items) {
    if (item._k === key) return item;
    const found = findNode(item.children, key);
    if (found) return found;
  }
  return null;
};

/**
 * Check whether `targetKey` exists anywhere in `node`'s subtree (as a child, grandchild, etc.).
 * Crucial for cycle prevention during Drag & Drop.
 */
export const isDescendant = <T extends { _k: string; children: T[] }>(
  node: T,
  targetKey: string
): boolean => {
  return node.children.some((c) => c._k === targetKey || isDescendant(c, targetKey));
};

/**
 * Returns all keys in visible order (skipping children of collapsed nodes).
 */
export const getVisibleKeys = <T extends { _k: string; children: T[] }>(
  items: T[],
  collapsed: Record<string, boolean>
): string[] => {
  const keys: string[] = [];
  for (const item of items) {
    keys.push(item._k);
    if (!collapsed[item._k] && item.children.length > 0) {
      keys.push(...getVisibleKeys(item.children, collapsed));
    }
  }
  return keys;
};

/**
 * Add a child node to the item matching `key`.
 * Automatically adjusts parent's `display_type` from 'link' to 'dropdown'.
 */
export const addChildTo = <T extends { _k: string; display_type?: string; children: T[] }>(
  items: T[],
  key: string,
  child: T
): T[] => {
  return items.map((item) =>
    item._k === key
      ? {
          ...item,
          display_type: item.display_type === "link" ? "dropdown" : item.display_type,
          children: [...item.children, child],
        }
      : { ...item, children: addChildTo(item.children, key, child) }
  );
};

/**
 * Outdent a node one level up (moves it from its current parent to be a sibling of the parent).
 */
export const outdentNode = <T extends { _k: string; children: T[] }>(
  items: T[],
  key: string
): T[] => {
  const out: T[] = [];
  for (const x of items) {
    const idx = x.children.findIndex((c) => c._k === key);
    if (idx >= 0) {
      out.push(
        { ...x, children: x.children.filter((_, j) => j !== idx) },
        x.children[idx]
      );
    } else {
      out.push({ ...x, children: outdentNode(x.children, key) });
    }
  }
  return out;
};

/**
 * Clone a subtree with freshly generated keys.
 */
export const cloneTree = <T extends { _k: string; id?: number; title: string; children: T[] }>(
  node: T,
  keyGen: () => string
): T => ({
  ...node,
  _k: keyGen(),
  id: undefined,
  title: node.title,
  children: node.children.map((c) => cloneTree(c, keyGen)),
});

/**
 * Check if any node in the tree has an empty or whitespace-only title.
 */
export const hasEmptyTitle = (items: { title: string; children: any[] }[]): boolean => {
  return items.some((x) => !x.title.trim() || hasEmptyTitle(x.children));
};
