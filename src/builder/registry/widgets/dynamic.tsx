import React from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode, ResolvedData } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Shortcode Grid Widget ────────────────────────────────────────────────────

const ShortcodePropsSchema = z.object({
  shortcode: z.string().default('[courses category="MSA"]'),
  columns: z.number().int().min(1).max(4).default(3),
  gap: z.string().default("20px"),
});

type ShortcodeProps = z.infer<typeof ShortcodePropsSchema>;

function ShortcodeRender({
  node,
  props,
  data,
  isEditor,
}: {
  node: BuilderNode;
  props: ShortcodeProps;
  data?: ResolvedData;
  isEditor?: boolean;
}) {
  const shortcodeStr = props.shortcode || "";
  const resolvedRaw = data && data[shortcodeStr] ? data[shortcodeStr].items : [];
  const resolved = Array.isArray(resolvedRaw) ? resolvedRaw : [];

  return (
    <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-shortcode-grid")}>
      {resolved && resolved.length > 0 ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${props.columns || 3}, 1fr)`,
            gap: props.gap || "20px",
          }}
        >
          {resolved.map((item, idx) => (
            <div
              key={item.id ?? idx}
              style={{
                background: "white",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                overflow: "hidden",
                boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {item.img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.img}
                  alt={item.title}
                  style={{ width: "100%", height: "160px", objectFit: "cover", display: "block" }}
                />
              ) : null}
              <div style={{ padding: "16px", display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "6px" }}>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#1e293b" }}>{item.title}</h4>
                  {item.price ? (
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "#4f46e5" }}>{item.price}</span>
                  ) : null}
                </div>
                {item.desc ? (
                  <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b", lineHeight: 1.5, flex: 1 }}>
                    {item.desc}
                  </p>
                ) : null}
                <a
                  href={isEditor ? "#" : item.url || "#"}
                  onClick={(e) => isEditor && e.preventDefault()}
                  style={{
                    display: "inline-block",
                    textAlign: "center",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    background: "#4f46e5",
                    color: "white",
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 600,
                    marginTop: "auto",
                  }}
                >
                  {item.btn || "Show Details"}
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          padding: "24px",
          background: "#f8fafc",
          border: "1px dashed #cbd5e1",
          borderRadius: "8px",
          textAlign: "center",
          color: "#64748b",
        }}>
          <div style={{ fontWeight: 600, fontSize: "13px", marginBottom: "4px" }}>
            Shortcode: <code style={{ color: "#4f46e5" }}>{shortcodeStr}</code>
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8" }}>
            {isEditor
              ? "Live shortcode preview resolves automatically from the server."
              : "No items found for this shortcode."}
          </div>
        </div>
      )}
    </div>
  );
}

registerWidget({
  type: "shortcode",
  label: "Shortcode Grid",
  icon: "Code",
  category: "dynamic",
  propsSchema: ShortcodePropsSchema,
  defaults: () => ({
    shortcode: '[courses category="MSA"]',
    columns: 3,
    gap: "20px",
  }),
  controls: [
    { key: "shortcode", label: "Shortcode Expression", type: "shortcode", placeholder: '[courses category="MSA" limit="6"]' },
    { key: "columns", label: "Grid Columns (1-4)", type: "number", min: 1, max: 4 },
    { key: "gap", label: "Grid Gap", type: "text", placeholder: "20px" },
  ],
  Render: ShortcodeRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Raw HTML Widget ──────────────────────────────────────────────────────────

const HtmlPropsSchema = z.object({
  html: z.string().default("<div class=\"p-4 bg-gray-50 rounded-lg\">Custom Raw HTML</div>"),
});

type HtmlProps = z.infer<typeof HtmlPropsSchema>;

function HtmlRender({ node, props }: { node: BuilderNode; props: HtmlProps }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-raw-html")}
      dangerouslySetInnerHTML={{ __html: props.html || "" }}
    />
  );
}

registerWidget({
  type: "html",
  label: "Raw HTML / Embed",
  icon: "Code",
  category: "dynamic",
  propsSchema: HtmlPropsSchema,
  defaults: () => ({ html: "<!-- Insert custom HTML, SVG, or embed code here -->\n<div>Custom HTML</div>" }),
  controls: [
    { key: "html", label: "HTML Code", type: "textarea", permission: "pages.raw_html" },
  ],
  Render: HtmlRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
