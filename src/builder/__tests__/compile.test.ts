import { describe, it, expect } from "vitest";
import { compileCss, getMotionClasses, getNodeClasses } from "../../builder/style/compile";
import type { BuilderNode } from "../../builder/core/types";

function makeNode(id: string, overrides?: Partial<BuilderNode>): BuilderNode {
  return {
    id,
    type: "section",
    props: {},
    style: {},
    ...overrides,
  };
}

describe("compileCss — basic output", () => {
  it("emits desktop styles for a node", () => {
    const tree: BuilderNode[] = [
      makeNode("abc", {
        style: {
          desktop: {
            normal: { backgroundColor: "#ff0000", padding: "16px" },
          },
        },
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain(".n-abc");
    expect(css).toContain("background-color: #ff0000");
    expect(css).toContain("padding: 16px");
  });

  it("emits hover states", () => {
    const tree: BuilderNode[] = [
      makeNode("xyz", {
        style: {
          desktop: {
            hover: { opacity: "0.8" },
          },
        },
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain(".n-xyz:hover");
    expect(css).toContain("opacity: 0.8");
  });

  it("wraps tablet overrides in @media in media mode", () => {
    const tree: BuilderNode[] = [
      makeNode("tab1", {
        style: {
          tablet: { normal: { fontSize: "14px" } },
        },
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain("@media (max-width: 1024px)");
    expect(css).toContain(".n-tab1");
    expect(css).toContain("font-size: 14px");
  });

  it("wraps mobile overrides in @media in media mode", () => {
    const tree: BuilderNode[] = [
      makeNode("mob1", {
        style: {
          mobile: { normal: { display: "none" } },
        },
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain("@media (max-width: 767px)");
    expect(css).toContain(".n-mob1");
    expect(css).toContain("display: none");
  });

  it("wraps tablet overrides in @container in container mode", () => {
    const tree: BuilderNode[] = [
      makeNode("cnt1", {
        style: {
          tablet: { normal: { color: "red" } },
        },
      }),
    ];
    const css = compileCss(tree, "container");
    expect(css).toContain("@container (max-width: 1024px)");
    expect(css).toContain(".n-cnt1");
  });

  it("strips dangerous css values", () => {
    const tree: BuilderNode[] = [
      makeNode("bad", {
        style: {
          desktop: {
            normal: { backgroundColor: "expression(alert(1))" },
          },
        },
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).not.toContain("expression");
  });

  it("generates hidden class when hidden.mobile is true", () => {
    const tree: BuilderNode[] = [
      makeNode("hid", { hidden: { mobile: true } }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain("@media (max-width: 767px)");
    expect(css).toContain(".n-hid");
    expect(css).toContain("display: none");
  });

  it("includes customCss scoped to the node", () => {
    const tree: BuilderNode[] = [
      makeNode("cust", { customCss: "border: 2px solid blue;" }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain(".n-cust");
    expect(css).toContain("border: 2px solid blue;");
  });

  it("strips dangerous customCss", () => {
    const tree: BuilderNode[] = [
      makeNode("evil", { customCss: "background: javascript:alert(1)" }),
    ];
    const css = compileCss(tree, "media");
    expect(css).not.toContain("javascript:");
  });

  it("recurses into children", () => {
    const tree: BuilderNode[] = [
      makeNode("parent", {
        style: { desktop: { normal: { color: "black" } } },
        children: [
          makeNode("child1", {
            style: { desktop: { normal: { color: "red" } } },
          }),
        ],
      }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain(".n-parent");
    expect(css).toContain(".n-child1");
  });

  it("sets motion custom properties", () => {
    const tree: BuilderNode[] = [
      makeNode("mot", { motion: { entrance: "fade-up", duration: 800, delay: 200 } }),
    ];
    const css = compileCss(tree, "media");
    expect(css).toContain("--motion-dur: 800ms");
    expect(css).toContain("--motion-del: 200ms");
  });
});

describe("getMotionClasses", () => {
  it("returns entrance class", () => {
    const node = makeNode("m1", { motion: { entrance: "fade-up" } });
    expect(getMotionClasses(node)).toContain("motion-entrance-fade-up");
  });

  it("returns hover and loop classes", () => {
    const node = makeNode("m2", { motion: { hover: "lift", loop: "float" } });
    const cls = getMotionClasses(node);
    expect(cls).toContain("motion-hover-lift");
    expect(cls).toContain("motion-loop-float");
  });

  it("omits 'none' values", () => {
    const node = makeNode("m3", { motion: { entrance: "none", hover: "none" } });
    expect(getMotionClasses(node)).toBe("");
  });
});

describe("getNodeClasses", () => {
  it("always includes n-{id}", () => {
    const node = makeNode("test123");
    expect(getNodeClasses(node)).toContain("n-test123");
  });

  it("includes custom className", () => {
    const node = makeNode("ccc", { className: "hero-section" });
    expect(getNodeClasses(node)).toContain("hero-section");
  });

  it("includes extra classes", () => {
    const node = makeNode("eee");
    expect(getNodeClasses(node, "foo bar")).toContain("foo bar");
  });
});
