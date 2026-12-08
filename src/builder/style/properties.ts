// Whitelist of allowed CSS properties in camelCase
// and mapping of physical directions to CSS logical properties for first-class RTL support

export const ALLOWED_CSS_PROPERTIES = new Set<string>([
  // Display & Layout
  "display",
  "flexDirection",
  "flexWrap",
  "justifyContent",
  "alignItems",
  "alignContent",
  "gap",
  "rowGap",
  "columnGap",
  "flexGrow",
  "flexShrink",
  "flexBasis",
  "order",
  "gridTemplateColumns",
  "gridTemplateRows",
  "gridColumn",
  "gridRow",

  // Positioning
  "position",
  "top",
  "bottom",
  "left",
  "right",
  "insetBlockStart",
  "insetBlockEnd",
  "insetInlineStart",
  "insetInlineEnd",
  "zIndex",

  // Dimensions
  "width",
  "minWidth",
  "maxWidth",
  "height",
  "minHeight",
  "maxHeight",
  "aspectRatio",

  // Spacing (supports both physical and logical)
  "padding",
  "paddingTop",
  "paddingBottom",
  "paddingLeft",
  "paddingRight",
  "paddingBlockStart",
  "paddingBlockEnd",
  "paddingInlineStart",
  "paddingInlineEnd",
  "margin",
  "marginTop",
  "marginBottom",
  "marginLeft",
  "marginRight",
  "marginBlockStart",
  "marginBlockEnd",
  "marginInlineStart",
  "marginInlineEnd",

  // Typography
  "fontFamily",
  "fontSize",
  "fontWeight",
  "lineHeight",
  "letterSpacing",
  "textAlign",
  "textTransform",
  "textDecoration",
  "color",
  "whiteSpace",
  "wordBreak",

  // Backgrounds
  "backgroundColor",
  "backgroundImage",
  "backgroundSize",
  "backgroundPosition",
  "backgroundRepeat",
  "backgroundAttachment",

  // Borders & Outlines
  "border",
  "borderWidth",
  "borderStyle",
  "borderColor",
  "borderTop",
  "borderBottom",
  "borderLeft",
  "borderRight",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomLeftRadius",
  "borderBottomRightRadius",
  "borderStartStartRadius",
  "borderStartEndRadius",
  "borderEndStartRadius",
  "borderEndEndRadius",
  "outline",
  "boxShadow",

  // Effects & Visibility
  "opacity",
  "overflow",
  "overflowX",
  "overflowY",
  "visibility",
  "cursor",
  "transform",
  "transition",
  "filter",
  "backdropFilter",
]);

// Map physical left/right properties to logical properties
export const PHYSICAL_TO_LOGICAL_MAP: Record<string, string> = {
  marginLeft: "marginInlineStart",
  marginRight: "marginInlineEnd",
  paddingLeft: "paddingInlineStart",
  paddingRight: "paddingInlineEnd",
  left: "insetInlineStart",
  right: "insetInlineEnd",
  borderLeft: "borderInlineStart",
  borderRight: "borderInlineEnd",
  borderTopLeftRadius: "borderStartStartRadius",
  borderTopRightRadius: "borderStartEndRadius",
  borderBottomLeftRadius: "borderEndStartRadius",
  borderBottomRightRadius: "borderEndEndRadius",
};

export function camelToKebab(str: string): string {
  return str.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

export function sanitizeCssValue(value: string): string {
  // Discard entirely if dangerous patterns exist: javascript:, expression(), behavior:, @import, <script, </style, or braces
  if (typeof value !== "string") return "";
  const v = value.trim();

  if (
    /expression\s*\(/i.test(v) ||
    /behavior\s*:/i.test(v) ||
    /javascript\s*:/i.test(v) ||
    /@import/i.test(v) ||
    /<\/?style/i.test(v) ||
    /<\/?script/i.test(v) ||
    /[{}]/.test(v)
  ) {
    return "";
  }

  // Check URL scheme if url(...) is present
  const clean = v.replace(/url\s*\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, url) => {
    const trimmed = url.trim().toLowerCase();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("/") ||
      trimmed.startsWith("data:image/")
    ) {
      return `url(${quote}${url}${quote})`;
    }
    return "none";
  });

  return clean.trim();
}
