import type { BuilderNode } from "./types";
import { MAX_TREE_DEPTH, MAX_NODE_COUNT } from "./limits";
import { generateNodeId } from "./ids";

// ─── Traversal ────────────────────────────────────────────────────────────────

/** Find a node by id anywhere in the tree. Returns the node or null. */
export function findNode(root: BuilderNode[], id: string): BuilderNode | null {
  for (const node of root) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findNode(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/** Find a node and return its parent array and index. Returns null if not found. */
export function findNodeLocation(
  root: BuilderNode[],
  id: string
): { siblings: BuilderNode[]; index: number } | null {
  for (let i = 0; i < root.length; i++) {
    if (root[i].id === id) return { siblings: root, index: i };
    if (root[i].children) {
      const found = findNodeLocation(root[i].children!, id);
      if (found) return found;
    }
  }
  return null;
}

/** Get the path (array of ancestor ids) from root to a node. */
export function getNodePath(root: BuilderNode[], id: string, path: string[] = []): string[] | null {
  for (const node of root) {
    const currentPath = [...path, node.id];
    if (node.id === id) return currentPath;
    if (node.children) {
      const found = getNodePath(node.children, id, currentPath);
      if (found) return found;
    }
  }
  return null;
}

/** Check if targetId is an ancestor of nodeId (or same). */
export function isAncestorOf(root: BuilderNode[], ancestorId: string, nodeId: string): boolean {
  const ancestorPath = getNodePath(root, ancestorId);
  const nodePath = getNodePath(root, nodeId);
  if (!ancestorPath || !nodePath) return false;
  if (ancestorPath.length >= nodePath.length) return false;
  return ancestorPath.every((id, i) => nodePath[i] === id);
}

/** Count total nodes in the tree. */
export function countNodes(root: BuilderNode[]): number {
  let count = 0;
  for (const node of root) {
    count++;
    if (node.children) count += countNodes(node.children);
  }
  return count;
}

/** Get the depth of the tree. */
export function getTreeDepth(root: BuilderNode[], depth = 1): number {
  let max = depth;
  for (const node of root) {
    if (node.children && node.children.length > 0) {
      max = Math.max(max, getTreeDepth(node.children, depth + 1));
    }
  }
  return max;
}

// ─── Mutation helpers (pure — produce new trees) ─────────────────────────────

/** Deep clone a node, assigning fresh ids to all nodes. */
export function cloneNodeWithNewIds(node: BuilderNode): BuilderNode {
  return {
    ...node,
    id: generateNodeId(),
    children: node.children?.map(cloneNodeWithNewIds),
  };
}

/** Immutably update a node by id. Returns a new root array or null if not found. */
export function updateNode(
  root: BuilderNode[],
  id: string,
  updater: (node: BuilderNode) => BuilderNode
): BuilderNode[] {
  return root.map((node) => {
    if (node.id === id) return updater(node);
    if (node.children) {
      return { ...node, children: updateNode(node.children, id, updater) };
    }
    return node;
  });
}

/** Immutably remove a node by id. Returns [newRoot, wasRemoved]. */
export function removeNode(root: BuilderNode[], id: string): [BuilderNode[], boolean] {
  const filtered = root.filter((n) => n.id !== id);
  if (filtered.length !== root.length) return [filtered, true];

  const result: BuilderNode[] = [];
  let removed = false;
  for (const node of root) {
    if (node.children) {
      const [newChildren, found] = removeNode(node.children, id);
      result.push({ ...node, children: newChildren });
      if (found) removed = true;
    } else {
      result.push(node);
    }
  }
  return [result, removed];
}

/** Insert a node before or after a sibling. */
export function insertAdjacent(
  root: BuilderNode[],
  siblingId: string,
  newNode: BuilderNode,
  position: "before" | "after"
): BuilderNode[] | null {
  const idx = root.findIndex((n) => n.id === siblingId);
  if (idx !== -1) {
    const copy = [...root];
    const insertAt = position === "before" ? idx : idx + 1;
    copy.splice(insertAt, 0, newNode);
    return copy;
  }
  // recurse into children
  for (let i = 0; i < root.length; i++) {
    if (root[i].children) {
      const newChildren = insertAdjacent(root[i].children!, siblingId, newNode, position);
      if (newChildren) {
        const copy = [...root];
        copy[i] = { ...root[i], children: newChildren };
        return copy;
      }
    }
  }
  return null;
}

/** Insert a node as the last child of a parent container. */
export function insertIntoParent(
  root: BuilderNode[],
  parentId: string,
  newNode: BuilderNode,
  atIndex?: number
): BuilderNode[] | null {
  for (let i = 0; i < root.length; i++) {
    if (root[i].id === parentId) {
      const existingChildren = root[i].children;
      const children = existingChildren ? [...existingChildren] : [];
      if (atIndex !== undefined) {
        children.splice(Math.min(atIndex, children.length), 0, newNode);
      } else {
        children.push(newNode);
      }
      const copy = [...root];
      copy[i] = { ...root[i], children };
      return copy;
    }
    if (root[i].children) {
      const result = insertIntoParent(root[i].children!, parentId, newNode, atIndex);
      if (result) {
        const copy = [...root];
        copy[i] = { ...root[i], children: result };
        return copy;
      }
    }
  }
  return null;
}

/** Move a node from its current location to a new location. */
export function moveNode(
  root: BuilderNode[],
  nodeId: string,
  targetParentId: string | null,
  atIndex?: number
): BuilderNode[] | null {
  const node = findNode(root, nodeId);
  if (!node) return null;

  // Don't allow dropping into own descendant
  if (targetParentId && isAncestorOf(root, nodeId, targetParentId)) return null;

  const [withoutNode] = removeNode(root, nodeId);

  if (!targetParentId) {
    // Insert at root level
    const copy = [...withoutNode];
    const idx = atIndex !== undefined ? Math.min(atIndex, copy.length) : copy.length;
    copy.splice(idx, 0, node);
    return copy;
  }

  return insertIntoParent(withoutNode, targetParentId, node, atIndex);
}

// ─── Validation ───────────────────────────────────────────────────────────────

export interface TreeValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateTreeLimits(root: BuilderNode[]): TreeValidationResult {
  const errors: string[] = [];

  const nodeCount = countNodes(root);
  if (nodeCount > MAX_NODE_COUNT) {
    errors.push(`Tree has ${nodeCount} nodes; maximum is ${MAX_NODE_COUNT}.`);
  }

  const depth = root.length > 0 ? getTreeDepth(root) : 0;
  if (depth > MAX_TREE_DEPTH) {
    errors.push(`Tree depth is ${depth}; maximum is ${MAX_TREE_DEPTH}.`);
  }

  return { valid: errors.length === 0, errors };
}

/** Check for duplicate node ids. */
export function findDuplicateIds(root: BuilderNode[]): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];

  function walk(nodes: BuilderNode[]) {
    for (const node of nodes) {
      if (seen.has(node.id)) duplicates.push(node.id);
      seen.add(node.id);
      if (node.children) walk(node.children);
    }
  }

  walk(root);
  return duplicates;
}

/** Collect all node ids in the tree. */
export function collectIds(root: BuilderNode[]): Set<string> {
  const ids = new Set<string>();
  function walk(nodes: BuilderNode[]) {
    for (const node of nodes) {
      ids.add(node.id);
      if (node.children) walk(node.children);
    }
  }
  walk(root);
  return ids;
}

/** Walk the tree, calling visitor on every node. */
export function walkTree(root: BuilderNode[], visitor: (node: BuilderNode, parent: BuilderNode | null) => void): void {
  function walk(nodes: BuilderNode[], parent: BuilderNode | null) {
    for (const node of nodes) {
      visitor(node, parent);
      if (node.children) walk(node.children, node);
    }
  }
  walk(root, null);
}

/** Collect all string props of a specific key name from the tree. */
export function collectStringProps(root: BuilderNode[], propKey: string): string[] {
  const results: string[] = [];
  walkTree(root, (node) => {
    const val = node.props[propKey];
    if (typeof val === "string" && val.trim()) results.push(val.trim());
  });
  return [...new Set(results)]; // deduplicate
}
