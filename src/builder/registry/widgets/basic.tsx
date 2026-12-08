import React from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Heading ──────────────────────────────────────────────────────────────────

const HeadingPropsSchema = z.object({
  text: z.string().default("Your Heading"),
  tag: z.enum(["h1", "h2", "h3", "h4", "h5", "h6"]).default("h2"),
  link: z.string().optional(),
});
type HeadingProps = z.infer<typeof HeadingPropsSchema>;

function HeadingRender({ node, props }: { node: BuilderNode; props: HeadingProps; children?: React.ReactNode; isEditor?: boolean }) {
  const Tag = props.tag as keyof React.JSX.IntrinsicElements;
  const className = getNodeClasses(node, "builder-heading");

  const inner = props.link
    ? <a href={props.link}>{props.text}</a>
    : props.text;

  return (
    <Tag id={node.anchorId || undefined} className={className}>
      {inner}
    </Tag>
  );
}

registerWidget({
  type: "heading",
  label: "Heading",
  icon: "Heading",
  category: "basic",
  propsSchema: HeadingPropsSchema,
  defaults: () => ({ text: "Your Heading", tag: "h2" }),
  inlineEditable: "text",
  controls: [
    { key: "text", label: "Text", type: "text", placeholder: "Enter heading text" },
    { key: "tag", label: "HTML Tag", type: "select", options: [
      { label: "H1", value: "h1" }, { label: "H2", value: "h2" }, { label: "H3", value: "h3" },
      { label: "H4", value: "h4" }, { label: "H5", value: "h5" }, { label: "H6", value: "h6" },
    ]},
    { key: "link", label: "Link URL", type: "text", placeholder: "https://..." },
  ],
  Render: HeadingRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Text ─────────────────────────────────────────────────────────────────────

const TextPropsSchema = z.object({
  html: z.string().default("<p>Start editing your text…</p>"),
});
type TextProps = z.infer<typeof TextPropsSchema>;

function TextRender({ node, props }: { node: BuilderNode; props: TextProps; isEditor?: boolean }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-text")}
      dangerouslySetInnerHTML={{ __html: props.html }}
    />
  );
}

registerWidget({
  type: "text",
  label: "Text",
  icon: "AlignLeft",
  category: "basic",
  propsSchema: TextPropsSchema,
  defaults: () => ({ html: "<p>Start editing your text…</p>" }),
  controls: [
    { key: "html", label: "Content", type: "richtext" },
  ],
  Render: TextRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Button ───────────────────────────────────────────────────────────────────

const ButtonPropsSchema = z.object({
  label: z.string().default("Click Here"),
  url: z.string().default("#"),
  target: z.enum(["_self", "_blank"]).default("_self"),
  variant: z.enum(["solid", "outline", "ghost", "link"]).default("solid"),
  size: z.enum(["sm", "md", "lg"]).default("md"),
  align: z.enum(["start", "center", "end", "stretch"]).default("start"),
  icon: z.string().optional(),
  iconPosition: z.enum(["start", "end"]).default("end"),
});
type ButtonProps = z.infer<typeof ButtonPropsSchema>;

function ButtonRender({ node, props }: { node: BuilderNode; props: ButtonProps; isEditor?: boolean }) {
  const sizeClasses: Record<string, string> = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };
  const alignClasses: Record<string, string> = {
    start: "inline-flex self-start",
    center: "inline-flex self-center",
    end: "inline-flex self-end",
    stretch: "flex w-full justify-center",
  };

  const isStretch = props.align === "stretch";

  return (
    <div
      className={getNodeClasses(node, alignClasses[props.align] || "inline-flex self-start")}
      style={isStretch ? { width: "100%", display: "flex", justifyContent: "center" } : undefined}
    >
      <a
        href={props.url}
        target={props.target}
        rel={props.target === "_blank" ? "noopener noreferrer" : undefined}
        className={`builder-button inline-flex items-center gap-2 font-medium rounded-lg transition-colors ${sizeClasses[props.size] || sizeClasses.md} btn-${props.variant}`}
        style={isStretch ? { width: "100%", justifyContent: "center" } : undefined}
      >
        {props.icon && props.iconPosition === "start" && (
          <span className="btn-icon">{props.icon}</span>
        )}
        {props.label}
        {props.icon && props.iconPosition === "end" && (
          <span className="btn-icon">{props.icon}</span>
        )}
      </a>
    </div>
  );
}

registerWidget({
  type: "button",
  label: "Button",
  icon: "MousePointerClick",
  category: "basic",
  propsSchema: ButtonPropsSchema,
  defaults: () => ({ label: "Click Here", url: "#", target: "_self", variant: "solid", size: "md", align: "start", iconPosition: "end" }),
  inlineEditable: "label",
  controls: [
    { key: "label", label: "Label", type: "text", placeholder: "Button label" },
    { key: "url", label: "URL / Link", type: "link" },
    { key: "target", label: "Open in", type: "select", options: [
      { label: "Same tab", value: "_self" }, { label: "New tab", value: "_blank" },
    ]},
    { key: "variant", label: "Style", type: "select", options: [
      { label: "Solid", value: "solid" }, { label: "Outline", value: "outline" },
      { label: "Ghost", value: "ghost" }, { label: "Link", value: "link" },
    ]},
    { key: "size", label: "Size", type: "select", options: [
      { label: "Small", value: "sm" }, { label: "Medium", value: "md" }, { label: "Large", value: "lg" },
    ]},
    { key: "align", label: "Alignment", type: "select", options: [
      { label: "Start", value: "start" }, { label: "Center", value: "center" },
      { label: "End", value: "end" }, { label: "Full Width", value: "stretch" },
    ]},
  ],
  Render: ButtonRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Image ────────────────────────────────────────────────────────────────────

const ImagePropsSchema = z.object({
  src: z.string().default(""),
  alt: z.string().default(""),
  width: z.number().optional(),
  height: z.number().optional(),
  link: z.string().optional(),
  linkTarget: z.enum(["_self", "_blank"]).default("_self"),
  objectFit: z.enum(["contain", "cover", "fill", "none"]).default("cover"),
  align: z.enum(["start", "center", "end"]).default("start"),
  caption: z.string().optional(),
  lazy: z.boolean().default(true),
});
type ImageProps = z.infer<typeof ImagePropsSchema>;

function ImageRender({ node, props }: { node: BuilderNode; props: ImageProps; isEditor?: boolean }) {
  if (!props.src || props.src === "null" || props.src === "undefined") {
    return (
      <div className={getNodeClasses(node, "builder-image-placeholder")}
        style={{ background: "#f3f4f6", minHeight: "120px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px" }}>
        <span style={{ color: "#9ca3af", fontSize: "0.75rem" }}>📷 No image selected</span>
      </div>
    );
  }

  const alignClasses: Record<string, string> = { start: "text-start", center: "text-center", end: "text-end" };

  const img = (
    <img
      src={props.src}
      alt={props.alt}
      width={props.width || undefined}
      height={props.height || undefined}
      loading={props.lazy ? "lazy" : "eager"}
      style={{ objectFit: props.objectFit, maxWidth: "100%" }}
      className="builder-img"
    />
  );

  return (
    <figure
      id={node.anchorId || undefined}
      className={getNodeClasses(node, `builder-image ${alignClasses[props.align] || "text-start"}`)}
    >
      {props.link ? (
        <a href={props.link} target={props.linkTarget}
          rel={props.linkTarget === "_blank" ? "noopener noreferrer" : undefined}>
          {img}
        </a>
      ) : img}
      {props.caption && <figcaption>{props.caption}</figcaption>}
    </figure>
  );
}

registerWidget({
  type: "image",
  label: "Image",
  icon: "ImageIcon",
  category: "basic",
  propsSchema: ImagePropsSchema,
  defaults: () => ({ src: "", alt: "", objectFit: "cover", align: "start", linkTarget: "_self", lazy: true }),
  controls: [
    { key: "src", label: "Image", type: "image" },
    { key: "alt", label: "Alt Text", type: "text", placeholder: "Describe the image" },
    { key: "caption", label: "Caption", type: "text" },
    { key: "link", label: "Link URL", type: "link" },
    { key: "objectFit", label: "Object Fit", type: "select", options: [
      { label: "Cover", value: "cover" }, { label: "Contain", value: "contain" },
      { label: "Fill", value: "fill" }, { label: "None", value: "none" },
    ]},
    { key: "align", label: "Alignment", type: "select", options: [
      { label: "Start", value: "start" }, { label: "Center", value: "center" }, { label: "End", value: "end" },
    ]},
    { key: "lazy", label: "Lazy Load", type: "switch" },
  ],
  Render: ImageRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Spacer ───────────────────────────────────────────────────────────────────

const SpacerPropsSchema = z.object({
  height: z.string().default("48px"),
});

function SpacerRender({ node, props }: { node: BuilderNode; props: { height: string }; isEditor?: boolean }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-spacer")}
      style={{ height: props.height, minHeight: "1px" }}
      aria-hidden="true"
    />
  );
}

registerWidget({
  type: "spacer",
  label: "Spacer",
  icon: "ArrowUpDown",
  category: "layout",
  propsSchema: SpacerPropsSchema,
  defaults: () => ({ height: "48px" }),
  controls: [
    { key: "height", label: "Height", type: "text", placeholder: "e.g. 48px" },
  ],
  Render: SpacerRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Divider ──────────────────────────────────────────────────────────────────

const DividerPropsSchema = z.object({
  style: z.enum(["solid", "dashed", "dotted"]).default("solid"),
  color: z.string().default("#e5e7eb"),
  thickness: z.string().default("1px"),
  width: z.string().default("100%"),
  align: z.enum(["start", "center", "end"]).default("center"),
});

function DividerRender({ node, props }: { node: BuilderNode; props: { style: string; color: string; thickness: string; width: string; align: string }; isEditor?: boolean }) {
  const alignClasses: Record<string, string> = { start: "mr-auto", center: "mx-auto", end: "ml-auto" };
  return (
    <div className={getNodeClasses(node, "builder-divider")} style={{ display: "flex" }}>
      <hr
        style={{
          border: "none",
          borderTopStyle: props.style as "solid" | "dashed" | "dotted",
          borderTopWidth: props.thickness,
          borderTopColor: props.color,
          width: props.width,
        }}
        className={alignClasses[props.align] || "mx-auto"}
      />
    </div>
  );
}

registerWidget({
  type: "divider",
  label: "Divider",
  icon: "Minus",
  category: "layout",
  propsSchema: DividerPropsSchema,
  defaults: () => ({ style: "solid", color: "#e5e7eb", thickness: "1px", width: "100%", align: "center" }),
  controls: [
    { key: "style", label: "Line Style", type: "select", options: [
      { label: "Solid", value: "solid" }, { label: "Dashed", value: "dashed" }, { label: "Dotted", value: "dotted" },
    ]},
    { key: "color", label: "Color", type: "color" },
    { key: "thickness", label: "Thickness", type: "text", placeholder: "1px" },
    { key: "width", label: "Width", type: "text", placeholder: "100%" },
    { key: "align", label: "Alignment", type: "select", options: [
      { label: "Start", value: "start" }, { label: "Center", value: "center" }, { label: "End", value: "end" },
    ]},
  ],
  Render: DividerRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
