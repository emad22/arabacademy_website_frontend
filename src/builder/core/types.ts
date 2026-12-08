export type Breakpoint = "desktop" | "tablet" | "mobile";
export type StateKey = "normal" | "hover";

export interface PageSettings {
  dir: "ltr" | "rtl";
  lang: string;
  fontFamily?: string;
  customCss?: string;
}

export interface NodeMotion {
  entrance?: "none" | "fade" | "fade-up" | "fade-down" | "fade-left" | "fade-right" | "zoom-in" | "zoom-out" | "bounce-in";
  hover?: "none" | "lift" | "grow" | "shrink" | "shadow" | "brighten" | "pulse" | "float" | "glow";
  loop?: "none" | "pulse" | "float" | "spin" | "bounce";
  duration?: number; // ms
  delay?: number; // ms
}

export interface BuilderNode {
  id: string; // nanoid, unique in document
  type: string; // registry key (e.g., 'section', 'column', 'heading')
  name?: string; // custom layer label
  props: Record<string, unknown>; // widget content, validated by widget zod schema
  style: Partial<Record<Breakpoint, Partial<Record<StateKey, Record<string, string>>>>>;
  customCss?: string; // raw declarations for this node (sanitized)
  motion?: NodeMotion;
  hidden?: Partial<Record<Breakpoint, boolean>>;
  anchorId?: string; // for #section links
  className?: string; // sanitized
  children?: BuilderNode[];
}

export interface PageDocument {
  schemaVersion: 4;
  root: BuilderNode[];
  settings: PageSettings;
}

export interface ResolvedShortcodeItem {
  id?: string | number;
  cat?: string;
  title: string;
  desc?: string;
  img?: string;
  url?: string;
  price?: string;
  btn?: string;
  [key: string]: unknown;
}

export type ResolvedData = Record<string, { items: ResolvedShortcodeItem[] }>;

export interface PageApiResponse {
  page: {
    id: number;
    slug: string;
    title: string;
    status: string;
    template?: string;
    seo?: {
      title?: string;
      description?: string;
      keywords?: string;
      og_image?: string;
      canonical_url?: string;
    };
    settings?: PageSettings;
  };
  tree: BuilderNode[];
  shortcodes?: ResolvedData;
  version?: number;
}
