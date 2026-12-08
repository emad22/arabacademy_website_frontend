import React from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Section ──────────────────────────────────────────────────────────────────

const SectionPropsSchema = z.object({
  layout: z.string().default("1"),
  columns: z.number().int().min(1).max(6).default(1),
  contentWidth: z.enum(["boxed", "narrow", "full"]).default("boxed"),
  maxWidth: z.string().default("1200px"),
  gap: z.string().default("20px"),
  height: z.enum(["default", "screen", "custom"]).default("default"),
  minHeight: z.string().default("450px"),
  verticalAlign: z.enum(["stretch", "middle", "top", "bottom"]).default("stretch"),
  paddingPreset: z.enum(["none", "compact", "standard", "large", "hero", "custom"]).default("standard"),
  paddingOverride: z.string().optional(),
  bgType: z.enum(["none", "color", "image"]).default("none"),
  bgColor: z.string().default("#ffffff"),
  bgImage: z.string().default(""),
  bgOverlay: z.string().default(""),
  htmlTag: z.enum(["section", "div", "header", "footer", "main", "article"]).default("section"),
  fontLinks: z.array(z.string()).optional(),
});
type SectionProps = z.infer<typeof SectionPropsSchema>;

function SectionRender({
  node,
  props,
  children,
  isEditor,
}: {
  node: BuilderNode;
  props: SectionProps;
  children?: React.ReactNode;
  isEditor?: boolean;
}) {
  const Tag = (props.htmlTag || "section") as keyof React.JSX.IntrinsicElements;
  const className = getNodeClasses(node, "builder-section");

  // Padding presets
  const paddingMap: Record<string, string> = {
    none: "0",
    compact: "32px 16px",
    standard: "64px 20px",
    large: "96px 24px",
    hero: "128px 24px",
  };
  const padding =
    props.paddingPreset === "custom"
      ? props.paddingOverride || paddingMap.standard
      : props.paddingOverride && props.paddingPreset === "none"
        ? props.paddingOverride
        : paddingMap[props.paddingPreset || "standard"] || paddingMap.standard;

  // Min Height
  let minHeight: string | undefined = undefined;
  if (props.height === "screen") {
    minHeight = "100vh";
  } else if (props.height === "custom") {
    minHeight = props.minHeight || "450px";
  } else if (isEditor) {
    minHeight = "100px";
  }

  // Vertical alignment for columns
  const alignMap: Record<string, string> = {
    top: "flex-start",
    middle: "center",
    bottom: "flex-end",
    stretch: "stretch",
  };
  const alignItems = alignMap[props.verticalAlign || "stretch"] || "stretch";

  // Inner container style
  const innerStyle: React.CSSProperties = {
    display: "flex",
    flexWrap: "wrap",
    gap: props.gap !== undefined && props.gap !== "" ? props.gap : "20px",
    width: "100%",
    alignItems,
    boxSizing: "border-box",
  };

  if (props.contentWidth === "boxed" || props.contentWidth === "narrow") {
    innerStyle.maxWidth = props.contentWidth === "narrow" ? "860px" : props.maxWidth || "1200px";
    innerStyle.marginInline = "auto";
  }

  // Background style
  const bgStyle: React.CSSProperties = {
    width: "100%",
    position: "relative",
    padding,
    minHeight,
    boxSizing: "border-box",
  };

  if (props.bgType === "color" && props.bgColor) {
    bgStyle.backgroundColor = props.bgColor;
  } else if (props.bgType === "image" && props.bgImage && props.bgImage !== "null") {
    bgStyle.backgroundImage = `url(${props.bgImage})`;
    bgStyle.backgroundSize = "cover";
    bgStyle.backgroundPosition = "center";
  }

  // Check if all columns in this section are empty
  const hasContent = node.children?.some((col) => col.children && col.children.length > 0);

  return (
    <Tag id={node.anchorId || undefined} className={className} style={bgStyle}>
      {(props.fontLinks || []).map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      {/* Background Overlay if enabled */}
      {props.bgType === "image" && props.bgOverlay && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: props.bgOverlay,
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      )}
      <div className="section-inner" style={{ ...innerStyle, position: "relative", zIndex: 2 }}>
        {/* Quick Structure Selector on Canvas for empty sections */}
        {isEditor && !hasContent && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              marginBottom: "16px",
              padding: "12px 16px",
              background: "rgba(238, 242, 255, 0.95)",
              border: "1px dashed #818cf8",
              borderRadius: "10px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 2px 8px rgba(99, 102, 241, 0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", fontWeight: 700, color: "#4338ca", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              <span>⊞</span> Select Section Structure (Columns & Ratios)
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", justifyContent: "center" }}>
              {[
                { key: "1", label: "100%", parts: [100] },
                { key: "2-equal", label: "50 : 50", parts: [50, 50] },
                { key: "2-1-3", label: "25 : 75 (1:3)", parts: [25, 75] },
                { key: "2-3-1", label: "75 : 25 (3:1)", parts: [75, 25] },
                { key: "2-1-2", label: "33 : 67 (1:2)", parts: [33, 67] },
                { key: "2-2-1", label: "67 : 33 (2:1)", parts: [67, 33] },
                { key: "3-equal", label: "33 : 33 : 33", parts: [33, 33, 34] },
                { key: "3-1-2-1", label: "25 : 50 : 25", parts: [25, 50, 25] },
                { key: "4-equal", label: "4 Columns", parts: [25, 25, 25, 25] },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    const { useEditorStore } = require("../../editor/store/editorStore");
                    useEditorStore.getState().updateNodeProps(node.id, { layout: p.key });
                  }}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "3px",
                    padding: "4px 8px",
                    background: (props.layout || "1") === p.key ? "#4f46e5" : "white",
                    color: (props.layout || "1") === p.key ? "white" : "#334155",
                    border: (props.layout || "1") === p.key ? "1px solid #4338ca" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "10px",
                    fontWeight: 600,
                    transition: "all 120ms ease",
                  }}
                >
                  <div style={{ display: "flex", gap: "2px", width: "42px", height: "12px", background: "#f1f5f9", padding: "1px", borderRadius: "2px" }}>
                    {p.parts.map((pct, idx) => (
                      <div
                        key={idx}
                        style={{
                          flex: pct,
                          background: (props.layout || "1") === p.key ? "white" : "#818cf8",
                          borderRadius: "1px",
                        }}
                      />
                    ))}
                  </div>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {children}
      </div>
    </Tag>
  );
}

registerWidget({
  type: "section",
  label: "Section",
  icon: "Rows",
  category: "layout",
  propsSchema: SectionPropsSchema,
  defaults: () => ({
    layout: "1",
    columns: 1,
    contentWidth: "boxed",
    maxWidth: "1200px",
    gap: "20px",
    height: "default",
    minHeight: "450px",
    verticalAlign: "stretch",
    paddingPreset: "standard",
    bgType: "none",
    bgColor: "#ffffff",
    bgImage: "",
    bgOverlay: "",
    htmlTag: "section",
  }),
  controls: [
    {
      key: "layout",
      label: "Columns Layout (Structure)",
      type: "structure",
    },
    {
      key: "contentWidth",
      label: "Content Width",
      type: "select",
      options: [
        { label: "Boxed Container (1200px)", value: "boxed" },
        { label: "Narrow Container (860px)", value: "narrow" },
        { label: "Full Width (100% Stretch)", value: "full" },
      ],
    },
    {
      key: "maxWidth",
      label: "Custom Container Max Width",
      type: "text",
      placeholder: "e.g. 1200px or 1400px",
      condition: { key: "contentWidth", value: "boxed" },
    },
    {
      key: "gap",
      label: "Columns Gap",
      type: "select",
      options: [
        { label: "Default (20px)", value: "20px" },
        { label: "No Gap (0px)", value: "0px" },
        { label: "Narrow (10px)", value: "10px" },
        { label: "Medium (24px)", value: "24px" },
        { label: "Extended (30px)", value: "30px" },
        { label: "Wide (40px)", value: "40px" },
        { label: "Extra Wide (56px)", value: "56px" },
      ],
    },
    {
      key: "height",
      label: "Section Height",
      type: "select",
      options: [
        { label: "Fit to Content (Default)", value: "default" },
        { label: "Fit to Screen (100vh)", value: "screen" },
        { label: "Custom Minimum Height", value: "custom" },
      ],
    },
    {
      key: "minHeight",
      label: "Minimum Height",
      type: "text",
      placeholder: "e.g. 450px",
      condition: { key: "height", value: "custom" },
    },
    {
      key: "verticalAlign",
      label: "Columns Vertical Alignment",
      type: "select",
      options: [
        { label: "Stretch (Equal Height Columns)", value: "stretch" },
        { label: "Middle (Vertically Centered)", value: "middle" },
        { label: "Top (Align to Top)", value: "top" },
        { label: "Bottom (Align to Bottom)", value: "bottom" },
      ],
    },
    {
      key: "paddingPreset",
      label: "Section Spacing (Padding)",
      type: "select",
      options: [
        { label: "Standard (64px Top & Bottom)", value: "standard" },
        { label: "Compact (32px Top & Bottom)", value: "compact" },
        { label: "Large (96px Top & Bottom)", value: "large" },
        { label: "Hero Banner (128px Top & Bottom)", value: "hero" },
        { label: "Custom Padding", value: "custom" },
        { label: "None (0px Padding)", value: "none" },
      ],
    },
    {
      key: "paddingOverride",
      label: "Custom Padding (CSS)",
      type: "text",
      placeholder: "e.g. 120px 0px",
      condition: { key: "paddingPreset", value: "custom" },
    },
    {
      key: "bgType",
      label: "Background Type",
      type: "select",
      options: [
        { label: "None / Transparent", value: "none" },
        { label: "Solid Background Color", value: "color" },
        { label: "Background Image", value: "image" },
      ],
    },
    {
      key: "bgColor",
      label: "Background Color",
      type: "color",
      condition: { key: "bgType", value: "color" },
    },
    {
      key: "bgImage",
      label: "Background Image URL",
      type: "image",
      condition: { key: "bgType", value: "image" },
    },
    {
      key: "bgOverlay",
      label: "Background Overlay (tint)",
      type: "text",
      placeholder: "e.g. rgba(0,0,0,0.5)",
      condition: { key: "bgType", value: "image" },
    },
    {
      key: "htmlTag",
      label: "HTML Semantic Tag",
      type: "select",
      options: [
        { label: "<section> (Standard Section)", value: "section" },
        { label: "<div> (Generic Container)", value: "div" },
        { label: "<header> (Page Header)", value: "header" },
        { label: "<footer> (Page Footer)", value: "footer" },
        { label: "<main> (Main Content)", value: "main" },
        { label: "<article> (Independent Article)", value: "article" },
      ],
    },
  ],
  Render: SectionRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Column ───────────────────────────────────────────────────────────────────

const ColumnPropsSchema = z.object({
  span: z.coerce.number().int().min(1).max(12).default(12),
  verticalAlign: z.enum(["stretch", "middle", "top", "bottom"]).default("stretch"),
  padding: z.string().default("16px"),
  bgType: z.enum(["none", "color"]).default("none"),
  bgColor: z.string().default("#ffffff"),
  htmlTag: z.enum(["div", "aside", "article"]).default("div"),
  direction: z.enum(["column", "row"]).default("column"),
  widthMode: z.enum(["fill", "auto", "block"]).default("fill"),
  noWrap: z.boolean().optional(),
});
type ColumnProps = z.infer<typeof ColumnPropsSchema>;

function ColumnRender({
  node,
  props,
  children,
  isEditor,
}: {
  node: BuilderNode;
  props: ColumnProps;
  children?: React.ReactNode;
  isEditor?: boolean;
}) {
  const Tag = (props.htmlTag || "div") as keyof React.JSX.IntrinsicElements;
  const span = typeof props.span === "number" ? props.span : 12;
  const isRow = (props.direction || "column") === "row";
  const widthMode = props.widthMode || "fill";
  const fitsContent = widthMode === "auto";
  // "block" = full width but no flex-grow, so stacked groups don't stretch apart
  const blockFlow = widthMode === "block";
  // Converted nodes keep their source pixel width (e.g. a Figma 600px visual
  // column). An inline `width: auto` would override that class width and let the
  // column's content blow past it.
  const classWidth = (node.style?.desktop?.normal as Record<string, string> | undefined)?.width;
  const explicitPxWidth = typeof classWidth === "string" && /^\d+(?:\.\d+)?px$/.test(classWidth) ? classWidth : undefined;
  const alignMap: Record<string, string> = {
    top: "flex-start",
    middle: "center",
    bottom: "flex-end",
    stretch: "stretch",
  };
  const justifyContent = alignMap[props.verticalAlign || "stretch"] || "stretch";

  return (
    <Tag
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-column")}
      style={{
        width: fitsContent ? explicitPxWidth || "auto" : "100%",
        display: "flex",
        flexDirection: isRow ? "row" : "column",
        flexWrap: isRow ? (props.noWrap ? "nowrap" : "wrap") : undefined,
        justifyContent: isRow ? "flex-start" : justifyContent,
        alignItems: isRow ? justifyContent : undefined,
        flex: fitsContent
          ? explicitPxWidth
            ? "0 0 auto"
            : "0 1 auto"
          : blockFlow
            ? "0 0 auto"
            : `${span} 1 0%`,
        padding: props.padding || "16px",
        backgroundColor: props.bgType === "color" && props.bgColor ? props.bgColor : undefined,
        minHeight: isEditor && React.Children.count(children) === 0 ? "80px" : undefined,
        boxSizing: "border-box",
      }}
    >
      {children}
    </Tag>
  );
}

registerWidget({
  type: "column",
  label: "Column",
  icon: "Columns",
  category: "layout",
  propsSchema: ColumnPropsSchema,
  defaults: () => ({ span: 12, verticalAlign: "stretch", padding: "16px", bgType: "none", bgColor: "#ffffff", htmlTag: "div" }),
  controls: [
    {
      key: "span",
      label: "Column Width (Span / 12)",
      type: "select",
      options: [
        { label: "100% (Full Width - 12 cols)", value: "12" },
        { label: "75% (Wide - 9 cols - 3:1)", value: "9" },
        { label: "66.7% (2/3 Width - 8 cols)", value: "8" },
        { label: "50% (Half Width - 6 cols)", value: "6" },
        { label: "33.3% (1/3 Width - 4 cols)", value: "4" },
        { label: "25% (Quarter Width - 3 cols - 1:3)", value: "3" },
        { label: "16.7% (Sixth Width - 2 cols)", value: "2" },
      ],
    },
    {
      key: "verticalAlign",
      label: "Content Vertical Alignment",
      type: "select",
      options: [
        { label: "Stretch (Full Height)", value: "stretch" },
        { label: "Middle (Centered)", value: "middle" },
        { label: "Top (Align to Top)", value: "top" },
        { label: "Bottom (Align to Bottom)", value: "bottom" },
      ],
    },
    {
      key: "padding",
      label: "Column Padding",
      type: "select",
      options: [
        { label: "Standard (16px)", value: "16px" },
        { label: "Compact (8px)", value: "8px" },
        { label: "Spacious (24px)", value: "24px" },
        { label: "None (0px)", value: "0px" },
      ],
    },
    {
      key: "bgType",
      label: "Background",
      type: "select",
      options: [
        { label: "None / Transparent", value: "none" },
        { label: "Solid Color", value: "color" },
      ],
    },
    {
      key: "bgColor",
      label: "Background Color",
      type: "color",
      condition: { key: "bgType", value: "color" },
    },
    {
      key: "htmlTag",
      label: "HTML Tag",
      type: "select",
      options: [
        { label: "<div>", value: "div" },
        { label: "<aside>", value: "aside" },
        { label: "<article>", value: "article" },
      ],
    },
  ],
  Render: ColumnRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
