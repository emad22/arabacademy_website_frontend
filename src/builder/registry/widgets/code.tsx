"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";
import { useEditorStore } from "../../editor/store/editorStore";
import { synthesizeMissingVars } from "../../utils/cssVars";

// ─── Custom HTML ──────────────────────────────────────────────────────────────
// Supports Desktop, Tablet, and Mobile HTML/CSS, Global CSS (:root),
// Google Fonts, and CSS Motions with automatic isolated iframe rendering.

function processCustomCssForCanvas(css: string, isEditor?: boolean): string {
  if (!css) return "";
  if (!isEditor) return css;

  const containerMirror = css.replace(
    /@media\s*(?:screen\s*and\s*|\s*)\((max-width|min-width):\s*([^)]+)\)/gi,
    (_match, prop, val) => `@container editor-canvas (${prop}: ${val})`
  );

  return `${css}\n\n/* ── Canvas Auto-Responsive Support ── */\n${containerMirror}`;
}

function isFullHtmlDocument(html: string, css: string, globalCss: string): boolean {
  if (/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(html)) return true;
  if (/<style[\s>]/i.test(html)) return true;
  if (/:root\s*\{|\bbody\s*\{/i.test(`${css}\n${globalCss}`)) return true;
  // Isolate any snippet that includes custom CSS rules so site/Tailwind styles never interfere
  if (/\{[^}]*\}/.test(`${css}\n${globalCss}`)) return true;
  return false;
}

/** Pull @import rules to the top so they stay valid when CSS is wrapped in @media. */
function hoistImports(css: string): { imports: string; css: string } {
  const imports: string[] = [];
  // URLs may contain semicolons (Google Fonts: wght@400;500;600), so match the
  // url(...)/string token first instead of scanning to the next semicolon.
  const importRule =
    /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*?)\s*\)|"[^"]*"|'[^']*')\s*[^;]*;/gi;
  const rest = css.replace(importRule, (rule) => {
    imports.push(rule.trim());
    return "";
  });
  return { imports: imports.join("\n"), css: rest };
}

/** Strip <style> wrappers so inner CSS can be re-wrapped in a media query. */
function styleTagsToCss(markup: string): string {
  return markup.replace(/<\/?style[^>]*>/gi, "\n");
}

function wrapStylesInMedia(markup: string, query: string): string {
  const inner = styleTagsToCss(markup).trim();
  if (!inner) return "";
  return `<style>@media ${query} { ${inner} }</style>`;
}

/** Extract <head> links/styles and <body> inner HTML if a full HTML document was pasted. */
function parseHtmlParts(rawHtml: string): {
  headLinks: string;
  inlineStyles: string;
  bodyHtml: string;
} {
  const linkMatches = rawHtml.match(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi) || [];
  const headLinks = linkMatches
    .filter((tag) => /href=["']https?:\/\//i.test(tag))
    .join("\n");

  const styleMatches = rawHtml.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || [];

  let bodyHtml = rawHtml;
  let trailingCss = "";
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) {
    bodyHtml = bodyMatch[1];
    // Code-export tools often append plain CSS after </body> or </html>; keep it.
    const tail = rawHtml
      .slice((bodyMatch.index ?? 0) + bodyMatch[0].length)
      .replace(/<\/?html[^>]*>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .trim();
    if (
      tail &&
      /\{[\s\S]*\}/.test(tail) &&
      !/<(div|section|main|nav|header|footer|article|aside|p|span|img|script|link|meta|body|head)[\s>/]/i.test(tail)
    ) {
      trailingCss = tail;
    }
  } else {
    bodyHtml = rawHtml
      .replace(/<!doctype[^>]*>/gi, "")
      .replace(/<\/?html[^>]*>/gi, "")
      .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, "");
  }

  const inlineStyles = [...styleMatches, trailingCss ? `<style>${trailingCss}</style>` : ""]
    .filter(Boolean)
    .join("\n");

  return { headLinks, inlineStyles, bodyHtml };
}

/**
 * Brand values and synthesis live in utils/cssVars so the converter resolves
 * missing tokens exactly like this iframe renderer does.
 */

/**
 * Figma often only puts background-image assets on the desktop frame. Images are
 * content, not layout, so they are mirrored for every breakpoint when a variant
 * stylesheet omits them (e.g. the mobile .photo has no background-image).
 */
function extractSharedBackgrounds(css: string): string {
  const rules = css.match(/[^{}]+\{[^{}]*\}/g) || [];
  const out: string[] = [];
  for (const rule of rules) {
    const open = rule.indexOf("{");
    const selector = rule.slice(0, open).trim();
    if (!selector || selector.startsWith("@")) continue;
    const declaration = rule.match(/background(?:-image)?\s*:\s*url\([^)]+\)/i);
    if (!declaration) continue;
    out.push(`${selector} { ${declaration[0]}; }`);
  }
  return out.join("\n");
}

function buildRawIframeSrcDoc(
  nodeId: string,
  html: string,
  css: string,
  globalCss: string,
  animationsCss = ""
): string {
  const { headLinks, inlineStyles, bodyHtml } = parseHtmlParts(html);
  const hoisted = hoistImports([globalCss, css, animationsCss].filter(Boolean).join("\n\n"));
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
  const resolveStorage = (value: string) =>
    value
      .replace(
        /(src=["'])\/(storage\/[^"']+)(["'])/gi,
        (_m, pre, path, post) => `${pre}${apiUrl}/${path}${post}`
      )
      .replace(
        /url\(\s*["']?\/(storage\/[^"')]+)["']?\s*\)/gi,
        (_m, path) => `url("${apiUrl}/${path}")`
      );

  const resolvedBody = resolveStorage(bodyHtml);
  const resolvedCss = resolveStorage(hoisted.css);
  const heightScript = `<script>
(function() {
  var id = ${JSON.stringify(nodeId)};
  function report() {
    var body = document.body;
    if (!body) return;
    var h = Math.max(body.scrollHeight, document.documentElement.scrollHeight || 0);
    if (h > 0 && window.parent) {
      window.parent.postMessage({ type: "aa-custom-html-height", id: id, height: h }, "*");
    }
  }
  window.addEventListener("load", report);
  if (typeof ResizeObserver !== "undefined" && document.body) {
    new ResizeObserver(report).observe(document.body);
  }
  setTimeout(report, 100);
  setTimeout(report, 400);
})();
</script>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${headLinks}
${hoisted.imports ? `<style>${hoisted.imports}</style>` : ""}
${resolvedCss ? `<style>${resolvedCss}</style>` : ""}
${inlineStyles}
</head>
<body>
${resolvedBody}
${heightScript}
</body>
</html>`;
}

function buildIframeSrcDoc(
  nodeId: string,
  html: string,
  css: string,
  globalCss: string,
  fluidFallback = false,
  designWidth = 0,
  animationsCss = ""
): string {
  const { headLinks, inlineStyles, bodyHtml } = parseHtmlParts(html);
  const fieldCss = hoistImports([globalCss, css, animationsCss].filter(Boolean).join("\n\n"));
  const inlineCss = hoistImports(inlineStyles);
  const imports = [fieldCss.imports, inlineCss.imports].filter(Boolean).join("\n");
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

  const resolveStorage = (value: string) =>
    value
      .replace(
        /(src=["'])\/(storage\/[^"']+)(["'])/gi,
        (_m, pre, path, post) => `${pre}${apiUrl}/${path}${post}`
      )
      .replace(
        /url\(\s*["']?\/(storage\/[^"')]+)["']?\s*\)/gi,
        (_m, path) => `url("${apiUrl}/${path}")`
      );

  const resolvedBody = resolveStorage(bodyHtml);
  const resolvedCss = resolveStorage(fieldCss.css);
  const resolvedInline = resolveStorage(inlineCss.css);
  const autoVars = synthesizeMissingVars([resolvedCss, resolvedInline]);
  // Only the desktop design was pasted: keep the frame from touching the edges
  const fluidCss = fluidFallback
    ? `<style>@media (max-width: 1024px) {
  [class^="tab-"], [class*=" tab-"], [class*="tabs"] > * { white-space: nowrap; }
}</style>`
    : "";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${headLinks}
${imports ? `<style>${imports}</style>` : ""}
${autoVars ? `<style>${autoVars}</style>` : ""}
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; overflow-x: hidden; }
  [class*="marquee"] [class*="track"] { width: max-content; white-space: nowrap; }
</style>
<style>
  /* Per-section scroll reveal for pasted designs */
  @media (prefers-reduced-motion: no-preference) {
    .aa-reveal-pending {
      opacity: 0;
      transform: translateY(22px);
    }
    .aa-reveal-visible {
      opacity: 1;
      transform: none;
      transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1), transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    }
  }
</style>
<style>${resolvedCss}</style>
${resolvedInline}
${fluidCss}
</head>
<body>
${resolvedBody}
<script>
(function() {
  var id = ${JSON.stringify(nodeId)};
  function report() {
    // documentElement.scrollHeight never goes below the iframe viewport, which
    // would latch a short fragment to its initial default height. Body height
    // reflects the actual content instead.
    var body = document.body;
    if (!body) return;
    var h = body.scrollHeight;
    var last = body.lastElementChild;
    if (last) {
      var lr = last.getBoundingClientRect();
      var br = body.getBoundingClientRect();
      h = Math.max(h, Math.ceil(lr.bottom - br.top));
    }
    if (h > 0 && window.parent) {
      window.parent.postMessage({ type: "aa-custom-html-height", id: id, height: h }, "*");
    }
  }
  // Links must leave the isolated iframe (sandbox allows top navigation on user click)
  document.querySelectorAll("a[href]").forEach(function(a) {
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#" || a.getAttribute("target")) return;
    a.setAttribute("target", "_top");
  });

  // Figma exports ship buttons/tabs as plain divs with no behavior. Make any
  // element clickable via data-aa-href, and make tab groups switch on click.
  document.querySelectorAll("[data-aa-href]").forEach(function(el) {
    el.style.cursor = "pointer";
    el.addEventListener("click", function() {
      var url = el.getAttribute("data-aa-href");
      if (!url) return;
      try { window.top.location.href = url; } catch (e) { window.location.href = url; }
    });
  });

  var aaTabGroups = [];
  document.querySelectorAll('[class*="tabs"]').forEach(function(box) {
    // Skip wrappers that contain the real tab strip
    if (box.querySelector('[class*="tabs"]')) return;
    var kids = [];
    Array.prototype.forEach.call(box.children, function(kid) {
      var cls = " " + (kid.className || "") + " ";
      if (/(^|\\s)tab([-\\s]|$)/i.test(cls)) kids.push(kid);
    });
    if (kids.length >= 2) aaTabGroups.push(kids);
  });

  aaTabGroups.forEach(function(kids) {
    var styles = kids.map(function(kid) { return window.getComputedStyle(kid); });
    var bgCount = {};
    styles.forEach(function(cs) { bgCount[cs.backgroundColor] = (bgCount[cs.backgroundColor] || 0) + 1; });
    var idleBg = Object.keys(bgCount).sort(function(a, b) { return bgCount[b] - bgCount[a]; })[0];
    var activeIndex = 0;
    for (var i = 0; i < kids.length; i++) {
      if (styles[i].backgroundColor !== idleBg) { activeIndex = i; break; }
    }
    var idleRef = styles[activeIndex === 0 ? Math.min(1, kids.length - 1) : 0];
    var activeStyle = {
      backgroundColor: styles[activeIndex].backgroundColor,
      color: styles[activeIndex].color,
      borderColor: styles[activeIndex].borderColor
    };
    var idleStyle = {
      backgroundColor: idleBg,
      color: idleRef.color,
      borderColor: idleRef.borderColor
    };

    // Panels: explicit data-aa-tab-panel siblings, or a repeated block per tab
    var panels = [];
    var strip = kids[0].parentElement;
    var parent = strip && strip.parentElement;
    if (parent) {
      panels = Array.prototype.filter.call(parent.children, function(el) {
        return el !== strip && el.hasAttribute("data-aa-tab-panel");
      });
      if (!panels.length) {
        var byClass = {};
        Array.prototype.forEach.call(parent.children, function(el) {
          if (el === strip) return;
          var key = (el.className || "").split(" ")[0];
          if (key) (byClass[key] = byClass[key] || []).push(el);
        });
        Object.keys(byClass).forEach(function(key) {
          if (!panels.length && byClass[key].length === kids.length) panels = byClass[key];
        });
      }
    }

    function applyTab(index) {
      for (var n = 0; n < kids.length; n++) {
        var target = n === index ? activeStyle : idleStyle;
        kids[n].style.transition = "background-color 0.25s ease, color 0.25s ease";
        kids[n].style.backgroundColor = target.backgroundColor;
        kids[n].style.color = target.color;
        if (target.borderColor && target.borderColor !== "rgba(0, 0, 0, 0)") {
          kids[n].style.borderColor = target.borderColor;
        }
      }
      panels.forEach(function(panel, n) { panel.style.display = n === index ? "" : "none"; });
      if (panels.length) report();
    }

    kids.forEach(function(kid, index) {
      kid.style.cursor = "pointer";
      kid.addEventListener("click", function() { applyTab(index); });
    });
    if (panels.length) applyTab(activeIndex);
  });

  // Auto motions (only when the pasted CSS did not provide its own)
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    // Word rotators: cycle stacked words vertically
    document.querySelectorAll('[class*="rotator"]').forEach(function(box) {
      var words = box.querySelector('[class*="words"]');
      if (!words || words.children.length < 2) return;
      // Leave designs that already animate themselves untouched
      if (window.getComputedStyle(words).animationName !== "none") return;
      var items = words.children;
      var step = items[1].offsetTop - items[0].offsetTop || items[0].offsetHeight;
      if (!step) return;
      var index = 0;
      var transition = "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
      words.style.transition = transition;
      setInterval(function() {
        index += 1;
        if (index >= items.length) {
          // Snap back once the last word finishes (designs repeat the first word)
          words.style.transition = "none";
          words.style.transform = "translateY(0)";
          index = 0;
          void words.offsetWidth;
          words.style.transition = transition;
          return;
        }
        words.style.transform = "translateY(" + (-index * step) + "px)";
      }, 2200);
    });
    // Marquee tracks: duplicate content and scroll it seamlessly
    document.querySelectorAll('[class*="marquee"] [class*="track"]').forEach(function(track) {
      var box = track.parentElement;
      if (!box || !track.scrollWidth) return;
      if (track.scrollWidth <= box.clientWidth + 8) return;
      if (window.getComputedStyle(track).animationName !== "none") return;
      track.innerHTML += track.innerHTML;
      var distance = track.scrollWidth / 2;
      try {
        track.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(" + -distance + "px)" }],
          { duration: Math.max(10000, distance * 30), iterations: Infinity, easing: "linear" }
        );
      } catch (e) {}
    });
  }
  // Desktop-only paste: shrink oversized fixed widths and let card rows stack
  var fl = ${fluidFallback ? "true" : "false"};
  var designW = ${designWidth > 0 ? designWidth : 0};
  function aaFluidFit() {
    if (!fl) return;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    if (vw > 1024) return;
    // Isolated blocks (e.g. a 600px artwork) are already at their design size
    // inside the frame; only adapt once the frame is narrower than the design.
    if (designW > 0 && vw >= designW - 2) return;
    var narrow = vw < 768;
    // Sections are full-bleed by design; keep their content off the screen edges
    var bodyKids = document.body ? document.body.children : [];
    for (var b = 0; b < bodyKids.length; b++) {
      var bk = bodyKids[b];
      var bcs = window.getComputedStyle(bk);
      if (bcs.position === "absolute" || bcs.position === "fixed" || bcs.display === "none") continue;
      if (parseFloat(bcs.paddingLeft) < 16) bk.style.paddingLeft = "16px";
      if (parseFloat(bcs.paddingRight) < 16) bk.style.paddingRight = "16px";
    }
    // Marquee strips scroll by animation; forcing widths/wrapping on their
    // track or pills breaks the max-content layout (pills squash and clip).
    function insideMarquee(el) {
      try { return !!el.closest('[class*="marquee"]'); } catch (e) { return false; }
    }
    var nodes = document.querySelectorAll("body *");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (insideMarquee(el)) continue;
      var cs = window.getComputedStyle(el);
      if (cs.display === "none" || cs.position === "absolute" || cs.position === "fixed") continue;
      if (el.getBoundingClientRect().width <= vw + 1) continue;
      el.style.width = "auto";
      el.style.maxWidth = "100%";
      if (el.tagName === "IMG") el.style.height = "auto";
    }
    for (var j = 0; j < nodes.length; j++) {
      var box = nodes[j];
      if (insideMarquee(box)) continue;
      var bcs = window.getComputedStyle(box);
      if (bcs.display !== "flex" || (bcs.flexDirection !== "row" && bcs.flexDirection !== "row-reverse")) continue;
      var kids = [];
      for (var k = 0; k < box.children.length; k++) {
        var kid = box.children[k];
        var kcs0 = window.getComputedStyle(kid);
        if (kcs0.position === "absolute" || kcs0.display === "none") continue;
        kids.push(kid);
      }
      if (kids.length < 2) continue;
      var flexible = [];
      for (var l = 0; l < kids.length; l++) {
        var lcs = window.getComputedStyle(kids[l]);
        if (parseFloat(lcs.flexGrow) > 0 && (lcs.flexBasis === "0px" || lcs.flexBasis === "0%")) flexible.push(kids[l]);
      }
      var overflowing = box.scrollWidth > box.clientWidth + 1 || box.getBoundingClientRect().width > vw + 1;
      // Rows of equal-sized cards: stack (or 2-up on tablet) instead of squeezing
      if (flexible.length >= 2 && flexible.length === kids.length) {
        box.style.flexWrap = "wrap";
        box.style.height = "auto";
        for (var f = 0; f < flexible.length; f++) {
          flexible[f].style.flex = narrow ? "1 1 100%" : "0 1 calc(50% - 12px)";
          flexible[f].style.minWidth = "0";
          flexible[f].style.maxWidth = "100%";
        }
      } else if (overflowing) {
        // Keep labels on one line; let the row wrap instead of squeezing them
        box.style.flexWrap = "wrap";
        box.style.maxWidth = "100%";
        for (var n = 0; n < kids.length; n++) kids[n].style.flexShrink = "0";
      }
    }
    report();
  }
  aaFluidFit();
  var aaResizeTimer = 0;
  window.addEventListener("resize", function() {
    clearTimeout(aaResizeTimer);
    aaResizeTimer = setTimeout(aaFluidFit, 120);
  });
  if (typeof ResizeObserver !== "undefined" && document.body) {
    new ResizeObserver(report).observe(document.body);
  }
  document.querySelectorAll("img").forEach(function(img) {
    img.addEventListener("load", report);
  });
  window.addEventListener("load", report);
  setTimeout(report, 50);
  setTimeout(report, 300);
})();
</script>
</body>
</html>`;
}

const CustomHtmlPropsSchema = z.object({
  html: z.string().default('<div class="my-element">\n  Hello World\n</div>'),
  css: z.string().default(".my-element {\n  color: #333;\n  font-size: 16px;\n}"),
  globalCss: z.string().default(""),
  animationsCss: z.string().default(""),
  tabletHtml: z.string().default(""),
  tabletCss: z.string().default(""),
  mobileHtml: z.string().default(""),
  mobileCss: z.string().default(""),
  renderMode: z.enum(["auto", "iframe", "inline", "raw"]).default("auto"),
  tag: z.enum(["div", "section", "article", "aside", "span"]).default("div"),
  width: z.string().default(""),
});
type CustomHtmlProps = z.infer<typeof CustomHtmlPropsSchema>;

function CustomHtmlRender({
  node,
  props,
  isEditor,
}: {
  node: BuilderNode;
  props: CustomHtmlProps;
  isEditor?: boolean;
}) {
  const styleId = `custom-html-${node.id}`;
  const Tag = props.tag as keyof React.JSX.IntrinsicElements;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeHeight, setIframeHeight] = useState<number>(420);

  // Read active editor device so Desktop / Tablet / Mobile HTML & CSS switch live
  const editorDevice = useEditorStore((s) => s.device);

  const effectiveHtml = useMemo(() => {
    if (isEditor) {
      if (editorDevice === "mobile" && props.mobileHtml?.trim()) return props.mobileHtml;
      if (editorDevice === "tablet" && props.tabletHtml?.trim()) return props.tabletHtml;
      return props.html || "";
    }
    // On public site, if tabletHtml or mobileHtml is provided, combine with responsive wrappers
    const hasResponsiveHtml = Boolean(props.tabletHtml?.trim() || props.mobileHtml?.trim());
    if (!hasResponsiveHtml) return props.html || "";

    const desktop = parseHtmlParts(props.html || "");
    const hasTabletHtml = Boolean(props.tabletHtml?.trim());
    const hasMobileHtml = Boolean(props.mobileHtml?.trim());
    const tablet = hasTabletHtml
      ? parseHtmlParts(props.tabletHtml)
      : hasMobileHtml
        ? parseHtmlParts(props.mobileHtml)
        : desktop;
    const mobile = hasMobileHtml
      ? parseHtmlParts(props.mobileHtml)
      : hasTabletHtml
        ? parseHtmlParts(props.tabletHtml)
        : desktop;

    // Stylesheets/fonts declared in any variant stay available for all variants
    const links = Array.from(
      new Set(
        [desktop.headLinks, tablet.headLinks, mobile.headLinks]
          .join("\n")
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
      )
    ).join("\n");

    // Desktop styles stay out of the smaller frames; the tablet frame falls back
    // to whichever smaller design exists so fixed desktop widths never leak.
    const tabletQuery = hasMobileHtml
      ? "(min-width: 768px) and (max-width: 1024px)"
      : "(max-width: 1024px)";
    const mobileQuery = hasTabletHtml ? "(max-width: 767px)" : "(max-width: 1024px)";
    const variantStyles = [
      hasTabletHtml ? wrapStylesInMedia(tablet.inlineStyles, tabletQuery) : "",
      hasMobileHtml ? wrapStylesInMedia(mobile.inlineStyles, mobileQuery) : "",
    ]
      .filter(Boolean)
      .join("\n");

    const sharedBackgrounds = extractSharedBackgrounds(styleTagsToCss(desktop.inlineStyles));

    return `${links}
${sharedBackgrounds ? `<style>${sharedBackgrounds}</style>` : ""}
${wrapStylesInMedia(desktop.inlineStyles, "(min-width: 1025px)")}
${variantStyles}
      <div class="aa-ch-desktop">${desktop.bodyHtml}</div>
      <div class="aa-ch-tablet">${tablet.bodyHtml}</div>
      <div class="aa-ch-mobile">${mobile.bodyHtml}</div>`;
  }, [isEditor, editorDevice, props.html, props.tabletHtml, props.mobileHtml]);

  const effectiveCss = useMemo(() => {
    const hasTabletCss = Boolean(props.tabletCss?.trim());
    const hasMobileCss = Boolean(props.mobileCss?.trim());
    if (isEditor) {
      if (editorDevice === "tablet" && hasTabletCss) {
        return `@media (min-width: 1025px) {\n${props.css || ""}\n}\n\n${props.tabletCss}`;
      }
      if (editorDevice === "mobile" && hasMobileCss) {
        return `@media (min-width: 768px) {\n${props.css || ""}\n}\n\n${props.mobileCss}`;
      }
      return props.css || "";
    }

    const parts: string[] = [];
    if (hasTabletCss || hasMobileCss) {
      const sharedBackgrounds = extractSharedBackgrounds(props.css || "");
      if (sharedBackgrounds) parts.push(sharedBackgrounds);
      parts.push(`@media (min-width: 1025px) {\n${props.css || ""}\n}`);
    } else {
      parts.push(props.css || "");
    }
    if (hasTabletCss) {
      const tabletQuery = hasMobileCss
        ? "(min-width: 768px) and (max-width: 1024px)"
        : "(max-width: 1024px)";
      parts.push(`@media ${tabletQuery} {\n${props.tabletCss}\n}`);
    }
    if (hasMobileCss) {
      // Without a tablet variant the mobile design also serves the tablet range
      const mobileQuery = hasTabletCss ? "(max-width: 767px)" : "(max-width: 1024px)";
      parts.push(`@media ${mobileQuery} {\n${props.mobileCss}\n}`);
    }
    if (props.tabletHtml?.trim() || props.mobileHtml?.trim()) {
      parts.push(`
        .aa-ch-desktop { display: block; }
        .aa-ch-tablet, .aa-ch-mobile { display: none; }
        @media (max-width: 1024px) {
          .aa-ch-desktop { display: none; }
          .aa-ch-tablet { display: block; }
        }
        @media (max-width: 767px) {
          .aa-ch-desktop, .aa-ch-tablet { display: none; }
          .aa-ch-mobile { display: block; }
        }
      `);
    }
    return parts.join("\n\n");
  }, [isEditor, editorDevice, props.css, props.tabletCss, props.mobileCss, props.tabletHtml, props.mobileHtml]);

  const useIframe = useMemo(() => {
    if (props.renderMode === "iframe" || props.renderMode === "raw") return true;
    if (props.renderMode === "inline") return false;
    return isFullHtmlDocument(effectiveHtml, effectiveCss, props.globalCss || "");
  }, [props.renderMode, effectiveHtml, effectiveCss, props.globalCss]);

  // A desktop-only paste still has to survive tablet/mobile (auto-fit fallback)
  const hasVariantDesign = Boolean(
    props.tabletHtml?.trim() ||
      props.mobileHtml?.trim() ||
      props.tabletCss?.trim() ||
      props.mobileCss?.trim()
  );

  const designWidth = parseFloat(props.width || "") || 0;

  const srcDoc = useMemo(() => {
    if (!useIframe) return "";
    if (props.renderMode === "raw") {
      return buildRawIframeSrcDoc(
        node.id,
        effectiveHtml,
        effectiveCss,
        props.globalCss || "",
        props.animationsCss || ""
      );
    }
    return buildIframeSrcDoc(
      node.id,
      effectiveHtml,
      effectiveCss,
      props.globalCss || "",
      !hasVariantDesign,
      designWidth,
      props.animationsCss || ""
    );
  }, [useIframe, props.renderMode, node.id, effectiveHtml, effectiveCss, props.globalCss, props.animationsCss, hasVariantDesign, designWidth]);

  useEffect(() => {
    if (!useIframe) return;
    const onMessage = (e: MessageEvent) => {
      if (
        e.data?.type === "aa-custom-html-height" &&
        e.data?.id === node.id &&
        typeof e.data?.height === "number" &&
        e.data.height > 0
      ) {
        setIframeHeight(Math.ceil(e.data.height));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [useIframe, node.id]);

  // Per-section scroll reveal inside full-height auto-resized iframes
  useEffect(() => {
    if (!useIframe || props.renderMode === "raw" || isEditor) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const iframe = iframeRef.current;
    if (!iframe) return;

    let pending: HTMLElement[] = [];
    let cleanupListeners: (() => void) | null = null;

    const checkVisible = () => {
      if (!pending.length) return;
      const iframeRect = iframe.getBoundingClientRect();
      const threshold = window.innerHeight * 0.92;
      const stillPending: HTMLElement[] = [];

      for (const el of pending) {
        const rect = el.getBoundingClientRect();
        const screenTop = iframeRect.top + rect.top;
        if (screenTop < threshold && rect.height > 0) {
          el.classList.remove("aa-reveal-pending");
          el.classList.add("aa-reveal-visible");
        } else {
          stillPending.push(el);
        }
      }
      pending = stillPending;
      if (!pending.length && cleanupListeners) {
        cleanupListeners();
        cleanupListeners = null;
      }
    };

    const initReveal = () => {
      try {
        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        if (!doc || !doc.body || !win) return;

        const rawKids = Array.from(doc.body.children).filter(
          (el): el is HTMLElement =>
            el.nodeType === 1 &&
            el.tagName !== "SCRIPT" &&
            el.tagName !== "STYLE"
        );

        const targets: HTMLElement[] = [];
        for (const kid of rawKids) {
          // If a single wrapper (like Figma's .homepage-v2-desktop) wraps the whole page,
          // animate each of its direct section divs independently.
          if (rawKids.length <= 2 && kid.children.length >= 3) {
            for (const sub of Array.from(kid.children)) {
              if (sub.nodeType === 1 && sub.tagName !== "SCRIPT" && sub.tagName !== "STYLE") {
                targets.push(sub as HTMLElement);
              }
            }
          } else {
            targets.push(kid);
          }
        }

        const iframeRect = iframe.getBoundingClientRect();
        const threshold = window.innerHeight * 0.94;
        pending = [];

        for (const el of targets) {
          const cs = win.getComputedStyle(el);
          if (cs.position === "fixed" || cs.position === "absolute" || cs.display === "none") continue;
          const rect = el.getBoundingClientRect();
          if (rect.height === 0) continue;

          if (iframeRect.top + rect.top < threshold) {
            el.classList.add("aa-reveal-visible");
          } else {
            el.classList.add("aa-reveal-pending");
            pending.push(el);
          }
        }

        if (pending.length) {
          window.addEventListener("scroll", checkVisible, { passive: true });
          window.addEventListener("resize", checkVisible, { passive: true });
          cleanupListeners = () => {
            window.removeEventListener("scroll", checkVisible);
            window.removeEventListener("resize", checkVisible);
          };
        }
      } catch {
        // Cross-origin safety fallback
      }
    };

    iframe.addEventListener("load", initReveal);
    if (iframe.contentDocument?.readyState === "complete") {
      initReveal();
    }

    return () => {
      iframe.removeEventListener("load", initReveal);
      if (cleanupListeners) cleanupListeners();
    };
  }, [useIframe, props.renderMode, isEditor, srcDoc]);

  const inlineParsed = useMemo(() => {
    if (useIframe) return null;
    return parseHtmlParts(effectiveHtml);
  }, [useIframe, effectiveHtml]);

  useEffect(() => {
    if (useIframe) return;
    const inlineCss = inlineParsed ? styleTagsToCss(inlineParsed.inlineStyles) : "";
    const combinedCss = [props.globalCss, effectiveCss, props.animationsCss, inlineCss].filter(Boolean).join("\n\n");
    if (!combinedCss) return;
    let el = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = styleId;
      document.head.appendChild(el);
    }
    const hoisted = hoistImports(combinedCss);
    el.textContent = `${hoisted.imports}\n${processCustomCssForCanvas(hoisted.css, isEditor)}`;
    return () => {
      const existing = document.getElementById(styleId);
      if (existing) existing.remove();
    };
  }, [useIframe, effectiveCss, props.globalCss, props.animationsCss, styleId, isEditor, inlineParsed]);

  if (isEditor && !effectiveHtml.trim()) {
    return (
      <div
        className={getNodeClasses(node, "builder-custom-html")}
        style={{
          padding: "20px",
          border: "2px dashed #94a3b8",
          borderRadius: "8px",
          textAlign: "center",
          color: "#64748b",
          fontSize: "13px",
          background: "#f8fafc",
        }}
      >
        <div style={{ fontSize: "22px", marginBottom: "4px" }}>{"</>"}</div>
        <div>Paste your HTML, CSS &amp; Global CSS in the inspector panel →</div>
      </div>
    );
  }

  if (useIframe) {
    return (
      <div
        id={node.anchorId || undefined}
        className={getNodeClasses(node, "builder-custom-html-isolated")}
        style={{ width: props.width || "100%", maxWidth: "100%", position: "relative" }}
      >
        <iframe
          ref={iframeRef}
          srcDoc={srcDoc}
          title={`Custom HTML ${node.id}`}
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-top-navigation-by-user-activation"
          style={{
            width: "100%",
            height: `${iframeHeight}px`,
            border: "none",
            display: "block",
            overflow: "hidden",
            pointerEvents: isEditor ? "none" : "auto",
          }}
        />
      </div>
    );
  }

  return (
    <Tag
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-custom-html")}
      style={{ width: "100%", display: "block" }}
      dangerouslySetInnerHTML={{ __html: inlineParsed?.bodyHtml ?? effectiveHtml }}
    />
  );
}

registerWidget({
  type: "custom-html",
  label: "Custom HTML",
  icon: "Code",
  category: "advanced",
  propsSchema: CustomHtmlPropsSchema,
  defaults: () => ({
    html: '<div class="my-element">\n  Hello World\n</div>',
    css: ".my-element {\n  color: #333;\n  font-size: 16px;\n}",
    globalCss: "",
    tabletHtml: "",
    tabletCss: "",
    mobileHtml: "",
    mobileCss: "",
    renderMode: "auto",
    tag: "div",
  }),
  controls: [
    {
      key: "renderMode",
      label: "Render Mode",
      type: "select",
      options: [
        { label: "Auto (Isolate full HTML / :root)", value: "auto" },
        { label: "Exact Raw (100% As-Is — No Overrides)", value: "raw" },
        { label: "Isolated Sandbox (Iframe)", value: "iframe" },
        { label: "Inline (Same DOM)", value: "inline" },
      ],
    },
    {
      key: "html",
      label: "HTML Code (Desktop)",
      type: "code",
      placeholder: "<div class=\"hero\">...</div>",
    },
    {
      key: "css",
      label: "Component CSS (Desktop)",
      type: "code",
      placeholder: ".hero { display: flex; ... }",
    },
    {
      key: "globalCss",
      label: "Global CSS (:root variables / fonts)",
      type: "code",
      placeholder: ":root { --color-blanchedalmond: #fbedca; }",
    },
    {
      key: "animationsCss",
      label: "Animations CSS (@keyframes / transitions)",
      type: "code",
      placeholder: "@keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }",
    },
    {
      key: "tabletHtml",
      label: "Tablet HTML (Optional)",
      type: "code",
      placeholder: "Leave empty to reuse Desktop HTML",
    },
    {
      key: "tabletCss",
      label: "Tablet CSS (@media max-width: 1024px)",
      type: "code",
      placeholder: ".hero { padding: 64px 24px; }",
    },
    {
      key: "mobileHtml",
      label: "Mobile HTML (Optional)",
      type: "code",
      placeholder: "Leave empty to reuse Desktop/Tablet HTML",
    },
    {
      key: "mobileCss",
      label: "Mobile CSS (@media max-width: 767px)",
      type: "code",
      placeholder: ".hero { flex-direction: column; }",
    },
  ],
  Render: CustomHtmlRender as WidgetDefinition["Render"],
});
