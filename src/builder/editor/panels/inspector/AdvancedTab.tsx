"use client";

import React from "react";
import type { BuilderNode } from "../../../core/types";
import { useEditorStore } from "../../store/editorStore";

interface AdvancedTabProps {
  node: BuilderNode;
}

export function AdvancedTab({ node }: AdvancedTabProps) {
  const updateNodeMeta = useEditorStore((s) => s.updateNodeMeta);

  const hidden = node.hidden || {};

  const handleToggleHide = (device: "desktop" | "tablet" | "mobile") => {
    updateNodeMeta(node.id, {
      hidden: {
        ...hidden,
        [device]: !hidden[device],
      },
    });
  };

  return (
    <div style={{ padding: "12px 16px" }}>
      {/* Layer Name */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Layer Name
        </label>
        <input
          type="text"
          value={node.name || ""}
          placeholder={node.type}
          onChange={(e) => updateNodeMeta(node.id, { name: e.target.value })}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
        />
        <span style={{ fontSize: "10px", color: "#94a3b8", display: "block", marginTop: "2px" }}>
          Descriptive name shown in the Layers panel.
        </span>
      </div>

      {/* Anchor ID */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Anchor ID (HTML ID)
        </label>
        <input
          type="text"
          value={node.anchorId || ""}
          placeholder="e.g. features-section"
          onChange={(e) => {
            const sanitized = e.target.value.replace(/[^a-zA-Z0-9_-]/g, "");
            updateNodeMeta(node.id, { anchorId: sanitized });
          }}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
        />
        <span style={{ fontSize: "10px", color: "#94a3b8", display: "block", marginTop: "2px" }}>
          Link directly to this element using #{node.anchorId || "id"}.
        </span>
      </div>

      {/* CSS Classes */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Custom CSS Classes
        </label>
        <input
          type="text"
          value={node.className || ""}
          placeholder="e.g. shadow-lg custom-hero"
          onChange={(e) => updateNodeMeta(node.id, { className: e.target.value })}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px" }}
        />
      </div>

      {/* Responsive Visibility */}
      <div style={{ marginBottom: "14px", borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#334155", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Responsive Visibility
        </label>

        {(["desktop", "tablet", "mobile"] as const).map((d) => (
          <div key={d} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
            <span style={{ fontSize: "12px", color: "#475569", textTransform: "capitalize" }}>
              Hide on {d}
            </span>
            <input
              type="checkbox"
              checked={Boolean(hidden[d])}
              onChange={() => handleToggleHide(d)}
              style={{ width: "16px", height: "16px", cursor: "pointer" }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
