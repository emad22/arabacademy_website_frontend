"use client";

import React, { useMemo } from "react";
import { useEditorStore } from "../store/editorStore";
import { getAllWidgets, createWidgetNode } from "../../registry/index";
import { findNode } from "../../core/tree";
import type { BuilderNode } from "../../core/types";

const CATEGORIES = [
  { key: "layout", label: "Layout" },
  { key: "basic", label: "Basic" },
  { key: "content", label: "Content" },
  { key: "media", label: "Media" },
  { key: "business", label: "Business" },
  { key: "dynamic", label: "Dynamic" },
  { key: "advanced", label: "Advanced / Code" },
] as const;

interface WidgetCardProps {
  type: string;
  label: string;
  icon: string;
}

function WidgetCard({ type, label, icon }: WidgetCardProps) {
  const addNode = useEditorStore((s) => s.addNode);
  const addNodeAdjacent = useEditorStore((s) => s.addNodeAdjacent);

  function handleClick() {
    const selectedId = useEditorStore.getState().selectedId;
    const root = useEditorStore.getState().root;
    const newNode = createWidgetNode(type);

    if (selectedId) {
      const selectedNode = findNode(root, selectedId);
      if (selectedNode) {
        if (selectedNode.type === "section" || selectedNode.type === "column") {
          addNode(newNode, selectedId);
          return;
        } else {
          addNodeAdjacent(newNode, selectedId, "after");
          return;
        }
      }
    }

    addNode(newNode, null);
  }

  function handleDragStart(e: React.DragEvent) {
    e.dataTransfer.setData("builder/widget-type", type);
    e.dataTransfer.effectAllowed = "copy";
  }

  return (
    <button
      draggable
      onDragStart={handleDragStart}
      onClick={handleClick}
      title={`Add ${label}`}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "4px",
        padding: "10px 6px",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        background: "white",
        cursor: "grab",
        fontSize: "11px",
        fontWeight: 500,
        color: "#475569",
        transition: "all 150ms ease",
        textAlign: "center",
        lineHeight: 1.3,
        userSelect: "none",
      }}
      className="widget-card"
    >
      <span style={{ fontSize: "18px" }}>⊞</span>
      {label}
    </button>
  );
}

export function WidgetsPanel() {
  const allWidgets = useMemo(() => getAllWidgets(), []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "12px", overflowY: "auto", flex: 1 }}>
      {CATEGORIES.map(({ key, label }) => {
        const widgets = allWidgets.filter((w) => w.category === key);
        if (widgets.length === 0) return null;
        return (
          <div key={key}>
            <div style={{ fontSize: "10px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#94a3b8", marginBottom: "6px", padding: "0 2px" }}>
              {label}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "6px" }}>
              {widgets.map((w) => (
                <WidgetCard key={w.type} type={w.type} label={w.label} icon={w.icon} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
