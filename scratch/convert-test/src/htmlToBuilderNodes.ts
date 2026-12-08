import { generateNodeId } from "./ids";
import type { BuilderNode } from "./types";

interface ParsedCss {
  vars: Record<string, string>;
  rules: { selector: string; declarations: Record<string, string> }[];
  extraCss: string; // @keyframes, :hover, @media rules preserved for customCss
}

/**
 * Parse CSS variables (:root), standard rules, and extra rules (@keyframes, :hover, @media).
 */
function parseCss(cssText: string): ParsedCss {
  const vars: Record<string, string> = {};
  const rules: { selector: string; declarations: Record<string, string> }[] = [];
  const extraParts: string[] = [];

  if (!cssText) return { vars, rules, extraCss: "" };

  const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "");

  // Extract :root variables
  const rootRegex = /:root\s*\{([^}]*)\}/gi;
  let rootMatch: RegExpExecArray | null;
  while ((rootMatch = rootRegex.exec(clean)) !== null) {
    for (const d of rootMatch[1].split(";")) {
      const idx = d.indexOf(":");
      if (idx === -1) continue;
      const k = d.slice(0, idx).trim();
      const v = d.slice(idx + 1).trim();
      if (k.startsWith("--") && v) vars[k] = v;
    }
  }

  // Preserve @keyframes and @media blocks verbatim
  const atBlockRegex = /@(?:keyframes|media)[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/gi;
  let atMatch: RegExpExecArray | null;
  while ((atMatch = atBlockRegex.exec(clean)) !== null) {
    const resolved = atMatch[0].replace(
      /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
      (_m, varName) => vars[varName] || _m
    );
    extraParts.push(resolved);
  }

  // Strip @keyframes / @media / :root before parsing standard selector rules
  const flatCss = clean
    .replace(atBlockRegex, "")
    .replace(/:root\s*\{[^}]*\}/gi, "");

  const ruleRegex = /([^{}]+)\{([^}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(flatCss)) !== null) {
    const rawSelector = match[1].trim();
    const body = match[2];
    if (!rawSelector || rawSelector.startsWith("@")) continue;

    // Keep pseudo-class rules (:hover, :focus, ::before, ::after) in extraCss
    if (/:hover|:focus|:active|::before|::after/i.test(rawSelector)) {
      const resolvedBody = body.replace(
        /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
        (_m, varName) => vars[varName] || _m
      );
      extraParts.push(`${rawSelector} { ${resolvedBody} }`);
      continue;
    }

    const declarations: Record<string, string> = {};
    for (const decl of body.split(";")) {
      const idx = decl.indexOf(":");
      if (idx === -1) continue;
      const rawProp = decl.slice(0, idx).trim();
      let rawVal = decl.slice(idx + 1).trim();
      if (!rawProp || !rawVal) continue;

      rawVal = rawVal.replace(
        /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
        (_m, varName) => vars[varName] || _m
      );
      const camelProp = rawProp.replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
      declarations[camelProp] = rawVal;
    }

    if (Object.keys(declarations).length > 0) {
      for (const sel of rawSelector.split(",")) {
        const trimmedSel = sel.trim();
        if (trimmedSel) rules.push({ selector: trimmedSel, declarations });
      }
    }
  }

  return { vars, rules, extraCss: extraParts.join("\n") };
}

function parseInlineStyleAttr(styleAttr: string | null, vars: Record<string, string>): Record<string, string> {
  if (!styleAttr) return {};
  const result: Record<string, string> = {};
  for (const decl of styleAttr.split(";")) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const rawProp = decl.slice(0, idx).trim();
    let rawVal = decl.slice(idx + 1).trim();
    if (!rawProp || !rawVal) continue;
    rawVal = rawVal.replace(/var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g, (_m, varName) => vars[varName] || _m);
    const camelProp = rawProp.replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
    result[camelProp] = rawVal;
  }
  return result;
}

/**
 * Resolve all matching CSS rules onto each DOM element using querySelectorAll
 * so compound selectors (.hero .title, h1, .card > p) all resolve accurately.
 */
function buildComputedStyleMap(
  doc: Document,
  parsed: ParsedCss
): WeakMap<Element, Record<string, string>> {
  const map = new WeakMap<Element, Record<string, string>>();

  for (const rule of parsed.rules) {
    try {
      const matched = doc.querySelectorAll(rule.selector);
      for (const el of Array.from(matched)) {
        const existing = map.get(el) || {};
        map.set(el, { ...existing, ...rule.declarations });
      }
    } catch {
      // Ignore invalid/unsupported selectors
    }
  }

  // Inline style="" takes highest priority
  for (const el of Array.from(doc.body.querySelectorAll("[style]"))) {
    const inline = parseInlineStyleAttr(el.getAttribute("style"), parsed.vars);
    if (Object.keys(inline).length > 0) {
      const existing = map.get(el) || {};
      map.set(el, { ...existing, ...inline });
    }
  }

  return map;
}

function getElStyle(el: Element, styleMap: WeakMap<Element, Record<string, string>>): Record<string, string> {
  return styleMap.get(el) || {};
}

function toInlineCssString(styleObj: Record<string, string>): string {
  return Object.entries(styleObj)
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${v}`)
    .join("; ");
}

function buildInlineHtmlWithStyles(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): string {
  const origEls = [el, ...Array.from(el.querySelectorAll("*"))];
  const clone = el.cloneNode(true) as Element;
  const cloneEls = [clone, ...Array.from(clone.querySelectorAll("*"))];

  for (let i = 0; i < cloneEls.length; i++) {
    const st = getElStyle(origEls[i], styleMap);
    if (Object.keys(st).length > 0) {
      const existing = cloneEls[i].getAttribute("style") || "";
      cloneEls[i].setAttribute("style", `${toInlineCssString(st)}${existing ? `; ${existing}` : ""}`);
    }
  }
  return clone.innerHTML.trim();
}

function hasAbsoluteDescendants(el: Element, styleMap: WeakMap<Element, Record<string, string>>): boolean {
  return Array.from(el.children).some((c) => getElStyle(c, styleMap).position === "absolute");
}

// The builder page never loads the pasted stylesheet, so typography inherited
// through ancestors must be copied onto converted nodes (and fragment roots).
const INHERITED_PROPS = [
  "color", "fontFamily", "fontSize", "fontStyle", "fontWeight", "lineHeight",
  "letterSpacing", "textAlign", "textTransform", "direction", "fontVariant", "whiteSpace",
];

function collectInheritedStyle(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): Record<string, string> {
  const chain: Element[] = [];
  let cur: Element | null = el;
  while (cur && cur.tagName.toLowerCase() !== "body") {
    chain.unshift(cur);
    cur = cur.parentElement;
  }
  const out: Record<string, string> = {};
  for (const node of chain) {
    const st = getElStyle(node, styleMap);
    for (const prop of INHERITED_PROPS) {
      if (st[prop] !== undefined) out[prop] = st[prop];
    }
  }
  return out;
}

const FLOW_BREAKING_PROPS = new Set([
  "position", "top", "right", "bottom", "left", "inset", "zIndex", "float",
  "flex", "flexGrow", "flexShrink", "flexBasis", "alignSelf", "order",
  "transform", "transition",
]);

/**
 * Styles for editable nodes must be flow-safe: positioning/flex leftovers taken
 * from the source page would make converted widgets overlap or ignore their
 * column, and fixed pixel widths (e.g. 1312px Figma frames) would overflow.
 */
function normalizeConvertedStyle(style: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(style)) {
    if (!FLOW_BREAKING_PROPS.has(k)) out[k] = v;
  }
  const widthMatch = out.width && /^(\d+(?:\.\d+)?)px$/.test(out.width) ? parseFloat(out.width) : 0;
  if (widthMatch > 720) {
    out.maxWidth = out.width;
    out.width = "100%";
    out.marginLeft = "auto";
    out.marginRight = "auto";
  }
  if (out.minWidth && /^(\d+(?:\.\d+)?)px$/.test(out.minWidth) && parseFloat(out.minWidth) > 720) {
    delete out.minWidth;
  }
  return out;
}

const NON_RENDERED_TAGS = new Set(["script", "style", "meta", "link", "noscript"]);

function renderableChildren(el: Element): Element[] {
  return Array.from(el.children).filter((c) => !NON_RENDERED_TAGS.has(c.tagName.toLowerCase()));
}

/**
 * True when the element lays its children out side by side. Rows must stay rows
 * after conversion — turning them into plain columns stacks the copy, header
 * bars and tab strips that Figma exports rely on.
 */
function isFlexRow(el: Element, styleMap: WeakMap<Element, Record<string, string>>): boolean {
  const st = getElStyle(el, styleMap);
  const display = (st.display || "").toLowerCase();
  if (!display.includes("flex") && !display.includes("grid")) return false;
  if (renderableChildren(el).length < 2) return false;
  if (display.includes("grid")) return true;
  const direction = (st.flexDirection || "row").toLowerCase();
  return direction.startsWith("row");
}

function hasFlexGrow(style: Record<string, string>): boolean {
  const grow = parseFloat(style.flex || "");
  if (!Number.isNaN(grow) && grow > 0) return true;
  const growProp = parseFloat(style.flexGrow || "");
  return !Number.isNaN(growProp) && growProp > 0;
}

/** Fixed pixel width an isolated block can safely keep inside a row. */
function blockPixelWidth(el: Element, styleMap: WeakMap<Element, Record<string, string>>): string {
  const st = getElStyle(el, styleMap);
  const match = st.width && /^(\d+(?:\.\d+)?)px$/.exec(st.width.trim());
  if (!match) return "";
  const width = parseFloat(match[1]);
  return width > 0 && width <= 720 ? `${width}px` : "";
}

function alignItemsToVertical(value?: string): "stretch" | "middle" | "top" | "bottom" {
  const v = (value || "").toLowerCase();
  if (v.includes("center")) return "middle";
  if (v.includes("flex-end") || v.includes("end")) return "bottom";
  if (v.includes("flex-start") || v.includes("start")) return "top";
  return "middle";
}

function convertInsideColumn(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>,
  fullCss: string,
  globalCss: string
): BuilderNode | null {
  const tag = el.tagName.toLowerCase();
  if (["script", "style", "meta", "link", "noscript"].includes(tag)) {
    return null;
  }

  const rawStyle = { ...collectInheritedStyle(el, styleMap), ...getElStyle(el, styleMap) };
  const className = el.getAttribute("class") || undefined;
  const makeBlock = (name: string): BuilderNode => {
    const clone = el.cloneNode(true) as HTMLElement;
    const inherited = toInlineCssString(collectInheritedStyle(el, styleMap));
    const existing = clone.getAttribute("style") || "";
    if (inherited) clone.setAttribute("style", existing ? `${inherited}; ${existing}` : inherited);
    return {
      id: generateNodeId(),
      type: "custom-html",
      name,
      props: {
        html: clone.outerHTML,
        css: fullCss,
        globalCss,
        renderMode: "iframe",
        tag: "div",
        width: blockPixelWidth(el, styleMap),
      },
      style: {},
    };
  };

  // Absolute/fixed elements sit outside normal flow. Keep visual collages
  // isolated as a micro-block; drop pure decorations so converted sections
  // don't stack them on top of the content.
  if (rawStyle.position === "absolute" || rawStyle.position === "fixed") {
    const isVisual = tag === "svg" || tag === "img" || el.querySelector("img, svg") !== null;
    if (!isVisual) return null;
    return makeBlock(className ? `Visual (${className})` : "Visual Block");
  }

  const style = normalizeConvertedStyle(rawStyle);

  // CTA wrapper: one in-flow button plus out-of-flow decorations (hover
  // tooltip, arrow icon). Convert the real button so rows of CTAs stay editable.
  const allChildren = Array.from(el.children);
  const flowChildren = allChildren.filter((c) => getElStyle(c, styleMap).position !== "absolute");
  if (allChildren.length > flowChildren.length && flowChildren.length === 1) {
    const cta = flowChildren[0];
    const ctaText = (cta.textContent || "").replace(/\s+/g, " ").trim();
    const ctaStyle = normalizeConvertedStyle(getElStyle(cta, styleMap));
    if (ctaText && ctaText.length <= 60 && (Boolean(ctaStyle.backgroundColor) || Boolean(ctaStyle.border))) {
      const href =
        el.getAttribute("data-aa-href") ||
        cta.getAttribute("data-aa-href") ||
        el.querySelector("a[href]")?.getAttribute("href") ||
        "#";
      const buttonStyle = { ...ctaStyle };
      delete buttonStyle.padding;
      return {
        id: generateNodeId(),
        type: "button",
        name: `Button (${ctaText.slice(0, 22)})`,
        props: {
          label: ctaText,
          url: href,
          target: "_self",
          variant: ctaStyle.backgroundColor ? "solid" : "outline",
          size: "md",
          align: "start",
        },
        style: Object.keys(buttonStyle).length ? { desktop: { normal: buttonStyle } } : {},
        className,
      };
    }
  }

  // Preserve inline <svg> or absolute-positioned collages intact as custom-html micro-block
  if (tag === "svg" || hasAbsoluteDescendants(el, styleMap)) {
    return makeBlock(
      className ? `Block (${className})` : tag === "svg" ? "SVG Graphic" : "Visual Block"
    );
  }

  // 1. Image -> image widget
  if (tag === "img") {
    const src = el.getAttribute("src") || "";
    const alt = el.getAttribute("alt") || "";
    if (!src && rawStyle.position === "absolute" && rawStyle.width === "100%") {
      return null;
    }
    const imageStyle = { ...style };
    // The widget renders <figure><img>, so rounded corners only clip when the wrapper does too
    if (imageStyle.borderRadius) imageStyle.overflow = "hidden";
    return {
      id: generateNodeId(),
      type: "image",
      name: className ? `Image (${className})` : "Image",
      props: {
        src: src || "/images/placeholder.jpg",
        alt,
        objectFit: (style.objectFit as "cover" | "contain") || "contain",
      },
      style: Object.keys(imageStyle).length ? { desktop: { normal: imageStyle } } : {},
      className,
    };
  }

  // 2. Empty decorative div -> keep its visual box
  const childElements = Array.from(el.children);
  const textContent = (el.textContent || "").trim();
  if (childElements.length === 0 && !textContent) {
    if (style.backgroundColor || style.backgroundImage || style.border || style.width || style.height) {
      return {
        id: generateNodeId(),
        type: "spacer",
        name: className ? `Shape (${className})` : "Decorative Box",
        props: { height: style.height || "40px" },
        style: { desktop: { normal: style } },
        className,
      };
    }
    return null;
  }

  // 3. Button-like element
  const labelOnlyChildren = childElements.every((c) => {
    const childTag = c.tagName.toLowerCase();
    return (
      ["span", "b", "strong", "i", "em", "br", "small", "img", "svg"].includes(childTag) ||
      (c.getAttribute("class") || "").split(/\s+/).includes("label")
    );
  });
  const isButtonLikeDiv =
    tag === "div" &&
    textContent.length > 0 &&
    textContent.length <= 45 &&
    labelOnlyChildren &&
    Boolean(style.borderRadius) &&
    (Boolean(style.backgroundColor) || Boolean(style.border));

  if (tag === "a" || tag === "button" || isButtonLikeDiv) {
    const label = textContent || "Click Here";
    const href = el.getAttribute("href") || "#";
    const variant = style.backgroundColor ? "solid" : style.border ? "outline" : "link";
    // The button widget pads its inner anchor; wrapper padding would double it
    const buttonStyle = { ...style };
    delete buttonStyle.padding;
    return {
      id: generateNodeId(),
      type: "button",
      name: `Button (${label.slice(0, 22)})`,
      props: { label, url: href, target: "_self", variant, size: "md", align: "start" },
      style: Object.keys(buttonStyle).length ? { desktop: { normal: buttonStyle } } : {},
      className,
    };
  }

  // 4. Headings / rich inline text
  const onlyInlineChildren =
    childElements.length > 0 &&
    childElements.every((c) => ["span", "b", "strong", "i", "em", "br", "small"].includes(c.tagName.toLowerCase()));

  if (/^h[1-6]$/.test(tag) || el.classList.contains("title") || childElements.length === 0 || onlyInlineChildren) {
    if (!textContent) return null;

    if (onlyInlineChildren) {
      return {
        id: generateNodeId(),
        type: "text",
        name: className ? `Rich Text (${className})` : "Rich Text",
        props: { html: buildInlineHtmlWithStyles(el, styleMap) },
        style: Object.keys(style).length ? { desktop: { normal: style } } : {},
        className,
      };
    }

    if (/^h[1-6]$/.test(tag)) {
      return {
        id: generateNodeId(),
        type: "heading",
        name: `Heading (${tag.toUpperCase()})`,
        props: {
          text: textContent,
          tag,
          align: (style.textAlign as "left" | "center" | "right") || "left",
        },
        style: Object.keys(style).length ? { desktop: { normal: style } } : {},
        className,
      };
    }

    return {
      id: generateNodeId(),
      type: "text",
      name: className ? `Text (${className})` : "Text",
      props: { html: buildInlineHtmlWithStyles(el, styleMap) || textContent },
      style: Object.keys(style).length ? { desktop: { normal: style } } : {},
      className,
    };
  }

  // 5. Nested container — flex rows stay side-by-side, column stacks stay vertical
  const rowLayout = isFlexRow(el, styleMap);
  const children: BuilderNode[] = [];
  const convertedChildren: { source: Element; node: BuilderNode | null }[] = [];
  for (const child of childElements) {
    const converted = convertInsideColumn(child, styleMap, fullCss, globalCss);
    convertedChildren.push({ source: child, node: converted });
    if (converted) children.push(converted);
  }
  if (children.length === 0) return null;

  if (rowLayout) {
    // An isolated block without an intrinsic width fills the row and pushes
    // everything else onto a second line — such rows stay one visual block.
    const breaksRow = convertedChildren.some(
      ({ source, node }) => node?.type === "custom-html" && !blockPixelWidth(source, styleMap)
    );
    if (breaksRow) {
      return makeBlock(className ? `Row (${className})` : "Visual Row");
    }
    for (const { source, node } of convertedChildren) {
      if (node?.type === "column") {
        node.props = {
          ...(node.props || {}),
          widthMode: hasFlexGrow(getElStyle(source, styleMap)) ? "fill" : "auto",
        };
      }
    }
  }

  // Pills/chips (background or border + rounded + no width) hug their text
  const pillLike =
    Boolean(style.borderRadius) && Boolean(style.backgroundColor || style.border) && !rawStyle.width;

  return {
    id: generateNodeId(),
    type: "column",
    name: className ? `${rowLayout ? "Row" : "Group"} (${className})` : rowLayout ? "Row" : "Group",
    props: {
      verticalAlign: rowLayout ? alignItemsToVertical(rawStyle.alignItems) : "top",
      padding: rowLayout ? "0px" : style.padding || "0px",
      widthMode: pillLike ? "auto" : "block",
      ...(rowLayout ? { direction: "row" } : {}),
    },
    style: Object.keys(style).length ? { desktop: { normal: style } } : {},
    className,
    children,
  };
}

/**
 * Convert ANY raw HTML + CSS into clean, editable Builder V4 nodes.
 * Uses DOM querySelectorAll to resolve all CSS selectors, inline styles, and CSS variables.
 */
export function convertHtmlToBuilderNodes(
  rawHtml: string,
  css: string = "",
  globalCss: string = ""
): BuilderNode[] {
  if (typeof window === "undefined" || !rawHtml.trim()) return [];

  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const cleanHtml = bodyMatch
    ? bodyMatch[1]
    : rawHtml
        .replace(/<!doctype[^>]*>/gi, "")
        .replace(/<\/?html[^>]*>/gi, "")
        .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");

  const styleBlocks = (rawHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [])
    .map((s) => s.replace(/<\/?style[^>]*>/gi, ""))
    .join("\n");

  const combinedCss = [globalCss, styleBlocks, css].filter(Boolean).join("\n");
  // Isolated blocks need the <style> blocks of the paste too, not just the CSS box
  const cssForBlocks = [styleBlocks, css].filter(Boolean).join("\n");
  const parsed = parseCss(combinedCss);

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanHtml, "text/html");
  const styleMap = buildComputedStyleMap(doc, parsed);

  const result: BuilderNode[] = [];

  for (const rootEl of Array.from(doc.body.children)) {
    if (["script", "style", "meta", "link", "noscript"].includes(rootEl.tagName.toLowerCase())) {
      continue;
    }

    const rootStyle = getElStyle(rootEl, styleMap);
    const rootClass = rootEl.getAttribute("class") || undefined;
    const childEls = renderableChildren(rootEl);

    const columns: BuilderNode[] = [];
    // Only true row/grid wrappers become side-by-side columns. A column flex
    // (the common Figma root) must stack, otherwise children end up squeezed
    // into half-width columns.
    const isRowLayout = isFlexRow(rootEl, styleMap);

    if (isRowLayout) {
      const looseNodes: BuilderNode[] = [];
      for (const child of childEls) {
        const childTag = child.tagName.toLowerCase();
        const childStyle = normalizeConvertedStyle(getElStyle(child, styleMap));
        const isContainer = child.children.length > 0 && childTag !== "a" && childTag !== "button" && childTag !== "svg";

        if (isContainer) {
          if (hasAbsoluteDescendants(child, styleMap)) {
            columns.push({
              id: generateNodeId(),
              type: "column",
              name: child.getAttribute("class") ? `Column (${child.getAttribute("class")})` : "Visual Column",
              props: { verticalAlign: "middle", padding: "0px", span: 6 },
              style: {},
              children: [
                {
                  id: generateNodeId(),
                  type: "custom-html",
                  name: child.getAttribute("class") ? `Visual (${child.getAttribute("class")})` : "Visual Block",
                  props: {
                    html: child.outerHTML,
                    css: cssForBlocks,
                    globalCss,
                    renderMode: "iframe",
                    tag: "div",
                    width: blockPixelWidth(child, styleMap),
                  },
                  style: {},
                },
              ],
            });
            continue;
          }

          const colChildren: BuilderNode[] = [];
          for (const grandChild of Array.from(child.children)) {
            const converted = convertInsideColumn(grandChild, styleMap, cssForBlocks, globalCss);
            if (converted) colChildren.push(converted);
          }
          if (colChildren.length > 0) {
            columns.push({
              id: generateNodeId(),
              type: "column",
              name: child.getAttribute("class") ? `Column (${child.getAttribute("class")})` : "Column",
              props: { verticalAlign: "middle", padding: "0px", span: 6 },
              style: Object.keys(childStyle).length ? { desktop: { normal: childStyle } } : {},
              className: child.getAttribute("class") || undefined,
              children: colChildren,
            });
          }
        } else {
          const converted = convertInsideColumn(child, styleMap, cssForBlocks, globalCss);
          if (converted) looseNodes.push(converted);
        }
      }

      if (looseNodes.length > 0) {
        if (columns.length > 0) {
          columns[0].children = [...(columns[0].children || []), ...looseNodes];
        } else {
          columns.push({
            id: generateNodeId(),
            type: "column",
            name: "Main Column",
            props: { verticalAlign: "top", padding: "0px" },
            style: {},
            children: looseNodes,
          });
        }
      }
    } else {
      const stack: BuilderNode[] = [];
      for (const child of childEls) {
        const converted = convertInsideColumn(child, styleMap, cssForBlocks, globalCss);
        if (converted) stack.push(converted);
      }
      if (stack.length > 0) {
        columns.push({
          id: generateNodeId(),
          type: "column",
          name: rootClass ? `Column (${rootClass})` : "Main Column",
          props: { verticalAlign: "stretch", padding: "0px", span: 12 },
          style: {},
          children: stack,
        });
      }
    }

    if (columns.length === 0) {
      const single = convertInsideColumn(rootEl, styleMap, cssForBlocks, globalCss);
      if (single) {
        columns.push({
          id: generateNodeId(),
          type: "column",
          name: "Column",
          props: { verticalAlign: "top", padding: "0px" },
          style: {},
          children: [single],
        });
      }
    }

    if (columns.length > 0) {
      const colCount = Math.min(4, columns.length);
      const colSpan = Math.max(1, Math.floor(12 / colCount));
      for (const col of columns) {
        col.props = { ...(col.props || {}), span: colSpan, padding: "0px" };
      }

      result.push({
        id: generateNodeId(),
        type: "section",
        name: rootClass ? `Section (${rootClass})` : "Converted Section",
        props: {
          layout: colCount === 2 ? "2-equal" : colCount === 3 ? "3-equal" : "1",
          columns: colCount,
          contentWidth: "full",
          paddingPreset: "none",
          paddingOverride: rootStyle.padding || undefined,
          gap: rootStyle.gap || "24px",
          verticalAlign: "middle",
          bgType: rootStyle.backgroundColor ? "color" : "none",
          bgColor: rootStyle.backgroundColor || "#ffffff",
        },
        style: Object.keys(rootStyle).length ? { desktop: { normal: rootStyle } } : {},
        customCss: parsed.extraCss || undefined,
        className: rootClass,
        children: columns,
      });
    }
  }

  return result;
}
