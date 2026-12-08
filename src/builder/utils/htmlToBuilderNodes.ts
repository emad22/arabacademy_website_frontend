import { generateNodeId } from "../core/ids";
import type { BuilderNode } from "../core/types";
import { synthesizeMissingVars } from "./cssVars";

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

const LAYOUT_ONLY_PROPS = new Set([
  "position", "top", "right", "bottom", "left", "inset", "zIndex", "isolation",
  "display", "overflow", "overflowX", "overflowY", "boxSizing",
  "flex", "flexGrow", "flexShrink", "flexBasis", "flexDirection",
  "minWidth", "maxWidth", "minHeight", "maxHeight",
]);

/**
 * Rich-text widgets keep the paste's inner markup but not its classes (the page
 * stylesheet never loads outside the iframe). Each descendant gets only the
 * properties that differ from the outer block, minus layout leftovers.
 */
function buildInlineHtmlWithStyles(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): string {
  const baseStyle = getElStyle(el, styleMap);
  const origEls = [el, ...Array.from(el.querySelectorAll("*"))];
  const clone = el.cloneNode(true) as Element;
  const cloneEls = [clone, ...Array.from(clone.querySelectorAll("*"))];

  for (let i = 0; i < cloneEls.length; i++) {
    const node = cloneEls[i];
    node.removeAttribute("class");
    node.removeAttribute("id");
    if (i === 0) continue;

    const st = getElStyle(origEls[i], styleMap);
    const kept: Record<string, string> = {};
    for (const [prop, val] of Object.entries(st)) {
      if (LAYOUT_ONLY_PROPS.has(prop)) continue;
      if (baseStyle[prop] !== undefined && baseStyle[prop] === val) continue;
      kept[prop] = val;
    }
    if (Object.keys(kept).length > 0) node.setAttribute("style", toInlineCssString(kept));
    else node.removeAttribute("style");
  }
  return clone.innerHTML.trim();
}

function hasAbsoluteDescendants(el: Element, styleMap: WeakMap<Element, Record<string, string>>): boolean {
  return Array.from(el.children).some((c) => getElStyle(c, styleMap).position === "absolute");
}

/**
 * An absolute "visual" whose images/svgs have no source renders nothing, but as
 * a converted micro-block it still reserves a full iframe of blank space and
 * pushes the real content down. Such decorations (e.g. ornaments awaiting their
 * asset) are skipped instead.
 */
function hasRenderableVisual(el: Element): boolean {
  if (el.tagName.toLowerCase() === "img") return Boolean((el.getAttribute("src") || "").trim());
  for (const img of Array.from(el.querySelectorAll("img"))) {
    if ((img.getAttribute("src") || "").trim()) return true;
  }
  for (const svg of Array.from(el.querySelectorAll("svg"))) {
    if (svg.childElementCount > 0 || (svg.textContent || "").trim()) return true;
  }
  return false;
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

/**
 * The paste loads its webfonts (Google Fonts etc.) through <link> or @import.
 * Converted nodes leave the isolated iframe, so those stylesheets must travel
 * with the section or the text falls back to system fonts.
 */
function collectFontStylesheets(doc: Document, css: string): string[] {
  const out: string[] = [];
  const add = (href: string) => {
    const trimmed = href.trim();
    if (/^https?:\/\//i.test(trimmed) && !out.includes(trimmed)) out.push(trimmed);
  };
  doc.querySelectorAll('link[rel="stylesheet"][href]').forEach((l) => add(l.getAttribute("href") || ""));
  const importRegex = /@import\s+(?:url\()?["']?(https?:\/\/[^"')\s;]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = importRegex.exec(css)) !== null) add(m[1]);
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
    if (FLOW_BREAKING_PROPS.has(k)) continue;
    // A bare var(--token) only resolves inside the iframe whose :root declares it;
    // outside it the declaration is invalid, so leave the property to inheritance.
    if (/var\(\s*--[\w-]+\s*\)/.test(v)) continue;
    out[k] = v;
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
  const rawWidth = st.width?.trim() || el.getAttribute("width")?.trim() || "";
  const match = rawWidth && /^(\d+(?:\.\d+)?)(?:px)?$/.exec(rawWidth);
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

// ─── Responsive variants ──────────────────────────────────────────────────────
// Figma exports ship a separate mobile HTML/CSS pair (and optionally tablet).
// Converted output mirrors the Custom HTML widget: the desktop tree is hidden
// at ≤1024px and a second tree built from the mobile design takes over.

export interface ConvertVariants {
  tabletHtml?: string;
  tabletCss?: string;
  mobileHtml?: string;
  mobileCss?: string;
}

interface VariantContext {
  doc: Document;
  styleMap: WeakMap<Element, Record<string, string>>;
  css: string;
}

interface ConvertContext {
  variants: ConvertVariants;
  variant: VariantContext | null;
}

function buildVariantContext(html: string, css: string, globalCss: string): VariantContext | null {
  const trimmedHtml = html.trim();
  const trimmedCss = css.trim();
  if (!trimmedCss) return null;

  const doc = new DOMParser().parseFromString(trimmedHtml || "<body></body>", "text/html");
  const synthesized = synthesizeMissingVars([globalCss, trimmedCss]);
  const parsed = parseCss([globalCss, synthesized, trimmedCss].filter(Boolean).join("\n"));
  return { doc, styleMap: buildComputedStyleMap(doc, parsed), css: trimmedCss };
}

/** Find the same element in the variant document by class (then class token). */
function findVariantCounterpart(variant: VariantContext, el: Element): Element | null {
  const cls = (el.getAttribute("class") || "").trim();
  if (!cls) return null;
  const tokens = cls.split(/\s+/).filter((t) => /^[A-Za-z_][\w-]*$/.test(t));
  if (!tokens.length) return null;
  try {
    const compound = variant.doc.querySelector("." + tokens.join("."));
    if (compound) return compound;
  } catch {
    // fall through to first token
  }
  try {
    return variant.doc.querySelector("." + tokens[0]);
  } catch {
    return null;
  }
}

/** Outer HTML of the variant counterpart, carrying inherited typography inline. */
function variantElementHtml(variant: VariantContext, el: Element): string {
  const counterpart = findVariantCounterpart(variant, el);
  if (!counterpart) return "";
  const clone = counterpart.cloneNode(true) as HTMLElement;
  const inherited = toInlineCssString(collectInheritedStyle(counterpart, variant.styleMap));
  if (inherited) {
    const existing = clone.getAttribute("style") || "";
    clone.setAttribute("style", existing ? `${inherited}; ${existing}` : inherited);
  }
  return clone.outerHTML;
}

/**
 * An isolated visual block (Custom HTML iframe micro-block). When the paste has
 * a mobile design, the matching subtree travels with it so the block stays
 * responsive exactly like the original Custom HTML widget.
 */
function makeBlockNode(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>,
  sectionCss: string,
  globalCss: string,
  name: string,
  ctx?: ConvertContext
): BuilderNode {
  const clone = el.cloneNode(true) as HTMLElement;
  const inherited = toInlineCssString(collectInheritedStyle(el, styleMap));
  const existing = clone.getAttribute("style") || "";
  if (inherited) clone.setAttribute("style", existing ? `${inherited}; ${existing}` : inherited);

  const variant = ctx?.variant || null;
  const variantHtml = variant ? variantElementHtml(variant, el) : "";
  const variantCss = variant?.css || "";

  return {
    id: generateNodeId(),
    type: "custom-html",
    name,
    props: {
      html: clone.outerHTML,
      css: sectionCss,
      globalCss,
      renderMode: "iframe",
      tag: "div",
      width: blockPixelWidth(el, styleMap),
      ...(variantCss ? { mobileCss: variantCss } : {}),
      ...(variantHtml ? { mobileHtml: variantHtml } : {}),
    },
    style: {},
  };
}

/**
 * A pill container whose children are uniform short-text pills, one of them
 * highlighted, is a tab strip (e.g. `.tabs > .tab-msa/.tab-eca`). Converting it
 * into a Tabs widget keeps the pills clickable/editable instead of reducing
 * them to loose buttons and texts.
 */
function isTabStrip(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): { labels: string[]; activeIndex: number; els: Element[] } | null {
  const barStyle = getElStyle(el, styleMap);
  if (!barStyle.borderRadius || (!barStyle.backgroundColor && !barStyle.border)) return null;

  const tabEls = renderableChildren(el);
  if (tabEls.length < 2 || tabEls.length > 8) return null;

  for (const tabEl of tabEls) {
    const tagName = tabEl.tagName.toLowerCase();
    if (["a", "button", "img", "svg", "video", "input", "select", "textarea"].includes(tagName)) return null;
    if (tabEl.querySelector("img, svg, video, a, button, input, select, textarea")) return null;
    const label = (tabEl.textContent || "").replace(/\s+/g, " ").trim();
    if (!label || label.length > 30) return null;
    if (!getElStyle(tabEl, styleMap).borderRadius) return null;
  }

  let activeIndex = -1;
  tabEls.forEach((tabEl, idx) => {
    if (activeIndex !== -1) return;
    const bg = getElStyle(tabEl, styleMap).backgroundColor;
    if (bg && bg !== barStyle.backgroundColor) activeIndex = idx;
  });
  if (activeIndex === -1) return null;

  return {
    labels: tabEls.map((tabEl) => (tabEl.textContent || "").replace(/\s+/g, " ").trim()),
    activeIndex,
    els: tabEls,
  };
}

function tabLabelStyle(
  tabEl: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): Record<string, string> {
  const inner = tabEl.firstElementChild;
  if (!inner || inner.children.length > 0) return {};
  const st = getElStyle(inner, styleMap);
  const out: Record<string, string> = {};
  for (const prop of INHERITED_PROPS) {
    if (st[prop] !== undefined) out[prop] = st[prop];
  }
  return out;
}

function buildTabBarNode(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>
): BuilderNode | null {
  const strip = isTabStrip(el, styleMap);
  if (!strip) return null;

  const styleOf = (tabEl: Element) =>
    normalizeConvertedStyle({
      ...collectInheritedStyle(tabEl, styleMap),
      ...getElStyle(tabEl, styleMap),
      ...tabLabelStyle(tabEl, styleMap),
    });

  const activeEl = strip.els[strip.activeIndex];
  const inactiveEl = strip.els.find((tabEl, idx) => idx !== strip.activeIndex) || activeEl;

  const className = el.getAttribute("class") || undefined;
  return {
    id: generateNodeId(),
    type: "tabs",
    name: className ? `Tabs (${className})` : "Tabs",
    props: {
      styleMode: "custom",
      variant: "pills",
      initialActive: strip.activeIndex,
      tabs: strip.labels.map((label) => ({ label, cards: [] })),
      barStyle: normalizeConvertedStyle(getElStyle(el, styleMap)),
      tabStyle: styleOf(inactiveEl),
      activeTabStyle: styleOf(activeEl),
    },
    style: {},
    className,
  };
}

function convertInsideColumn(
  el: Element,
  styleMap: WeakMap<Element, Record<string, string>>,
  fullCss: string,
  globalCss: string,
  ignoreAbsolute = false,
  ctx?: ConvertContext
): BuilderNode | null {
  const tag = el.tagName.toLowerCase();
  if (["script", "style", "meta", "link", "noscript"].includes(tag)) {
    return null;
  }

  const rawStyle = { ...collectInheritedStyle(el, styleMap), ...getElStyle(el, styleMap) };
  const className = el.getAttribute("class") || undefined;
  const makeBlock = (name: string): BuilderNode =>
    makeBlockNode(el, styleMap, fullCss, globalCss, name, ctx);

  // Absolute/fixed elements sit outside normal flow. Keep visual collages
  // isolated as a micro-block; drop pure decorations so converted sections
  // don't stack them on top of the content.
  if (!ignoreAbsolute && (rawStyle.position === "absolute" || rawStyle.position === "fixed")) {
    const isVisual = tag === "svg" || tag === "img" || el.querySelector("img, svg") !== null;
    if (!isVisual) return null;
    if (!hasRenderableVisual(el)) return null;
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

  // Card thumbnail/banner boxes (e.g. .image with background-size: cover and an
  // absolute pill/tag overlay, but no <img>/<svg>) convert cleanly into an editable
  // Group column with padding instead of a Custom HTML block.
  const isOverlayMediaBox =
    flowChildren.length === 0 &&
    hasAbsoluteDescendants(el, styleMap) &&
    !el.querySelector("img, svg") &&
    Boolean(style.height || style.backgroundSize || style.backgroundImage || style.backgroundColor);

  if (isOverlayMediaBox) {
    // A collage layered only with absolute children (photo + floating cards,
    // etc.) cannot be flattened into flow: the photos and badges would stack
    // below each other and push the following rows down. Keep the whole
    // composition as one isolated visual block instead.
    const absoluteKids = allChildren.filter(
      (c) => getElStyle(c, styleMap).position === "absolute"
    );
    if (absoluteKids.length >= 2) {
      return makeBlock(className ? `Visual Block (${className})` : "Visual Block");
    }
    const overlayNodes: BuilderNode[] = [];
    for (const child of allChildren) {
      const converted = convertInsideColumn(child, styleMap, fullCss, globalCss, true, ctx);
      if (converted) overlayNodes.push(converted);
    }
    if (overlayNodes.length > 0) {
      const firstAbsStyle = getElStyle(allChildren[0], styleMap);
      const padTop = firstAbsStyle.top || "16px";
      const padLeft = firstAbsStyle.left || "16px";
      const boxPadding = style.padding || `${padTop} ${padLeft}`;
      return {
        id: generateNodeId(),
        type: "column",
        name: className ? `Group (${className})` : "Media Box",
        props: {
          verticalAlign: "top",
          padding: boxPadding,
          widthMode: "block",
        },
        style: Object.keys(style).length ? { desktop: { normal: style } } : {},
        className,
        children: overlayNodes,
      };
    }
  }

  // Preserve inline <svg> or single-subject absolute collages (e.g. photo + overlay badge)
  // as a custom-html micro-block. Multi-child layout containers (2+ flow children)
  // keep recursing so their cards and text remain editable.
  if (tag === "svg" || (flowChildren.length <= 1 && hasAbsoluteDescendants(el, styleMap))) {
    return makeBlock(
      className ? `Block (${className})` : tag === "svg" ? "SVG Graphic" : "Visual Block"
    );
  }

  // 1. Image -> image widget
  if (tag === "img") {
    const src = (el.getAttribute("src") || "").trim();
    const alt = el.getAttribute("alt") || "";
    if (!src) {
      const w = parseFloat(style.width || el.getAttribute("width") || "");
      const h = parseFloat(style.height || el.getAttribute("height") || "");
      const isSmallIcon = (w > 0 && w <= 48) || (h > 0 && h <= 48) || /\bicon/i.test(className || "");
      if (isSmallIcon || (rawStyle.position === "absolute" && rawStyle.width === "100%")) {
        return null;
      }
    }
    const imageStyle = { ...style };
    // The widget renders <figure><img>, so rounded corners only clip when the wrapper does too
    if (imageStyle.borderRadius) imageStyle.overflow = "hidden";
    return {
      id: generateNodeId(),
      type: "image",
      name: className ? `Image (${className})` : "Image",
      props: {
        src,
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
    const buttonAlign =
      rawStyle.alignSelf === "stretch" || rawStyle.width === "100%" ? "stretch" : "start";
    return {
      id: generateNodeId(),
      type: "button",
      name: `Button (${label.slice(0, 22)})`,
      props: { label, url: href, target: "_self", variant, size: "md", align: buttonAlign },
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

  // 5. Tab strip -> Tabs widget (before generic container handling)
  const tabBarNode = buildTabBarNode(el, styleMap);
  if (tabBarNode) return tabBarNode;

  // 6. Nested container — flex rows stay side-by-side, column stacks stay vertical
  const rowLayout = isFlexRow(el, styleMap);
  const children: BuilderNode[] = [];
  const convertedChildren: { source: Element; node: BuilderNode | null }[] = [];
  for (const child of childElements) {
    const converted = convertInsideColumn(child, styleMap, fullCss, globalCss, false, ctx);
    convertedChildren.push({ source: child, node: converted });
    if (converted) children.push(converted);
  }
  if (children.length === 0) return null;

  if (rowLayout) {
    for (let i = 0; i < convertedChildren.length; i++) {
      const { source, node } = convertedChildren[i];
      if (!node) continue;
      if (node.type === "column") {
        node.props = {
          ...(node.props || {}),
          widthMode: hasFlexGrow(getElStyle(source, styleMap)) ? "fill" : "auto",
        };
      } else if (node.type === "custom-html" && !blockPixelWidth(source, styleMap)) {
        // Wrap flex/grid custom-html blocks in a fill column so they share the row
        // side-by-side instead of forcing the whole row back into a single Custom HTML block.
        const idx = children.indexOf(node);
        if (idx !== -1) {
          children[idx] = {
            id: generateNodeId(),
            type: "column",
            name: source.getAttribute("class") ? `Column (${source.getAttribute("class")})` : "Visual Column",
            props: { verticalAlign: "stretch", padding: "0px", widthMode: "fill" },
            style: {},
            children: [node],
          };
        }
      }
    }
  }

  // Pills/chips and flex rows without stretch/width hug their content naturally
  const pillLike =
    Boolean(style.borderRadius) && Boolean(style.backgroundColor || style.border) && !rawStyle.width;
  const hugRow = rowLayout && !rawStyle.width && rawStyle.alignSelf !== "stretch";

  // Fixed heights + overflow:hidden on converted rows (e.g. Figma .cards { height: 562px })
  // clip cards once inner elements take builder spacing; keep it as minHeight instead.
  if (rowLayout && style.height) {
    if (!style.minHeight) style.minHeight = style.height;
    delete style.height;
  }

  return {
    id: generateNodeId(),
    type: "column",
    name: className ? `${rowLayout ? "Row" : "Group"} (${className})` : rowLayout ? "Row" : "Group",
    props: {
      verticalAlign: rowLayout ? alignItemsToVertical(rawStyle.alignItems) : "top",
      padding: rowLayout ? "0px" : style.padding || "0px",
      widthMode: pillLike || hugRow ? "auto" : "block",
      ...(rowLayout ? { direction: "row", noWrap: !(rawStyle.flexWrap || "").includes("wrap") } : {}),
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
function convertDocument(
  rawHtml: string,
  css: string,
  globalCss: string,
  ctx?: ConvertContext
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

  // Unpasted token declarations get the same synthesized fallbacks the
  // Custom HTML widget applies, so sizes/colors don't collapse.
  const synthesized = synthesizeMissingVars([globalCss, styleBlocks, css]);
  const combinedCss = [globalCss, synthesized, styleBlocks, css].filter(Boolean).join("\n");
  // Isolated blocks need the <style> blocks of the paste too, not just the CSS box
  const cssForBlocks = [styleBlocks, css].filter(Boolean).join("\n");
  const parsed = parseCss(combinedCss);

  const parser = new DOMParser();
  const doc = parser.parseFromString(cleanHtml, "text/html");
  const styleMap = buildComputedStyleMap(doc, parsed);
  const rawDoc = parser.parseFromString(rawHtml, "text/html");
  const fontLinks = collectFontStylesheets(rawDoc, combinedCss);

  const result: BuilderNode[] = [];

  for (const rootEl of Array.from(doc.body.children)) {
    if (["script", "style", "meta", "link", "noscript"].includes(rootEl.tagName.toLowerCase())) {
      continue;
    }

    const rootStyle = { ...collectInheritedStyle(rootEl, styleMap), ...getElStyle(rootEl, styleMap) };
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
          const tabBarChild = buildTabBarNode(child, styleMap);
          if (tabBarChild) {
            looseNodes.push(tabBarChild);
            continue;
          }
          const childFlowCount = renderableChildren(child).filter(
            (c) => getElStyle(c, styleMap).position !== "absolute"
          ).length;
          if (childFlowCount <= 1 && hasAbsoluteDescendants(child, styleMap)) {
            columns.push({
              id: generateNodeId(),
              type: "column",
              name: child.getAttribute("class") ? `Column (${child.getAttribute("class")})` : "Visual Column",
              props: { verticalAlign: "middle", padding: "0px", span: 6 },
              style: {},
              children: [
                makeBlockNode(
                  child,
                  styleMap,
                  cssForBlocks,
                  globalCss,
                  child.getAttribute("class") ? `Visual (${child.getAttribute("class")})` : "Visual Block",
                  ctx
                ),
              ],
            });
            continue;
          }

          const colChildren: BuilderNode[] = [];
          for (const grandChild of Array.from(child.children)) {
            const converted = convertInsideColumn(grandChild, styleMap, cssForBlocks, globalCss, false, ctx);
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
          const converted = convertInsideColumn(child, styleMap, cssForBlocks, globalCss, false, ctx);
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
        const converted = convertInsideColumn(child, styleMap, cssForBlocks, globalCss, false, ctx);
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
      const single = convertInsideColumn(rootEl, styleMap, cssForBlocks, globalCss, false, ctx);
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
          paddingPreset: rootStyle.padding ? "custom" : "none",
          paddingOverride: rootStyle.padding || undefined,
          gap: rootStyle.gap || "24px",
          verticalAlign: "middle",
          bgType: rootStyle.backgroundColor ? "color" : "none",
          bgColor: rootStyle.backgroundColor || "#ffffff",
          fontLinks: fontLinks.length > 0 ? fontLinks : undefined,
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

/**
 * Convert ANY raw HTML + CSS into clean, editable Builder V4 nodes.
 * Uses DOM querySelectorAll to resolve all CSS selectors, inline styles, and CSS variables.
 *
 * When the paste ships responsive variants (tablet/mobile HTML or CSS), the
 * output mirrors the Custom HTML widget: the desktop tree is hidden at
 * ≤1024px and separate trees built from the variant designs take over, so the
 * section keeps rendering correctly on every breakpoint without manual work.
 */
export function convertHtmlToBuilderNodes(
  rawHtml: string,
  css: string = "",
  globalCss: string = "",
  variants: ConvertVariants = {}
): BuilderNode[] {
  if (typeof window === "undefined" || !rawHtml.trim()) return [];

  const mobileHtml = (variants.mobileHtml || "").trim();
  const mobileCss = (variants.mobileCss || "").trim();
  const tabletHtml = (variants.tabletHtml || "").trim();
  const tabletCss = (variants.tabletCss || "").trim();
  const hasResponsive = Boolean(mobileHtml || mobileCss || tabletHtml || tabletCss);

  const ctx: ConvertContext | undefined = hasResponsive
    ? { variants, variant: buildVariantContext(mobileHtml, mobileCss, globalCss) }
    : undefined;

  const desktop = convertDocument(rawHtml, css, globalCss, ctx);
  if (!hasResponsive || desktop.length === 0) return desktop;

  const markHidden = (
    sections: BuilderNode[],
    hidden: NonNullable<BuilderNode["hidden"]>,
    suffix?: string
  ) => {
    for (const section of sections) {
      section.hidden = { ...(section.hidden || {}), ...hidden };
      if (suffix && section.name) section.name = `${section.name} · ${suffix}`;
    }
    return sections;
  };

  const hasTabletDesign = Boolean(tabletHtml || tabletCss);
  const responsive: BuilderNode[] = [];

  if (hasTabletDesign) {
    const tabletTree = convertDocument(tabletHtml || rawHtml, tabletCss || css, globalCss);
    markHidden(desktop, { tablet: true, mobile: true });
    markHidden(tabletTree, { desktop: true, mobile: true }, "Tablet");
    responsive.push(...tabletTree);
  } else {
    markHidden(desktop, { tablet: true, mobile: true });
  }

  if (mobileHtml || mobileCss) {
    const mobileTree = convertDocument(mobileHtml || rawHtml, mobileCss || css, globalCss);
    markHidden(mobileTree, { desktop: true, ...(hasTabletDesign ? { tablet: true } : {}) }, "Mobile");
    responsive.push(...mobileTree);
  }

  return [...desktop, ...responsive];
}
