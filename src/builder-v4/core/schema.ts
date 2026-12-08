import { z } from "zod";
import type { Node, PageDoc, Style, Motion } from "./types";

export const EntranceMotionSchema = z.enum(["fade", "up", "down", "left", "right", "zoom"]);
export const HoverMotionSchema = z.enum(["lift", "grow", "shadow", "rotate", "bright"]);
export const LoopMotionSchema = z.enum(["pulse", "float", "spin", "bounce"]);

export const MotionSchema: z.ZodType<Motion> = z.object({
  enter: EntranceMotionSchema.optional(),
  dur: z.number().nonnegative().optional(),
  delay: z.number().nonnegative().optional(),
  hover: HoverMotionSchema.optional(),
  loop: LoopMotionSchema.optional(),
});

export const StyleSchema: z.ZodType<Style> = z
  .object({
    dp: z.string().optional(),
    fd: z.string().optional(),
    jc: z.string().optional(),
    ai: z.string().optional(),
    gap: z.string().optional(),
    pos: z.string().optional(),
    zi: z.union([z.number(), z.string()]).optional(),
    ov: z.string().optional(),
    padding: z.string().optional(),
    margin: z.string().optional(),
    w: z.string().optional(),
    mw: z.string().optional(),
    h: z.string().optional(),
    mh: z.string().optional(),
    color: z.string().optional(),
    fs: z.string().optional(),
    fw: z.union([z.string(), z.number()]).optional(),
    ff: z.string().optional(),
    lh: z.string().optional(),
    ls: z.string().optional(),
    ta: z.string().optional(),
    tt: z.string().optional(),
    td: z.string().optional(),
    bg: z.string().optional(),
    bi: z.string().optional(),
    bsz: z.string().optional(),
    bpos: z.string().optional(),
    bw: z.string().optional(),
    bs: z.string().optional(),
    bc: z.string().optional(),
    br: z.string().optional(),
    sh: z.string().optional(),
    op: z.union([z.number(), z.string()]).optional(),
    fl: z.string().optional(),
    tf: z.string().optional(),
    tr: z.string().optional(),
    cur: z.string().optional(),
    hide: z.boolean().optional(),
    css: z.string().optional(),
  })
  .passthrough();

export const NodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    type: z.string().min(1),
    p: z.record(z.string(), z.unknown()).default({}),
    s: z.object({
      d: StyleSchema.default({}),
      t: StyleSchema.default({}),
      m: StyleSchema.default({}),
    }).default({ d: {}, t: {}, m: {} }),
    sh: StyleSchema.optional(),
    m: MotionSchema.optional(),
    cls: z.string().optional(),
    eid: z.string().optional(),
    ch: z.array(NodeSchema).default([]),
  })
);

export const PageGlobalCodeSchema = z.object({
  css: z.string().default(""),
  js: z.string().default(""),
  head: z.string().default(""),
  bodyClass: z.string().default(""),
});

export const PageDocSchema: z.ZodType<PageDoc> = z.object({
  schemaVersion: z.literal(4).default(4),
  tree: z.array(NodeSchema).default([]),
  page: PageGlobalCodeSchema.default({
    css: "",
    js: "",
    head: "",
    bodyClass: "",
  }),
});
