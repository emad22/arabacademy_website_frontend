"use client";

import React, { useState } from "react";
import { useEditorStore, useSelectedNode } from "../../store/editorStore";
import { widgetRegistry } from "../../../registry";
import { ContentTab } from "./ContentTab";
import { StyleTab } from "./StyleTab";
import { MotionTab } from "./MotionTab";
import { AdvancedTab } from "./AdvancedTab";

type InspectorTab = "content" | "style" | "motion" | "advanced";

export function InspectorShell() {
  const selectedNode = useSelectedNode();
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const duplicateNode = useEditorStore((s) => s.duplicateNode);
  const selectNode = useEditorStore((s) => s.selectNode);

  const [tab, setTab] = useState<InspectorTab>("content");

  if (!selectedNode) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        color: "#94a3b8",
        padding: "32px 16px",
        textAlign: "center",
      }}>
        <div style={{ fontSize: "28px", marginBottom: "8px" }}>🎯</div>
        <p style={{ fontSize: "13px", fontWeight: 600, color: "#64748b", margin: "0 0 4px" }}>
          No Element Selected
        </p>
        <p style={{ fontSize: "11px", margin: 0, lineHeight: 1.4 }}>
          Click any element on the canvas to configure its content, styles, and motion.
        </p>
      </div>
    );
  }

  const widget = widgetRegistry.get(selectedNode.type);
  const label = selectedNode.name || widget?.label || selectedNode.type;

  const TABS: { key: InspectorTab; label: string }[] = [
    { key: "content", label: "Content" },
    { key: "style", label: "Style" },
    { key: "motion", label: "Motion" },
    { key: "advanced", label: "Advanced" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "white" }}>
      {/* Node Header */}
      <div style={{
        padding: "8px 10px",
        borderBottom: "1px solid #e2e8f0",
        background: "#f8fafc",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "6px",
        minHeight: "44px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "5px", overflow: "hidden", flex: 1, minWidth: 0 }}>
          <span style={{
            fontSize: "10px", fontWeight: 700,
            background: "#e0e7ff", color: "#4338ca",
            padding: "2px 5px", borderRadius: "4px",
            flexShrink: 0,
          }}>
            {widget?.label || selectedNode.type}
          </span>
          <span style={{
            fontSize: "11px", fontWeight: 600, color: "#1e293b",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {selectedNode.name || `#${selectedNode.id}`}
          </span>
        </div>

        <div style={{ display: "flex", gap: "3px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => duplicateNode(selectedNode.id)}
            title="Duplicate element"
            style={{ padding: "3px 5px", background: "white", border: "1px solid #cbd5e1", borderRadius: "4px", cursor: "pointer", fontSize: "11px" }}
          >
            ❐
          </button>
          <button
            type="button"
            onClick={() => deleteNode(selectedNode.id)}
            title="Delete element"
            style={{ padding: "3px 5px", background: "#fee2e2", border: "1px solid #fca5a5", color: "#b91c1c", borderRadius: "4px", cursor: "pointer", fontSize: "11px" }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Tabs bar — 4 tabs, each with a short icon label to avoid overflow */}
      <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", background: "white", overflowX: "auto" }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            style={{
              flex: "1 0 0",
              padding: "8px 2px",
              fontSize: "11px",
              fontWeight: tab === t.key ? 700 : 500,
              color: tab === t.key ? "#4f46e5" : "#64748b",
              border: "none",
              borderBottom: tab === t.key ? "2px solid #4f46e5" : "2px solid transparent",
              background: tab === t.key ? "#f5f3ff" : "transparent",
              cursor: "pointer",
              transition: "all 120ms ease",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {tab === "content" && <ContentTab key={selectedNode.id} node={selectedNode} />}
        {tab === "style" && <StyleTab key={selectedNode.id} node={selectedNode} />}
        {tab === "motion" && <MotionTab key={selectedNode.id} node={selectedNode} />}
        {tab === "advanced" && <AdvancedTab key={selectedNode.id} node={selectedNode} />}
      </div>
    </div>
  );
}
