import { describe, it, expect } from "vitest";
import { compileCss } from "../style/compile";
import { sanitizeCssValue } from "../style/properties";
import { validateTreeLimits, countNodes, getTreeDepth } from "../core/tree";
import { MAX_TREE_DEPTH } from "../core/limits";
import type { BuilderNode, PageDocument } from "../core/types";

describe("Hardening: Security & Limits", () => {
  it("sanitizes dangerous CSS injection payloads", () => {
    expect(sanitizeCssValue("javascript:alert(1)")).toBe("");
    expect(sanitizeCssValue("expression(alert(1))")).toBe("");
    expect(sanitizeCssValue("behavior:url(x.htc)")).toBe("");
    expect(sanitizeCssValue("@import url('https://evil.com/x.css')")).toBe("");
    expect(sanitizeCssValue("</style><script>alert(1)</script>")).toBe("");
    expect(sanitizeCssValue("red; } body { display:none }")).toBe("");

    // Safe values must pass untouched
    expect(sanitizeCssValue("16px")).toBe("16px");
    expect(sanitizeCssValue("#4f46e5")).toBe("#4f46e5");
    expect(sanitizeCssValue("url('https://images.unsplash.com/photo')")).toBe("url('https://images.unsplash.com/photo')");
  });

  it("enforces tree limit validation", () => {
    // 1. Valid tree
    const validTree: BuilderNode[] = [
      { id: "1", type: "section", props: {}, style: {} },
    ];
    expect(validateTreeLimits(validTree).valid).toBe(true);

    // 2. Tree exceeding max depth
    let deepTree: BuilderNode = { id: "nX", type: "heading", props: {}, style: {} };
    for (let d = MAX_TREE_DEPTH - 1; d >= 1; d--) {
      deepTree = { id: `n${d}`, type: "section", props: {}, style: {}, children: [deepTree] };
    }
    expect(getTreeDepth([deepTree])).toBe(MAX_TREE_DEPTH);

    // Add one more level to exceed the depth limit
    const exceededDepthTree: BuilderNode = {
      id: "root",
      type: "section",
      props: {},
      style: {},
      children: [deepTree],
    };
    expect(getTreeDepth([exceededDepthTree])).toBe(MAX_TREE_DEPTH + 1);
    const limitCheck = validateTreeLimits([exceededDepthTree]);
    expect(limitCheck.valid).toBe(false);
    expect(limitCheck.errors[0]).toContain("depth");
  });
});

describe("Hardening: RTL & Logical CSS Properties", () => {
  it("compiles CSS with logical properties for bidirectional layout", () => {
    const node: BuilderNode = {
      id: "rtl_node",
      type: "section",
      props: {},
      style: {
        desktop: {
          normal: {
            paddingInlineStart: "24px",
            marginInlineEnd: "16px",
            textAlign: "start",
          },
        },
      },
    };

    const root = [node];

    const cssMedia = compileCss(root, "media");
    expect(cssMedia).toContain("padding-inline-start: 24px;");
    expect(cssMedia).toContain("margin-inline-end: 16px;");
    expect(cssMedia).toContain("text-align: start;");

    const cssContainer = compileCss(root, "container");
    expect(cssContainer).toContain("padding-inline-start: 24px;");
  });
});
