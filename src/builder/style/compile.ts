import type { BuilderNode, PageDocument } from "../core/types";
import type { BuilderNode as SchemaNode } from "../core/schema";

export type Breakpoint = "desktop" | "tablet" | "mobile";
export type StateKey = "normal" | "hover";

// ─── Style Compiler ────────────────────────────────────────────────────────────

export type CompileMode = "media" | "container";

interface CompileOptions {
  mode: CompileMode;
}

const TABLET_BP = 1024;
const MOBILE_BP = 767;

function wrapInQuery(mode: CompileMode, maxWidth: number, inner: string): string {
  if (mode === "media") {
    return `@media (max-width: ${maxWidth}px) {\n${inner}}\n`;
  } else {
    return `@container (max-width: ${maxWidth}px) {\n${inner}}\n`;
  }
}

// Desktop-only overrides must not leak into tablet/mobile: the editor canvas
// switches devices with @container queries, so a bare rule would hide nodes at
// every width (e.g. the responsive twin trees the converter emits).
function wrapDesktopOnly(mode: CompileMode, inner: string): string {
  if (mode === "media") {
    return `@media (min-width: ${TABLET_BP + 1}px) {\n${inner}}\n`;
  }
  return `@container (min-width: ${TABLET_BP + 1}px) {\n${inner}}\n`;
}

function styleBucketToDeclarations(bucket: Record<string, string>): string {
  const lines: string[] = [];
  for (const [prop, value] of Object.entries(bucket)) {
    if (!prop || !value) continue;
    // Convert camelCase to kebab-case
    const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    // Sanitize value: strip dangerous content
    const safe = sanitizeStyleValue(value);
    if (safe) lines.push(`  ${kebab}: ${safe};`);
  }
  return lines.join("\n");
}

function sanitizeStyleValue(value: string): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/behavior\s*:/gi, "")
    .replace(/@import/gi, "")
    .replace(/<\/?style>/gi, "")
    .replace(/<\/?script>/gi, "")
    .replace(/[{}]/g, "")
    .trim();
}

function sanitizeCustomCss(css: string): string {
  if (!css) return "";
  return css
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/behavior\s*:/gi, "")
    .replace(/@import/gi, "")
    .replace(/<\/?style>/gi, "")
    .replace(/<\/?script>/gi, "")
    .trim();
}

function compileNodeCss(
  node: BuilderNode,
  mode: CompileMode,
  desktopRules: string[],
  tabletRules: string[],
  mobileRules: string[],
  desktopOnlyRules: string[]
): void {
  const cls = `.n-${node.id}`;

  // Desktop - normal
  const desktopNormal = node.style?.desktop?.normal;
  if (desktopNormal && Object.keys(desktopNormal).length > 0) {
    const decls = styleBucketToDeclarations(desktopNormal);
    if (decls) desktopRules.push(`${cls} {\n${decls}\n}\n`);
  }

  // Desktop - hover
  const desktopHover = node.style?.desktop?.hover;
  if (desktopHover && Object.keys(desktopHover).length > 0) {
    const decls = styleBucketToDeclarations(desktopHover);
    if (decls) desktopRules.push(`${cls}:hover {\n${decls}\n}\n`);
  }

  // Tablet overrides
  const tabletNormal = node.style?.tablet?.normal;
  if (tabletNormal && Object.keys(tabletNormal).length > 0) {
    const decls = styleBucketToDeclarations(tabletNormal);
    if (decls) tabletRules.push(`  ${cls} {\n  ${decls.split("\n").join("\n  ")}\n  }\n`);
  }

  const tabletHover = node.style?.tablet?.hover;
  if (tabletHover && Object.keys(tabletHover).length > 0) {
    const decls = styleBucketToDeclarations(tabletHover);
    if (decls) tabletRules.push(`  ${cls}:hover {\n  ${decls.split("\n").join("\n  ")}\n  }\n`);
  }

  // Mobile overrides
  const mobileNormal = node.style?.mobile?.normal;
  if (mobileNormal && Object.keys(mobileNormal).length > 0) {
    const decls = styleBucketToDeclarations(mobileNormal);
    if (decls) mobileRules.push(`  ${cls} {\n  ${decls.split("\n").join("\n  ")}\n  }\n`);
  }

  const mobileHover = node.style?.mobile?.hover;
  if (mobileHover && Object.keys(mobileHover).length > 0) {
    const decls = styleBucketToDeclarations(mobileHover);
    if (decls) mobileRules.push(`  ${cls}:hover {\n  ${decls.split("\n").join("\n  ")}\n  }\n`);
  }

  // Hidden per breakpoint
  if (node.hidden?.desktop) {
    desktopOnlyRules.push(`  ${cls} { display: none !important; }\n`);
  }
  if (node.hidden?.tablet) {
    tabletRules.push(`  ${cls} { display: none !important; }\n`);
  }
  if (node.hidden?.mobile) {
    mobileRules.push(`  ${cls} { display: none !important; }\n`);
  }

  // Custom CSS (scoped)
  if (node.customCss) {
    const safe = sanitizeCustomCss(node.customCss);
    if (safe) {
      desktopRules.push(`${cls} {\n${safe}\n}\n`);
    }
  }

  // Motion custom properties
  if (node.motion) {
    const motionProps: string[] = [];
    if (node.motion.duration !== undefined) {
      motionProps.push(`  --motion-dur: ${node.motion.duration}ms;`);
    }
    if (node.motion.delay !== undefined) {
      motionProps.push(`  --motion-del: ${node.motion.delay}ms;`);
    }
    if (motionProps.length > 0) {
      desktopRules.push(`${cls} {\n${motionProps.join("\n")}\n}\n`);
    }
  }

  // Recurse into children
  if (node.children) {
    for (const child of node.children) {
      compileNodeCss(child, mode, desktopRules, tabletRules, mobileRules, desktopOnlyRules);
    }
  }
}

/**
 * compileCss(tree, mode) — Pure function. Shared by editor and public site.
 *
 * mode: "media" — emits @media queries (public SSR)
 * mode: "container" — emits @container queries (editor canvas, no iframe)
 */
export function compileCss(tree: BuilderNode[], mode: CompileMode): string {
  const desktopRules: string[] = [];
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];
  const desktopOnlyRules: string[] = [];

  for (const node of tree) {
    compileNodeCss(node, mode, desktopRules, tabletRules, mobileRules, desktopOnlyRules);
  }

  const parts: string[] = [];

  if (desktopRules.length > 0) {
    parts.push(desktopRules.join(""));
  }

  if (desktopOnlyRules.length > 0) {
    parts.push(wrapDesktopOnly(mode, desktopOnlyRules.join("")));
  }

  if (tabletRules.length > 0) {
    parts.push(wrapInQuery(mode, TABLET_BP, tabletRules.join("")));
  }

  if (mobileRules.length > 0) {
    parts.push(wrapInQuery(mode, MOBILE_BP, mobileRules.join("")));
  }

  return deduplicateCss(parts.join("\n"));
}

/** Remove identical consecutive rule blocks. */
function deduplicateCss(css: string): string {
  // Simple deduplication: remove exact duplicate rule blocks
  const seen = new Set<string>();
  return css
    .split(/\n(?=\.)/)
    .filter((block) => {
      const trimmed = block.trim();
      if (!trimmed) return false;
      if (seen.has(trimmed)) return false;
      seen.add(trimmed);
      return true;
    })
    .join("\n");
}

/** Get the motion class names for a node. */
export function getMotionClasses(node: BuilderNode): string {
  const classes: string[] = [];
  if (!node.motion) return "";

  if (node.motion.entrance && node.motion.entrance !== "none") {
    classes.push(`motion-entrance-${node.motion.entrance}`);
  }
  if (node.motion.hover && node.motion.hover !== "none") {
    classes.push(`motion-hover-${node.motion.hover}`);
  }
  if (node.motion.loop && node.motion.loop !== "none") {
    classes.push(`motion-loop-${node.motion.loop}`);
  }

  return classes.join(" ");
}

/** Get the CSS class list for a rendered node (includes motion classes). */
export function getNodeClasses(node: BuilderNode, extra?: string): string {
  const parts = [`n-${node.id}`];
  if (node.className) parts.push(node.className);
  const motion = getMotionClasses(node);
  if (motion) parts.push(motion);
  if (extra) parts.push(extra);
  return parts.join(" ");
}
