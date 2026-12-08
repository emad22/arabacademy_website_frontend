import { describe, it, expect } from "vitest";
import {
  height,
  countAll,
  findPath,
  findNode,
  isDescendant,
  getVisibleKeys,
  addChildTo,
  outdentNode,
  hasEmptyTitle,
} from "../menuTree";

interface TestItem {
  _k: string;
  title: string;
  display_type?: string;
  children: TestItem[];
}

const buildSampleTree = (): TestItem[] => [
  {
    _k: "k_home",
    title: "Home",
    display_type: "link",
    children: [],
  },
  {
    _k: "k_courses",
    title: "Courses",
    display_type: "dropdown",
    children: [
      {
        _k: "k_msa",
        title: "Modern Standard Arabic",
        display_type: "link",
        children: [
          {
            _k: "k_msa_100",
            title: "MSA 100",
            display_type: "link",
            children: [],
          },
        ],
      },
      {
        _k: "k_eca",
        title: "Egyptian Colloquial",
        display_type: "link",
        children: [],
      },
    ],
  },
  {
    _k: "k_about",
    title: "About Us",
    display_type: "link",
    children: [],
  },
];

describe("menuTree utility functions", () => {
  it("calculates correct tree height (depth)", () => {
    const tree = buildSampleTree();
    expect(height(tree[0])).toBe(1); // Home: leaf
    expect(height(tree[1])).toBe(3); // Courses -> MSA -> MSA 100
    expect(height(tree[1].children[0])).toBe(2); // MSA -> MSA 100
    expect(height(tree[1].children[1])).toBe(1); // ECA: leaf
  });

  it("counts all descendants correctly", () => {
    const tree = buildSampleTree();
    expect(countAll(tree[0])).toBe(0); // Home
    expect(countAll(tree[1])).toBe(3); // Courses has MSA, MSA 100, ECA
    expect(countAll(tree[1].children[0])).toBe(1); // MSA has MSA 100
  });

  it("finds breadcrumb path to nested node", () => {
    const tree = buildSampleTree();
    const path = findPath(tree, "k_msa_100");
    expect(path).not.toBeNull();
    expect(path!.map((x) => x._k)).toEqual(["k_courses", "k_msa", "k_msa_100"]);

    const missingPath = findPath(tree, "non_existent");
    expect(missingPath).toBeNull();
  });

  it("finds node by key", () => {
    const tree = buildSampleTree();
    const node = findNode(tree, "k_eca");
    expect(node).not.toBeNull();
    expect(node!.title).toBe("Egyptian Colloquial");

    expect(findNode(tree, "unknown")).toBeNull();
  });

  it("correctly identifies descendants to prevent cycles during Drag & Drop", () => {
    const tree = buildSampleTree();
    const coursesNode = tree[1];

    // MSA and MSA 100 are descendants of Courses
    expect(isDescendant(coursesNode, "k_msa")).toBe(true);
    expect(isDescendant(coursesNode, "k_msa_100")).toBe(true);
    expect(isDescendant(coursesNode, "k_eca")).toBe(true);

    // Home and About are NOT descendants of Courses
    expect(isDescendant(coursesNode, "k_home")).toBe(false);
    expect(isDescendant(coursesNode, "k_about")).toBe(false);
    // Node is not descendant of itself (must not be self-reference)
    expect(isDescendant(coursesNode, "k_courses")).toBe(false);
  });

  it("calculates visible keys respecting collapsed state", () => {
    const tree = buildSampleTree();

    // All expanded
    const allVisible = getVisibleKeys(tree, {});
    expect(allVisible).toEqual(["k_home", "k_courses", "k_msa", "k_msa_100", "k_eca", "k_about"]);

    // Collapse Courses
    const collapsedCourses = getVisibleKeys(tree, { k_courses: true });
    expect(collapsedCourses).toEqual(["k_home", "k_courses", "k_about"]);

    // Collapse only MSA
    const collapsedMsa = getVisibleKeys(tree, { k_msa: true });
    expect(collapsedMsa).toEqual(["k_home", "k_courses", "k_msa", "k_eca", "k_about"]);
  });

  it("adds child and promotes link display_type to dropdown", () => {
    const tree = buildSampleTree();
    const newChild: TestItem = {
      _k: "k_sub_about",
      title: "Our Team",
      display_type: "link",
      children: [],
    };

    const updated = addChildTo(tree, "k_about", newChild);
    const aboutNode = findNode(updated, "k_about");

    expect(aboutNode).not.toBeNull();
    expect(aboutNode!.display_type).toBe("dropdown");
    expect(aboutNode!.children.length).toBe(1);
    expect(aboutNode!.children[0]._k).toBe("k_sub_about");
  });

  it("outdents nested node one level up", () => {
    const tree = buildSampleTree();
    // Outdent ECA from Courses
    const updated = outdentNode(tree, "k_eca");

    expect(updated.map((x) => x._k)).toEqual(["k_home", "k_courses", "k_eca", "k_about"]);
    const coursesNode = findNode(updated, "k_courses");
    expect(coursesNode!.children.map((c) => c._k)).toEqual(["k_msa"]);
  });

  it("detects empty titles in hierarchy", () => {
    const tree = buildSampleTree();
    expect(hasEmptyTitle(tree)).toBe(false);

    tree[1].children[0].title = "   ";
    expect(hasEmptyTitle(tree)).toBe(true);
  });
});
