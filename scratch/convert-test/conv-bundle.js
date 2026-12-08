"use strict";
var AAConv = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/builder/utils/htmlToBuilderNodes.ts
  var htmlToBuilderNodes_exports = {};
  __export(htmlToBuilderNodes_exports, {
    convertHtmlToBuilderNodes: () => convertHtmlToBuilderNodes
  });

  // src/builder/core/ids.ts
  function generateNodeId() {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const alphanum = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = chars[Math.floor(Math.random() * chars.length)];
    for (let i = 1; i < 10; i++) {
      result += alphanum[Math.floor(Math.random() * alphanum.length)];
    }
    return result;
  }

  // src/builder/utils/cssVars.ts
  var COLOR_TOKEN_FALLBACKS = {
    "--color-black": "#000000",
    "--color-white": "#ffffff",
    "--color-gray": "#1d242e",
    "--color-darkslategray": "#4a5462",
    "--color-slategray": "#64748b",
    "--color-lightgray": "#f3f4f6",
    "--color-gainsboro": "#e5e7eb",
    "--color-whitesmoke": "#f8f9fb",
    "--color-whitesmoke-100": "#f8f9fb",
    "--color-whitesmoke-200": "#eef0f3",
    "--color-indianred": "#aa3a53",
    "--color-palevioletred": "#bf6a7d"
  };
  function synthesizeMissingVars(cssList) {
    const all = cssList.filter(Boolean).join("\n");
    if (!all) return "";
    const values = /* @__PURE__ */ new Map();
    const defRe = /(--[a-z0-9-]+)\s*:\s*([^;{}]+)/gi;
    let m;
    while (m = defRe.exec(all)) values.set(m[1].toLowerCase(), m[2].trim());
    const used = /* @__PURE__ */ new Set();
    const useRe = /var\(\s*(--[a-z0-9-]+)/gi;
    while (m = useRe.exec(all)) used.add(m[1].toLowerCase());
    const decls = [];
    used.forEach((name) => {
      if (values.has(name)) return;
      if (name.startsWith("--color-")) {
        const base = name.slice("--color-".length);
        const candidates = Array.from(values.keys()).filter((key) => key.startsWith(`--color-${base}-`)).sort();
        if (candidates.length) {
          decls.push(`${name}: ${values.get(candidates[0])}`);
          return;
        }
        const family = name.replace(/-\d+$/, "");
        const fallback = COLOR_TOKEN_FALLBACKS[name] || COLOR_TOKEN_FALLBACKS[family];
        if (fallback) {
          decls.push(`${name}: ${fallback}`);
          return;
        }
        if (/^[a-z]+$/.test(base) && typeof CSS !== "undefined" && CSS.supports("color", base)) {
          decls.push(`${name}: ${base}`);
        }
        return;
      }
      if (name.startsWith("--font-")) {
        const family = name.slice("--font-".length).split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
        decls.push(`${name}: "${family}", Arial, sans-serif`);
        return;
      }
      const numeric = name.match(/^--[a-z-]+?-(\d+(?:\.\d+)?)$/);
      if (!numeric) return;
      if (name.startsWith("--opacity-")) {
        const n = Number(numeric[1]);
        decls.push(`${name}: ${n > 1 ? n / 100 : n}`);
        return;
      }
      decls.push(`${name}: ${numeric[1]}px`);
    });
    return decls.length ? `:root {
${decls.map((d) => `  ${d};`).join("\n")}
}` : "";
  }

  // src/builder/utils/htmlToBuilderNodes.ts
  function parseCss(cssText) {
    const vars = {};
    const rules = [];
    const extraParts = [];
    if (!cssText) return { vars, rules, extraCss: "" };
    const clean = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
    const rootRegex = /:root\s*\{([^}]*)\}/gi;
    let rootMatch;
    while ((rootMatch = rootRegex.exec(clean)) !== null) {
      for (const d of rootMatch[1].split(";")) {
        const idx = d.indexOf(":");
        if (idx === -1) continue;
        const k = d.slice(0, idx).trim();
        const v = d.slice(idx + 1).trim();
        if (k.startsWith("--") && v) vars[k] = v;
      }
    }
    const atBlockRegex = /@(?:keyframes|media)[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/gi;
    let atMatch;
    while ((atMatch = atBlockRegex.exec(clean)) !== null) {
      const resolved = atMatch[0].replace(
        /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
        (_m, varName) => vars[varName] || _m
      );
      extraParts.push(resolved);
    }
    const flatCss = clean.replace(atBlockRegex, "").replace(/:root\s*\{[^}]*\}/gi, "");
    const ruleRegex = /([^{}]+)\{([^}]*)\}/g;
    let match;
    while ((match = ruleRegex.exec(flatCss)) !== null) {
      const rawSelector = match[1].trim();
      const body = match[2];
      if (!rawSelector || rawSelector.startsWith("@")) continue;
      if (/:hover|:focus|:active|::before|::after/i.test(rawSelector)) {
        const resolvedBody = body.replace(
          /var\(\s*(--[a-zA-Z0-9_-]+)\s*\)/g,
          (_m, varName) => vars[varName] || _m
        );
        extraParts.push(`${rawSelector} { ${resolvedBody} }`);
        continue;
      }
      const declarations = {};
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
  function parseInlineStyleAttr(styleAttr, vars) {
    if (!styleAttr) return {};
    const result = {};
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
  function buildComputedStyleMap(doc, parsed) {
    const map = /* @__PURE__ */ new WeakMap();
    for (const rule of parsed.rules) {
      try {
        const matched = doc.querySelectorAll(rule.selector);
        for (const el of Array.from(matched)) {
          const existing = map.get(el) || {};
          map.set(el, { ...existing, ...rule.declarations });
        }
      } catch {
      }
    }
    for (const el of Array.from(doc.body.querySelectorAll("[style]"))) {
      const inline = parseInlineStyleAttr(el.getAttribute("style"), parsed.vars);
      if (Object.keys(inline).length > 0) {
        const existing = map.get(el) || {};
        map.set(el, { ...existing, ...inline });
      }
    }
    return map;
  }
  function getElStyle(el, styleMap) {
    return styleMap.get(el) || {};
  }
  function toInlineCssString(styleObj) {
    return Object.entries(styleObj).map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${v}`).join("; ");
  }
  var LAYOUT_ONLY_PROPS = /* @__PURE__ */ new Set([
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "inset",
    "zIndex",
    "isolation",
    "display",
    "overflow",
    "overflowX",
    "overflowY",
    "boxSizing",
    "flex",
    "flexGrow",
    "flexShrink",
    "flexBasis",
    "flexDirection",
    "minWidth",
    "maxWidth",
    "minHeight",
    "maxHeight"
  ]);
  function buildInlineHtmlWithStyles(el, styleMap) {
    const baseStyle = getElStyle(el, styleMap);
    const origEls = [el, ...Array.from(el.querySelectorAll("*"))];
    const clone = el.cloneNode(true);
    const cloneEls = [clone, ...Array.from(clone.querySelectorAll("*"))];
    for (let i = 0; i < cloneEls.length; i++) {
      const node = cloneEls[i];
      node.removeAttribute("class");
      node.removeAttribute("id");
      if (i === 0) continue;
      const st = getElStyle(origEls[i], styleMap);
      const kept = {};
      for (const [prop, val] of Object.entries(st)) {
        if (LAYOUT_ONLY_PROPS.has(prop)) continue;
        if (baseStyle[prop] !== void 0 && baseStyle[prop] === val) continue;
        kept[prop] = val;
      }
      if (Object.keys(kept).length > 0) node.setAttribute("style", toInlineCssString(kept));
      else node.removeAttribute("style");
    }
    return clone.innerHTML.trim();
  }
  function hasAbsoluteDescendants(el, styleMap) {
    return Array.from(el.children).some((c) => getElStyle(c, styleMap).position === "absolute");
  }
  function hasRenderableVisual(el) {
    if (el.tagName.toLowerCase() === "img") return Boolean((el.getAttribute("src") || "").trim());
    for (const img of Array.from(el.querySelectorAll("img"))) {
      if ((img.getAttribute("src") || "").trim()) return true;
    }
    for (const svg of Array.from(el.querySelectorAll("svg"))) {
      if (svg.childElementCount > 0 || (svg.textContent || "").trim()) return true;
    }
    return false;
  }
  var INHERITED_PROPS = [
    "color",
    "fontFamily",
    "fontSize",
    "fontStyle",
    "fontWeight",
    "lineHeight",
    "letterSpacing",
    "textAlign",
    "textTransform",
    "direction",
    "fontVariant",
    "whiteSpace"
  ];
  function collectInheritedStyle(el, styleMap) {
    const chain = [];
    let cur = el;
    while (cur && cur.tagName.toLowerCase() !== "body") {
      chain.unshift(cur);
      cur = cur.parentElement;
    }
    const out = {};
    for (const node of chain) {
      const st = getElStyle(node, styleMap);
      for (const prop of INHERITED_PROPS) {
        if (st[prop] !== void 0) out[prop] = st[prop];
      }
    }
    return out;
  }
  function collectFontStylesheets(doc, css) {
    const out = [];
    const add = (href) => {
      const trimmed = href.trim();
      if (/^https?:\/\//i.test(trimmed) && !out.includes(trimmed)) out.push(trimmed);
    };
    doc.querySelectorAll('link[rel="stylesheet"][href]').forEach((l) => add(l.getAttribute("href") || ""));
    const importRegex = /@import\s+(?:url\()?["']?(https?:\/\/[^"')\s;]+)/gi;
    let m;
    while ((m = importRegex.exec(css)) !== null) add(m[1]);
    return out;
  }
  var FLOW_BREAKING_PROPS = /* @__PURE__ */ new Set([
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "inset",
    "zIndex",
    "float",
    "flex",
    "flexGrow",
    "flexShrink",
    "flexBasis",
    "alignSelf",
    "order",
    "transform",
    "transition"
  ]);
  function normalizeConvertedStyle(style) {
    const out = {};
    for (const [k, v] of Object.entries(style)) {
      if (FLOW_BREAKING_PROPS.has(k)) continue;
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
  var NON_RENDERED_TAGS = /* @__PURE__ */ new Set(["script", "style", "meta", "link", "noscript"]);
  function renderableChildren(el) {
    return Array.from(el.children).filter((c) => !NON_RENDERED_TAGS.has(c.tagName.toLowerCase()));
  }
  function isFlexRow(el, styleMap) {
    const st = getElStyle(el, styleMap);
    const display = (st.display || "").toLowerCase();
    if (!display.includes("flex") && !display.includes("grid")) return false;
    if (renderableChildren(el).length < 2) return false;
    if (display.includes("grid")) return true;
    const direction = (st.flexDirection || "row").toLowerCase();
    return direction.startsWith("row");
  }
  function hasFlexGrow(style) {
    const grow = parseFloat(style.flex || "");
    if (!Number.isNaN(grow) && grow > 0) return true;
    const growProp = parseFloat(style.flexGrow || "");
    return !Number.isNaN(growProp) && growProp > 0;
  }
  function blockPixelWidth(el, styleMap) {
    const st = getElStyle(el, styleMap);
    const rawWidth = st.width?.trim() || el.getAttribute("width")?.trim() || "";
    const match = rawWidth && /^(\d+(?:\.\d+)?)(?:px)?$/.exec(rawWidth);
    if (!match) return "";
    const width = parseFloat(match[1]);
    return width > 0 && width <= 720 ? `${width}px` : "";
  }
  function alignItemsToVertical(value) {
    const v = (value || "").toLowerCase();
    if (v.includes("center")) return "middle";
    if (v.includes("flex-end") || v.includes("end")) return "bottom";
    if (v.includes("flex-start") || v.includes("start")) return "top";
    return "middle";
  }
  function buildVariantContext(html, css, globalCss) {
    const trimmedHtml = html.trim();
    const trimmedCss = css.trim();
    if (!trimmedCss) return null;
    const doc = new DOMParser().parseFromString(trimmedHtml || "<body></body>", "text/html");
    const synthesized = synthesizeMissingVars([globalCss, trimmedCss]);
    const parsed = parseCss([globalCss, synthesized, trimmedCss].filter(Boolean).join("\n"));
    return { doc, styleMap: buildComputedStyleMap(doc, parsed), css: trimmedCss };
  }
  function findVariantCounterpart(variant, el) {
    const cls = (el.getAttribute("class") || "").trim();
    if (!cls) return null;
    const tokens = cls.split(/\s+/).filter((t) => /^[A-Za-z_][\w-]*$/.test(t));
    if (!tokens.length) return null;
    try {
      const compound = variant.doc.querySelector("." + tokens.join("."));
      if (compound) return compound;
    } catch {
    }
    try {
      return variant.doc.querySelector("." + tokens[0]);
    } catch {
      return null;
    }
  }
  function variantElementHtml(variant, el) {
    const counterpart = findVariantCounterpart(variant, el);
    if (!counterpart) return "";
    const clone = counterpart.cloneNode(true);
    const inherited = toInlineCssString(collectInheritedStyle(counterpart, variant.styleMap));
    if (inherited) {
      const existing = clone.getAttribute("style") || "";
      clone.setAttribute("style", existing ? `${inherited}; ${existing}` : inherited);
    }
    return clone.outerHTML;
  }
  function makeBlockNode(el, styleMap, sectionCss, globalCss, name, ctx) {
    const clone = el.cloneNode(true);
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
        ...variantCss ? { mobileCss: variantCss } : {},
        ...variantHtml ? { mobileHtml: variantHtml } : {}
      },
      style: {}
    };
  }
  function isTabStrip(el, styleMap) {
    const barStyle = getElStyle(el, styleMap);
    if (!barStyle.borderRadius || !barStyle.backgroundColor && !barStyle.border) return null;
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
      els: tabEls
    };
  }
  function tabLabelStyle(tabEl, styleMap) {
    const inner = tabEl.firstElementChild;
    if (!inner || inner.children.length > 0) return {};
    const st = getElStyle(inner, styleMap);
    const out = {};
    for (const prop of INHERITED_PROPS) {
      if (st[prop] !== void 0) out[prop] = st[prop];
    }
    return out;
  }
  function buildTabBarNode(el, styleMap) {
    const strip = isTabStrip(el, styleMap);
    if (!strip) return null;
    const styleOf = (tabEl) => normalizeConvertedStyle({
      ...collectInheritedStyle(tabEl, styleMap),
      ...getElStyle(tabEl, styleMap),
      ...tabLabelStyle(tabEl, styleMap)
    });
    const activeEl = strip.els[strip.activeIndex];
    const inactiveEl = strip.els.find((tabEl, idx) => idx !== strip.activeIndex) || activeEl;
    const className = el.getAttribute("class") || void 0;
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
        activeTabStyle: styleOf(activeEl)
      },
      style: {},
      className
    };
  }
  function convertInsideColumn(el, styleMap, fullCss, globalCss, ignoreAbsolute = false, ctx) {
    const tag = el.tagName.toLowerCase();
    if (["script", "style", "meta", "link", "noscript"].includes(tag)) {
      return null;
    }
    const rawStyle = { ...collectInheritedStyle(el, styleMap), ...getElStyle(el, styleMap) };
    const className = el.getAttribute("class") || void 0;
    const makeBlock = (name) => makeBlockNode(el, styleMap, fullCss, globalCss, name, ctx);
    if (!ignoreAbsolute && (rawStyle.position === "absolute" || rawStyle.position === "fixed")) {
      const isVisual = tag === "svg" || tag === "img" || el.querySelector("img, svg") !== null;
      if (!isVisual) return null;
      if (!hasRenderableVisual(el)) return null;
      return makeBlock(className ? `Visual (${className})` : "Visual Block");
    }
    const style = normalizeConvertedStyle(rawStyle);
    const allChildren = Array.from(el.children);
    const flowChildren = allChildren.filter((c) => getElStyle(c, styleMap).position !== "absolute");
    if (allChildren.length > flowChildren.length && flowChildren.length === 1) {
      const cta = flowChildren[0];
      const ctaText = (cta.textContent || "").replace(/\s+/g, " ").trim();
      const ctaStyle = normalizeConvertedStyle(getElStyle(cta, styleMap));
      if (ctaText && ctaText.length <= 60 && (Boolean(ctaStyle.backgroundColor) || Boolean(ctaStyle.border))) {
        const href = el.getAttribute("data-aa-href") || cta.getAttribute("data-aa-href") || el.querySelector("a[href]")?.getAttribute("href") || "#";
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
            align: "start"
          },
          style: Object.keys(buttonStyle).length ? { desktop: { normal: buttonStyle } } : {},
          className
        };
      }
    }
    const isOverlayMediaBox = flowChildren.length === 0 && hasAbsoluteDescendants(el, styleMap) && !el.querySelector("img, svg") && Boolean(style.height || style.backgroundSize || style.backgroundImage || style.backgroundColor);
    if (isOverlayMediaBox) {
      const absoluteKids = allChildren.filter(
        (c) => getElStyle(c, styleMap).position === "absolute"
      );
      if (absoluteKids.length >= 2) {
        return makeBlock(className ? `Visual Block (${className})` : "Visual Block");
      }
      const overlayNodes = [];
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
            widthMode: "block"
          },
          style: Object.keys(style).length ? { desktop: { normal: style } } : {},
          className,
          children: overlayNodes
        };
      }
    }
    if (tag === "svg" || flowChildren.length <= 1 && hasAbsoluteDescendants(el, styleMap)) {
      return makeBlock(
        className ? `Block (${className})` : tag === "svg" ? "SVG Graphic" : "Visual Block"
      );
    }
    if (tag === "img") {
      const src = (el.getAttribute("src") || "").trim();
      const alt = el.getAttribute("alt") || "";
      if (!src) {
        const w = parseFloat(style.width || el.getAttribute("width") || "");
        const h = parseFloat(style.height || el.getAttribute("height") || "");
        const isSmallIcon = w > 0 && w <= 48 || h > 0 && h <= 48 || /\bicon/i.test(className || "");
        if (isSmallIcon || rawStyle.position === "absolute" && rawStyle.width === "100%") {
          return null;
        }
      }
      const imageStyle = { ...style };
      if (imageStyle.borderRadius) imageStyle.overflow = "hidden";
      return {
        id: generateNodeId(),
        type: "image",
        name: className ? `Image (${className})` : "Image",
        props: {
          src,
          alt,
          objectFit: style.objectFit || "contain"
        },
        style: Object.keys(imageStyle).length ? { desktop: { normal: imageStyle } } : {},
        className
      };
    }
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
          className
        };
      }
      return null;
    }
    const labelOnlyChildren = childElements.every((c) => {
      const childTag = c.tagName.toLowerCase();
      return ["span", "b", "strong", "i", "em", "br", "small", "img", "svg"].includes(childTag) || (c.getAttribute("class") || "").split(/\s+/).includes("label");
    });
    const isButtonLikeDiv = tag === "div" && textContent.length > 0 && textContent.length <= 45 && labelOnlyChildren && Boolean(style.borderRadius) && (Boolean(style.backgroundColor) || Boolean(style.border));
    if (tag === "a" || tag === "button" || isButtonLikeDiv) {
      const label = textContent || "Click Here";
      const href = el.getAttribute("href") || "#";
      const variant = style.backgroundColor ? "solid" : style.border ? "outline" : "link";
      const buttonStyle = { ...style };
      delete buttonStyle.padding;
      const buttonAlign = rawStyle.alignSelf === "stretch" || rawStyle.width === "100%" ? "stretch" : "start";
      return {
        id: generateNodeId(),
        type: "button",
        name: `Button (${label.slice(0, 22)})`,
        props: { label, url: href, target: "_self", variant, size: "md", align: buttonAlign },
        style: Object.keys(buttonStyle).length ? { desktop: { normal: buttonStyle } } : {},
        className
      };
    }
    const onlyInlineChildren = childElements.length > 0 && childElements.every((c) => ["span", "b", "strong", "i", "em", "br", "small"].includes(c.tagName.toLowerCase()));
    if (/^h[1-6]$/.test(tag) || el.classList.contains("title") || childElements.length === 0 || onlyInlineChildren) {
      if (!textContent) return null;
      if (onlyInlineChildren) {
        return {
          id: generateNodeId(),
          type: "text",
          name: className ? `Rich Text (${className})` : "Rich Text",
          props: { html: buildInlineHtmlWithStyles(el, styleMap) },
          style: Object.keys(style).length ? { desktop: { normal: style } } : {},
          className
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
            align: style.textAlign || "left"
          },
          style: Object.keys(style).length ? { desktop: { normal: style } } : {},
          className
        };
      }
      return {
        id: generateNodeId(),
        type: "text",
        name: className ? `Text (${className})` : "Text",
        props: { html: buildInlineHtmlWithStyles(el, styleMap) || textContent },
        style: Object.keys(style).length ? { desktop: { normal: style } } : {},
        className
      };
    }
    const tabBarNode = buildTabBarNode(el, styleMap);
    if (tabBarNode) return tabBarNode;
    const rowLayout = isFlexRow(el, styleMap);
    const children = [];
    const convertedChildren = [];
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
            ...node.props || {},
            widthMode: hasFlexGrow(getElStyle(source, styleMap)) ? "fill" : "auto"
          };
        } else if (node.type === "custom-html" && !blockPixelWidth(source, styleMap)) {
          const idx = children.indexOf(node);
          if (idx !== -1) {
            children[idx] = {
              id: generateNodeId(),
              type: "column",
              name: source.getAttribute("class") ? `Column (${source.getAttribute("class")})` : "Visual Column",
              props: { verticalAlign: "stretch", padding: "0px", widthMode: "fill" },
              style: {},
              children: [node]
            };
          }
        }
      }
    }
    const pillLike = Boolean(style.borderRadius) && Boolean(style.backgroundColor || style.border) && !rawStyle.width;
    const hugRow = rowLayout && !rawStyle.width && rawStyle.alignSelf !== "stretch";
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
        ...rowLayout ? { direction: "row", noWrap: !(rawStyle.flexWrap || "").includes("wrap") } : {}
      },
      style: Object.keys(style).length ? { desktop: { normal: style } } : {},
      className,
      children
    };
  }
  function convertDocument(rawHtml, css, globalCss, ctx) {
    if (typeof window === "undefined" || !rawHtml.trim()) return [];
    const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const cleanHtml = bodyMatch ? bodyMatch[1] : rawHtml.replace(/<!doctype[^>]*>/gi, "").replace(/<\/?html[^>]*>/gi, "").replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");
    const styleBlocks = (rawHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).map((s) => s.replace(/<\/?style[^>]*>/gi, "")).join("\n");
    const synthesized = synthesizeMissingVars([globalCss, styleBlocks, css]);
    const combinedCss = [globalCss, synthesized, styleBlocks, css].filter(Boolean).join("\n");
    const cssForBlocks = [styleBlocks, css].filter(Boolean).join("\n");
    const parsed = parseCss(combinedCss);
    const parser = new DOMParser();
    const doc = parser.parseFromString(cleanHtml, "text/html");
    const styleMap = buildComputedStyleMap(doc, parsed);
    const rawDoc = parser.parseFromString(rawHtml, "text/html");
    const fontLinks = collectFontStylesheets(rawDoc, combinedCss);
    const result = [];
    for (const rootEl of Array.from(doc.body.children)) {
      if (["script", "style", "meta", "link", "noscript"].includes(rootEl.tagName.toLowerCase())) {
        continue;
      }
      const rootStyle = { ...collectInheritedStyle(rootEl, styleMap), ...getElStyle(rootEl, styleMap) };
      const rootClass = rootEl.getAttribute("class") || void 0;
      const childEls = renderableChildren(rootEl);
      const columns = [];
      const isRowLayout = isFlexRow(rootEl, styleMap);
      if (isRowLayout) {
        const looseNodes = [];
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
                  )
                ]
              });
              continue;
            }
            const colChildren = [];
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
                className: child.getAttribute("class") || void 0,
                children: colChildren
              });
            }
          } else {
            const converted = convertInsideColumn(child, styleMap, cssForBlocks, globalCss, false, ctx);
            if (converted) looseNodes.push(converted);
          }
        }
        if (looseNodes.length > 0) {
          if (columns.length > 0) {
            columns[0].children = [...columns[0].children || [], ...looseNodes];
          } else {
            columns.push({
              id: generateNodeId(),
              type: "column",
              name: "Main Column",
              props: { verticalAlign: "top", padding: "0px" },
              style: {},
              children: looseNodes
            });
          }
        }
      } else {
        const stack = [];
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
            children: stack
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
            children: [single]
          });
        }
      }
      if (columns.length > 0) {
        const colCount = Math.min(4, columns.length);
        const colSpan = Math.max(1, Math.floor(12 / colCount));
        for (const col of columns) {
          col.props = { ...col.props || {}, span: colSpan, padding: "0px" };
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
            paddingOverride: rootStyle.padding || void 0,
            gap: rootStyle.gap || "24px",
            verticalAlign: "middle",
            bgType: rootStyle.backgroundColor ? "color" : "none",
            bgColor: rootStyle.backgroundColor || "#ffffff",
            fontLinks: fontLinks.length > 0 ? fontLinks : void 0
          },
          style: Object.keys(rootStyle).length ? { desktop: { normal: rootStyle } } : {},
          customCss: parsed.extraCss || void 0,
          className: rootClass,
          children: columns
        });
      }
    }
    return result;
  }
  function convertHtmlToBuilderNodes(rawHtml, css = "", globalCss = "", variants = {}) {
    if (typeof window === "undefined" || !rawHtml.trim()) return [];
    const mobileHtml = (variants.mobileHtml || "").trim();
    const mobileCss = (variants.mobileCss || "").trim();
    const tabletHtml = (variants.tabletHtml || "").trim();
    const tabletCss = (variants.tabletCss || "").trim();
    const hasResponsive = Boolean(mobileHtml || mobileCss || tabletHtml || tabletCss);
    const ctx = hasResponsive ? { variants, variant: buildVariantContext(mobileHtml, mobileCss, globalCss) } : void 0;
    const desktop = convertDocument(rawHtml, css, globalCss, ctx);
    if (!hasResponsive || desktop.length === 0) return desktop;
    const markHidden = (sections, hidden, suffix) => {
      for (const section of sections) {
        section.hidden = { ...section.hidden || {}, ...hidden };
        if (suffix && section.name) section.name = `${section.name} \xB7 ${suffix}`;
      }
      return sections;
    };
    const hasTabletDesign = Boolean(tabletHtml || tabletCss);
    const responsive = [];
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
      markHidden(mobileTree, { desktop: true, ...hasTabletDesign ? { tablet: true } : {} }, "Mobile");
      responsive.push(...mobileTree);
    }
    return [...desktop, ...responsive];
  }
  return __toCommonJS(htmlToBuilderNodes_exports);
})();
