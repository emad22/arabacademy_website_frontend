import { describe, it, expect } from "vitest";
import type { Node, PageDoc } from "../types";
import {
  findNode,
  findParent,
  walkTree,
  cloneNode,
  moveNode,
  removeNode,
  insertNode,
  duplicateNode,
  isDescendant,
  countNodes,
  flattenTree,
} from "../tree";
import { PageDocSchema, NodeSchema } from "../schema";

function createSampleTree(): Node[] {
  return [
    {
      id: "sec_1",
      type: "section",
      p: { columns: 2 },
      s: { d: { padding: "20px" }, t: {}, m: {} },
      ch: [
        {
          id: "col_1",
          type: "column",
          p: {},
          s: { d: { w: "50%" }, t: { w: "100%" }, m: {} },
          ch: [
            {
              id: "head_1",
              type: "heading",
              p: { text: "Hello World", tag: "h1" },
              s: { d: { color: "#111" }, t: {}, m: {} },
              ch: [],
            },
          ],
        },
        {
          id: "col_2",
          type: "column",
          p: {},
          s: { d: { w: "50%" }, t: { w: "100%" }, m: {} },
          ch: [
            {
              id: "btn_1",
              type: "button",
              p: { label: "Click Me", url: "/contact" },
              s: { d: { bg: "#9C2444" }, t: {}, m: {} },
              ch: [],
            },
          ],
        },
      ],
    },
    {
      id: "sec_2",
      type: "section",
      p: { columns: 1 },
      s: { d: {}, t: {}, m: {} },
      ch: [],
    },
  ];
}

describe("builder-v4 / core / tree utils", () => {
  it("findNode finds top-level and deeply nested nodes", () => {
    const tree = createSampleTree();
    expect(findNode(tree, "sec_1")?.id).toBe("sec_1");
    expect(findNode(tree, "col_1")?.id).toBe("col_1");
    expect(findNode(tree, "head_1")?.id).toBe("head_1");
    expect(findNode(tree, "btn_1")?.id).toBe("btn_1");
    expect(findNode(tree, "non_existent")).toBeNull();
  });

  it("findParent locates the parent and index of any node", () => {
    const tree = createSampleTree();

    const rootParent = findParent(tree, "sec_1");
    expect(rootParent?.parent).toBeNull();
    expect(rootParent?.index).toBe(0);

    const childParent = findParent(tree, "head_1");
    expect(childParent?.parent?.id).toBe("col_1");
    expect(childParent?.index).toBe(0);

    const btnParent = findParent(tree, "btn_1");
    expect(btnParent?.parent?.id).toBe("col_2");
    expect(btnParent?.index).toBe(0);

    expect(findParent(tree, "unknown_id")).toBeNull();
  });

  it("walkTree traverses all nodes in pre-order depth", () => {
    const tree = createSampleTree();
    const visited: string[] = [];

    walkTree(tree, (node) => {
      visited.push(node.id);
    });

    expect(visited).toEqual(["sec_1", "col_1", "head_1", "col_2", "btn_1", "sec_2"]);
    expect(countNodes(tree)).toBe(6);
    expect(flattenTree(tree).map((n) => n.id)).toEqual(visited);
  });

  it("cloneNode deep copies node and creates new unique ids recursively", () => {
    const tree = createSampleTree();
    const sec1 = tree[0];
    const cloned = cloneNode(sec1, { newIds: true });

    expect(cloned.id).not.toBe(sec1.id);
    expect(cloned.ch[0].id).not.toBe(sec1.ch[0].id);
    expect(cloned.ch[0].ch[0].id).not.toBe(sec1.ch[0].ch[0].id);
    expect(cloned.p.columns).toBe(2);
    expect(cloned.ch[0].ch[0].p.text).toBe("Hello World");
  });

  it("isDescendant identifies child relationships accurately", () => {
    const tree = createSampleTree();
    expect(isDescendant(tree, "sec_1", "head_1")).toBe(true);
    expect(isDescendant(tree, "sec_1", "sec_2")).toBe(false);
    expect(isDescendant(tree, "col_1", "head_1")).toBe(true);
    expect(isDescendant(tree, "head_1", "sec_1")).toBe(false);
  });

  it("moveNode moves nodes before, after, or inside target", () => {
    const tree = createSampleTree();

    // Move btn_1 inside col_1 (after head_1)
    const movedInside = moveNode(tree, "btn_1", "col_1", "inside");
    const col1 = findNode(movedInside, "col_1");
    expect(col1?.ch.length).toBe(2);
    expect(col1?.ch[1].id).toBe("btn_1");

    // Move sec_2 before sec_1
    const movedBefore = moveNode(tree, "sec_2", "sec_1", "before");
    expect(movedBefore[0].id).toBe("sec_2");
    expect(movedBefore[1].id).toBe("sec_1");

    // Move sec_1 after sec_2
    const movedAfter = moveNode(tree, "sec_1", "sec_2", "after");
    expect(movedAfter[0].id).toBe("sec_2");
    expect(movedAfter[1].id).toBe("sec_1");
  });

  it("moveNode blocks moving a node into its own descendant to prevent cyclic trees", () => {
    const tree = createSampleTree();
    // Attempt to move sec_1 inside its own child col_1
    const attempted = moveNode(tree, "sec_1", "col_1", "inside");
    // Should return original tree unchanged
    expect(attempted).toEqual(tree);
  });

  it("removeNode removes node and cleans up parent children", () => {
    const tree = createSampleTree();
    const updated = removeNode(tree, "head_1");
    expect(findNode(updated, "head_1")).toBeNull();
    const col1 = findNode(updated, "col_1");
    expect(col1?.ch.length).toBe(0);
  });

  it("insertNode inserts node before, after, or inside target", () => {
    const tree = createSampleTree();
    const newNode: Node = {
      id: "btn_new",
      type: "button",
      p: { label: "New" },
      s: { d: {}, t: {}, m: {} },
      ch: [],
    };

    const insertedBefore = insertNode(tree, "head_1", newNode, "before");
    const col1 = findNode(insertedBefore, "col_1");
    expect(col1?.ch[0].id).toBe("btn_new");
    expect(col1?.ch[1].id).toBe("head_1");
  });

  it("duplicateNode inserts cloned node right after target", () => {
    const tree = createSampleTree();
    const duplicated = duplicateNode(tree, "head_1");
    const col1 = findNode(duplicated, "col_1");
    expect(col1?.ch.length).toBe(2);
    expect(col1?.ch[0].id).toBe("head_1");
    expect(col1?.ch[1].id).not.toBe("head_1");
    expect(col1?.ch[1].p.text).toBe("Hello World");
  });
});

describe("builder-v4 / core / schema validation", () => {
  it("validates a full Node and PageDoc according to v4 schema", () => {
    const sampleTree = createSampleTree();
    const sampleDoc: PageDoc = {
      schemaVersion: 4,
      tree: sampleTree,
      page: {
        css: ".custom { color: red; }",
        js: "console.log('init');",
        head: "<meta name='custom' content='1' />",
        bodyClass: "theme-light",
      },
    };

    const parsed = PageDocSchema.parse(sampleDoc);
    expect(parsed.schemaVersion).toBe(4);
    expect(parsed.tree.length).toBe(2);
    expect(parsed.page.bodyClass).toBe("theme-light");
  });

  it("validates Node with compact style keys and motion", () => {
    const node: Node = {
      id: "box_1",
      type: "box",
      p: { tag: "div" },
      s: {
        d: { dp: "flex", jc: "center", ai: "center", padding: "10px" },
        t: { dp: "block" },
        m: { hide: true },
      },
      sh: { bg: "#eee" },
      m: {
        enter: "fade",
        dur: 600,
        delay: 200,
        hover: "lift",
        loop: "pulse",
      },
      cls: "custom-class",
      eid: "hero-box",
      ch: [],
    };

    const parsedNode = NodeSchema.parse(node);
    expect(parsedNode.s.d.dp).toBe("flex");
    expect(parsedNode.m?.enter).toBe("fade");
    expect(parsedNode.eid).toBe("hero-box");
  });
});
