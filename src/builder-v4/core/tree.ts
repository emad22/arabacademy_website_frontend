import type { Node } from "./types";
import { generateNodeId } from "./ids";

/**
 * Searches the node tree recursively and returns the node with the matching id.
 */
export function findNode(tree: Node[], id: string): Node | null {
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.ch && node.ch.length > 0) {
      const found = findNode(node.ch, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Finds the parent node and index of a target node in the tree.
 * If the target is at the root level, `parent` is null and `siblings` is the tree root array.
 */
export function findParent(
  tree: Node[],
  id: string
): { parent: Node | null; index: number; siblings: Node[] } | null {
  for (let i = 0; i < tree.length; i++) {
    if (tree[i].id === id) {
      return { parent: null, index: i, siblings: tree };
    }
  }

  for (const node of tree) {
    if (node.ch && node.ch.length > 0) {
      for (let i = 0; i < node.ch.length; i++) {
        if (node.ch[i].id === id) {
          return { parent: node, index: i, siblings: node.ch };
        }
      }
      const foundInChild = findParent(node.ch, id);
      if (foundInChild) return foundInChild;
    }
  }

  return null;
}

/**
 * Traverses the node tree in pre-order (parent before children).
 * If the callback returns `false`, traversal does not descend into children of that node.
 */
export function walkTree(
  tree: Node[],
  callback: (node: Node, parent: Node | null, depth: number) => boolean | void,
  parent: Node | null = null,
  depth = 0
): void {
  for (const node of tree) {
    const shouldDescend = callback(node, parent, depth);
    if (shouldDescend !== false && node.ch && node.ch.length > 0) {
      walkTree(node.ch, callback, node, depth + 1);
    }
  }
}

/**
 * Deep clones a node and optionally regenerates all ids recursively.
 */
export function cloneNode(node: Node, options: { newIds?: boolean } = { newIds: true }): Node {
  const cloned: Node = {
    ...node,
    id: options.newIds ? generateNodeId(node.type || "n") : node.id,
    p: JSON.parse(JSON.stringify(node.p || {})),
    s: {
      d: JSON.parse(JSON.stringify(node.s?.d || {})),
      t: JSON.parse(JSON.stringify(node.s?.t || {})),
      m: JSON.parse(JSON.stringify(node.s?.m || {})),
    },
    sh: node.sh ? JSON.parse(JSON.stringify(node.sh)) : undefined,
    m: node.m ? JSON.parse(JSON.stringify(node.m)) : undefined,
    cls: node.cls,
    eid: node.eid,
    ch: (node.ch || []).map((child) => cloneNode(child, options)),
  };

  return cloned;
}

/**
 * Checks whether `candidateChildId` is a descendant of `parentId`.
 */
export function isDescendant(tree: Node[], parentId: string, candidateChildId: string): boolean {
  if (parentId === candidateChildId) return true;
  const parent = findNode(tree, parentId);
  if (!parent || !parent.ch || parent.ch.length === 0) return false;
  return findNode(parent.ch, candidateChildId) !== null;
}

/**
 * Immutably removes a node by id from the tree.
 */
export function removeNode(tree: Node[], id: string): Node[] {
  return tree
    .filter((n) => n.id !== id)
    .map((n) => {
      if (n.ch && n.ch.length > 0) {
        return { ...n, ch: removeNode(n.ch, id) };
      }
      return n;
    });
}

/**
 * Immutably inserts a node before, after, or inside a target node.
 */
export function insertNode(
  tree: Node[],
  targetId: string,
  nodeToInsert: Node,
  position: "before" | "after" | "inside"
): Node[] {
  // If inserting inside target node
  if (position === "inside") {
    return tree.map((n) => {
      if (n.id === targetId) {
        return {
          ...n,
          ch: [...(n.ch || []), nodeToInsert],
        };
      }
      if (n.ch && n.ch.length > 0) {
        return {
          ...n,
          ch: insertNode(n.ch, targetId, nodeToInsert, position),
        };
      }
      return n;
    });
  }

  // Inserting before or after target node
  const result: Node[] = [];

  for (const n of tree) {
    if (n.id === targetId) {
      if (position === "before") {
        result.push(nodeToInsert, n);
      } else {
        result.push(n, nodeToInsert);
      }
    } else {
      if (n.ch && n.ch.length > 0) {
        result.push({
          ...n,
          ch: insertNode(n.ch, targetId, nodeToInsert, position),
        });
      } else {
        result.push(n);
      }
    }
  }

  return result;
}

/**
 * Immutably moves a node to a new location.
 * Throws or returns original tree if target is inside source (prevent cycles).
 */
export function moveNode(
  tree: Node[],
  sourceId: string,
  targetId: string,
  position: "before" | "after" | "inside"
): Node[] {
  if (sourceId === targetId) return tree;

  // Block dropping a node into its own descendant
  if (isDescendant(tree, sourceId, targetId)) {
    return tree;
  }

  const sourceNode = findNode(tree, sourceId);
  if (!sourceNode) return tree;

  // Remove source first
  const treeWithoutSource = removeNode(tree, sourceId);

  // Then insert at target
  return insertNode(treeWithoutSource, targetId, sourceNode, position);
}

/**
 * Duplicates a node immediately after itself in its sibling list.
 */
export function duplicateNode(tree: Node[], id: string): Node[] {
  const target = findNode(tree, id);
  if (!target) return tree;

  const cloned = cloneNode(target, { newIds: true });
  return insertNode(tree, id, cloned, "after");
}

/**
 * Counts total nodes in the tree.
 */
export function countNodes(tree: Node[]): number {
  let count = 0;
  walkTree(tree, () => {
    count++;
  });
  return count;
}

/**
 * Flattens all nodes into an array.
 */
export function flattenTree(tree: Node[]): Node[] {
  const nodes: Node[] = [];
  walkTree(tree, (node) => {
    nodes.push(node);
  });
  return nodes;
}
