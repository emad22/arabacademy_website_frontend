import { z } from "zod";

// ─── Enums ────────────────────────────────────────────────────────────────────
export const BreakpointEnum = z.enum(["desktop", "tablet", "mobile"]);
export const StateKeyEnum = z.enum(["normal", "hover"]);
export const DirectionEnum = z.enum(["ltr", "rtl"]);

// ─── Page Settings ────────────────────────────────────────────────────────────
export const PageSettingsSchema = z.object({
  dir: DirectionEnum.default("ltr"),
  lang: z.string().max(20).default("en"),
  fontFamily: z.string().max(200).optional(),
  customCss: z.string().max(100_000).optional(),
});

// ─── Style Bucket (camelCase CSS property → value) ───────────────────────────
export const StyleBucketSchema = z.record(z.string(), z.string().max(500));

// Responsive style: desktop/tablet/mobile → normal/hover → properties
export const ResponsiveStyleSchema = z.object({
  desktop: z.object({
    normal: StyleBucketSchema.optional(),
    hover: StyleBucketSchema.optional(),
  }).optional(),
  tablet: z.object({
    normal: StyleBucketSchema.optional(),
    hover: StyleBucketSchema.optional(),
  }).optional(),
  mobile: z.object({
    normal: StyleBucketSchema.optional(),
    hover: StyleBucketSchema.optional(),
  }).optional(),
});

// ─── Motion ───────────────────────────────────────────────────────────────────
export const NodeMotionSchema = z.object({
  entrance: z.enum(["none", "fade", "fade-up", "fade-down", "fade-left", "fade-right", "zoom-in", "zoom-out", "bounce-in"]).optional(),
  hover: z.enum(["none", "lift", "grow", "shrink", "shadow", "brighten", "pulse", "float", "glow"]).optional(),
  loop: z.enum(["none", "pulse", "float", "spin", "bounce"]).optional(),
  duration: z.number().min(0).max(10000).optional(),
  delay: z.number().min(0).max(10000).optional(),
});

// ─── BuilderNode (recursive via z.lazy) ──────────────────────────────────────
export type BuilderNodeInput = {
  id: string;
  type: string;
  name?: string;
  props: Record<string, unknown>;
  style: Partial<Record<"desktop" | "tablet" | "mobile", Partial<Record<"normal" | "hover", Record<string, string>>>>>;
  customCss?: string;
  motion?: z.infer<typeof NodeMotionSchema>;
  hidden?: Partial<Record<"desktop" | "tablet" | "mobile", boolean>>;
  anchorId?: string;
  className?: string;
  children?: BuilderNodeInput[];
};

export const BuilderNodeSchema: z.ZodType<BuilderNodeInput> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(32).regex(/^[a-z][a-z0-9]{0,31}$/),
    type: z.string().min(1).max(64).regex(/^[a-z][a-z0-9_-]*$/),
    name: z.string().max(100).optional(),
    props: z.record(z.string(), z.unknown()),
    style: z.record(
      z.string(),
      z.record(z.string(), z.record(z.string(), z.string()))
    ) as unknown as z.ZodType<BuilderNodeInput["style"]>,
    customCss: z.string().max(4000).optional(),
    motion: NodeMotionSchema.optional(),
    hidden: z.record(z.string(), z.boolean()).optional() as unknown as z.ZodType<BuilderNodeInput["hidden"]>,
    anchorId: z.string().max(100).regex(/^[a-zA-Z0-9_-]*$/).optional(),
    className: z.string().max(500).optional(),
    children: z.array(z.lazy(() => BuilderNodeSchema)).optional(),
  })
);

// ─── Page Document ────────────────────────────────────────────────────────────
export const PageDocumentSchema = z.object({
  schemaVersion: z.literal(4),
  root: z.array(BuilderNodeSchema),
  settings: PageSettingsSchema,
});

export type PageDocument = z.infer<typeof PageDocumentSchema>;
export type BuilderNode = z.infer<typeof BuilderNodeSchema>;
export type PageSettings = z.infer<typeof PageSettingsSchema>;
export type ResponsiveStyle = z.infer<typeof ResponsiveStyleSchema>;

// ─── Widget Definition (for registry) ────────────────────────────────────────
export interface WidgetDefinition<P = Record<string, unknown>> {
  type: string;
  label: string;
  icon: string;
  category: "layout" | "basic" | "content" | "media" | "business" | "dynamic" | "advanced";
  propsSchema: z.ZodType<P>;
  defaults: () => P;
  controls: ControlDef[];
  inlineEditable?: keyof P & string;
  Render: React.ComponentType<{
    node: BuilderNode;
    props: P;
    children?: React.ReactNode;
    data?: ResolvedData;
    isEditor?: boolean;
  }>;
}

// ─── Controls ─────────────────────────────────────────────────────────────────
export type ControlType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "select"
  | "structure"
  | "switch"
  | "color"
  | "image"
  | "link"
  | "shortcode"
  | "repeater"
  | "icon"
  | "code";

export interface ControlDef {
  key: string;
  label: string;
  type: ControlType;
  placeholder?: string;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
  fields?: ControlDef[]; // for repeater sub-fields
  condition?: { key: string; value: unknown }; // show when sibling matches
  permission?: string; // e.g. 'pages.raw_html'
}

// ─── Shortcode resolved data ──────────────────────────────────────────────────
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

// ─── Re-exports for convenience ───────────────────────────────────────────────
export type { z };

import React from "react";
