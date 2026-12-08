import { describe, it, expect } from "vitest";
import {
  findNode,
  findNodeLocation,
  countNodes,
  getTreeDepth,
  cloneNodeWithNewIds,
  updateNode,
  removeNode,
  insertAdjacent,
  insertIntoParent,
  moveNode,
  validateTreeLimits,
  findDuplicateIds,
  collectIds,
  walkTree,
  collectStringProps,
  isAncestorOf,
} from "../../builder/core/tree";
import type { BuilderNode } from "../../builder/core/types";

function makeNode(id: string, type = "section", children?: BuilderNode[]): BuilderNode {
  return {
    id,
    type,
    props: {},
    style: {},
    children,
  };
}

const sampleTree: BuilderNode[] = [
  makeNode("a", "section", [
    makeNode("a1", "column", [
      makeNode("a1a", "heading"),
      makeNode("a1b", "text"),
    ]),
    makeNode("a2", "column"),
  ]),
  makeNode("b", "section", [
    makeNode("b1", "column"),
  ]),
];

describe("tree.ts — traversal", () => {
  it("findNode returns node by id", () => {
    expect(findNode(sampleTree, "a1a")?.id).toBe("a1a");
    expect(findNode(sampleTree, "b1")?.id).toBe("b1");
    expect(findNode(sampleTree, "NOPE")).toBeNull();
  });

  it("findNodeLocation returns siblings and index", () => {
    const loc = findNodeLocation(sampleTree, "a1a");
    expect(loc).not.toBeNull();
    expect(loc!.index).toBe(0);
    expect(loc!.siblings.length).toBe(2);
  });

  it("countNodes counts all nodes", () => {
    // a, a1, a1a, a1b, a2, b, b1 = 7
    expect(countNodes(sampleTree)).toBe(7);
  });

  it("getTreeDepth returns max depth", () => {
    // sampleTree: section(a) > column(a1) > heading(a1a) = 3 levels of nesting
    // getTreeDepth starts at depth=1 for root, so max depth = 3
    expect(getTreeDepth(sampleTree)).toBe(3);
  });

  it("isAncestorOf detects ancestry", () => {
    expect(isAncestorOf(sampleTree, "a", "a1a")).toBe(true);
    expect(isAncestorOf(sampleTree, "a1a", "a")).toBe(false);
    expect(isAncestorOf(sampleTree, "b", "a1a")).toBe(false);
  });
});

describe("tree.ts — mutation", () => {
  it("cloneNodeWithNewIds produces unique ids", () => {
    const original = makeNode("x", "section", [makeNode("y"), makeNode("z")]);
    const clone = cloneNodeWithNewIds(original);
    expect(clone.id).not.toBe("x");
    expect(clone.children![0].id).not.toBe("y");
    expect(clone.children![1].id).not.toBe("z");
  });

  it("updateNode updates a node by id", () => {
    const updated = updateNode(sampleTree, "a1a", (n) => ({ ...n, name: "Updated" }));
    expect(findNode(updated, "a1a")?.name).toBe("Updated");
    // Original unchanged
    expect(findNode(sampleTree, "a1a")?.name).toBeUndefined();
  });

  it("removeNode removes a node by id", () => {
    const [tree2, removed] = removeNode(sampleTree, "a1a");
    expect(removed).toBe(true);
    expect(findNode(tree2, "a1a")).toBeNull();
    expect(countNodes(tree2)).toBe(6);
  });

  it("insertAdjacent inserts before/after a sibling", () => {
    const newNode = makeNode("NEW");
    const before = insertAdjacent(sampleTree, "b", newNode, "before");
    expect(before).not.toBeNull();
    expect(before![0].id).toBe("a");
    expect(before![1].id).toBe("NEW");
    expect(before![2].id).toBe("b");

    const after = insertAdjacent(sampleTree, "a", newNode, "after");
    expect(after).not.toBeNull();
    expect(after![0].id).toBe("a");
    expect(after![1].id).toBe("NEW");
  });

  it("insertIntoParent inserts as child at index", () => {
    const newNode = makeNode("NEW");
    const result = insertIntoParent(sampleTree, "a1", newNode, 1);
    expect(result).not.toBeNull();
    const a1 = findNode(result!, "a1");
    expect(a1!.children![1].id).toBe("NEW");
  });

  it("moveNode moves node to new parent", () => {
    const result = moveNode(sampleTree, "a1a", "b1");
    expect(result).not.toBeNull();
    expect(findNode(result!, "a1a")).not.toBeNull();
    const b1 = findNode(result!, "b1");
    expect(b1!.children?.some((c) => c.id === "a1a")).toBe(true);
    // Should be removed from original parent
    const a1 = findNode(result!, "a1");
    expect(a1!.children?.some((c) => c.id === "a1a")).toBe(false);
  });

  it("moveNode prevents dropping into own descendant", () => {
    // Try to move 'a' into 'a1' (a1 is a descendant of a)
    const result = moveNode(sampleTree, "a", "a1");
    expect(result).toBeNull();
  });
});

describe("tree.ts — validation", () => {
  it("validateTreeLimits passes for small tree", () => {
    const result = validateTreeLimits(sampleTree);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("findDuplicateIds detects duplicate node ids", () => {
    const badTree = [makeNode("dup"), makeNode("dup")];
    expect(findDuplicateIds(badTree)).toContain("dup");
  });

  it("collectIds returns all ids", () => {
    const ids = collectIds(sampleTree);
    expect(ids.has("a")).toBe(true);
    expect(ids.has("a1a")).toBe(true);
    expect(ids.has("b1")).toBe(true);
    expect(ids.size).toBe(7);
  });
});

describe("tree.ts — walk and collect", () => {
  it("walkTree visits all nodes", () => {
    const visited: string[] = [];
    walkTree(sampleTree, (n) => visited.push(n.id));
    expect(visited).toContain("a1a");
    expect(visited).toContain("b1");
    expect(visited.length).toBe(7);
  });

  it("collectStringProps collects specific prop by key name", () => {
    const tree: BuilderNode[] = [
      { ...makeNode("x"), props: { shortcode: "[courses]" } },
      { ...makeNode("y"), props: { shortcode: "[courses]" } }, // dupe
      { ...makeNode("z"), props: { shortcode: "[teachers]" } },
    ];
    const result = collectStringProps(tree, "shortcode");
    expect(result).toContain("[courses]");
    expect(result).toContain("[teachers]");
    expect(result.length).toBe(2); // deduped
  });
});
