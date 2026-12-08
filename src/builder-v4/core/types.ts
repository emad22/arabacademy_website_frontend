/**
 * Page Builder v4 - Core Type Definitions
 * Compact Elementor-style Node schema (spec section 5.1 & 5.2)
 */

export type Device = "d" | "t" | "m"; // Desktop, Tablet, Mobile

export type EntranceMotion = "fade" | "up" | "down" | "left" | "right" | "zoom";
export type HoverMotion = "lift" | "grow" | "shadow" | "rotate" | "bright";
export type LoopMotion = "pulse" | "float" | "spin" | "bounce";

export interface Motion {
  enter?: EntranceMotion;
  dur?: number; // duration in ms
  delay?: number; // delay in ms
  hover?: HoverMotion;
  loop?: LoopMotion;
}

/**
 * Short keys mapped to CSS declarations:
 * dp: display (flex, block, inline-block, grid, none)
 * fd: flex-direction (row, column, row-reverse, column-reverse)
 * jc: justify-content
 * ai: align-items
 * gap: gap
 * pos: position (relative, absolute, fixed, sticky)
 * zi: z-index
 * ov: overflow
 * padding: padding (TRBL or single)
 * margin: margin (TRBL or single)
 * w: width
 * mw: max-width
 * h: height
 * mh: min-height
 * color: text color
 * fs: font-size
 * fw: font-weight
 * ff: font-family
 * lh: line-height
 * ls: letter-spacing
 * ta: text-align (start, end, center, justify)
 * tt: text-transform
 * td: text-decoration
 * bg: background-color
 * bi: background-image
 * bsz: background-size
 * bpos: background-position
 * bw: border-width
 * bs: border-style
 * bc: border-color
 * br: border-radius
 * sh: box-shadow
 * op: opacity
 * fl: flex
 * tf: transform
 * tr: transition
 * cur: cursor
 * hide: boolean flag to hide on this device breakpoint
 * css: raw custom CSS declarations string
 */
export interface Style {
  dp?: string;
  fd?: string;
  jc?: string;
  ai?: string;
  gap?: string;
  pos?: string;
  zi?: number | string;
  ov?: string;
  padding?: string;
  margin?: string;
  w?: string;
  mw?: string;
  h?: string;
  mh?: string;
  color?: string;
  fs?: string;
  fw?: string | number;
  ff?: string;
  lh?: string;
  ls?: string;
  ta?: string;
  tt?: string;
  td?: string;
  bg?: string;
  bi?: string;
  bsz?: string;
  bpos?: string;
  bw?: string;
  bs?: string;
  bc?: string;
  br?: string;
  sh?: string;
  op?: number | string;
  fl?: string;
  tf?: string;
  tr?: string;
  cur?: string;
  hide?: boolean;
  css?: string;
  [key: string]: unknown;
}

export interface Node {
  id: string; // stable, unique per page
  type: string; // registry key
  p: Record<string, unknown>; // widget props (content)
  s: {
    d: Style; // desktop base
    t: Style; // tablet override (max-width: 1024px)
    m: Style; // mobile override (max-width: 767px)
  };
  sh?: Style; // hover style (desktop)
  m?: Motion; // motion config
  cls?: string; // extra CSS classes
  eid?: string; // element id attribute
  ch: Node[]; // children (containers only)
}

export interface PageGlobalCode {
  css: string;
  js: string;
  head: string;
  bodyClass: string;
}

export interface PageDoc {
  schemaVersion: 4;
  tree: Node[];
  page: PageGlobalCode;
}
