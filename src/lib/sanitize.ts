/**
 * Multi-pass HTML sanitizer for client & server rendering.
 * Strips dangerous tags (script, style, iframe, object, embed, link, meta, base),
 * inline event handlers (on*), and dangerous URI schemes (javascript:, vbscript:, data:text/html)
 * including HTML-entity-encoded variants.
 */
export function sanitizeHtml(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";

  let cleaned = raw
    // Remove HTML comments
    .replace(/<!--[\s\S]*?-->/g, "")
    // Remove dangerous container tags and their contents
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe\s*>/gi, "")
    .replace(/<object\b[\s\S]*?<\/object\s*>/gi, "")
    .replace(/<embed\b[\s\S]*?<\/embed\s*>/gi, "")
    .replace(/<svg\b[\s\S]*?<\/svg\s*>/gi, "")
    .replace(/<math\b[\s\S]*?<\/math\s*>/gi, "")
    // Remove self-closing / unclosed dangerous tags
    .replace(/<\/?(?:script|style|iframe|object|embed|link|meta|base|applet|frame|frameset)\b[^>]*>/gi, "");

  // Strip inline event handlers (quoted and unquoted)
  cleaned = cleaned
    .replace(/\s+on[a-zA-Z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Strip dangerous URI schemes in href/src/action/formaction/xlink:href (including entity/whitespace obfuscation)
    .replace(
      /\b(href|src|action|formaction|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (_match, attr: string, dQuoted?: string, sQuoted?: string, unquoted?: string) => {
        const val = (dQuoted ?? sQuoted ?? unquoted ?? "").trim();
        const decoded = val
          .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
          .replace(/&#(\d+);?/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
          .replace(/[\s\u0000-\u001f]+/g, "")
          .toLowerCase();

        if (
          decoded.startsWith("javascript:") ||
          decoded.startsWith("vbscript:") ||
          decoded.startsWith("data:text/html") ||
          decoded.startsWith("data:application/")
        ) {
          return `${attr}="#"`;
        }
        return `${attr}="${val.replace(/"/g, "&quot;")}"`;
      }
    );

  return cleaned;
}

/**
 * Sanitize CSS blocks to strip @import, expression(), behavior:, and javascript: URLs.
 */
export function sanitizeCss(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";

  return raw
    .replace(/@import\b[^;]*;?/gi, "")
    .replace(/expression\s*\([^)]*\)/gi, "")
    .replace(/behavior\s*:[^;]*;?/gi, "")
    .replace(/-moz-binding\s*:[^;]*;?/gi, "")
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text\/html)[^)]*\)/gi, "none");
}

/**
 * Sanitize DOM identifiers to prevent DOM clobbering.
 */
export function sanitizeCssIdentifier(id: string | null | undefined): string | undefined {
  if (!id || typeof id !== "string") return undefined;
  const cleaned = id.replace(/[^a-zA-Z0-9_\-]/g, "").trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Sanitize CSS classes string.
 */
export function sanitizeCssClasses(classes: string | null | undefined): string {
  if (!classes || typeof classes !== "string") return "";
  return classes
    .split(/\s+/)
    .map((c) => c.replace(/[^a-zA-Z0-9_\-]/g, "").trim())
    .filter(Boolean)
    .join(" ");
}
