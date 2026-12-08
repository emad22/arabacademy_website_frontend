"use client";

import React, { useState } from "react";
import { useEditorStore } from "../store/editorStore";
import { walkTree } from "../../core/tree";
import type { BuilderNode } from "../../core/types";
import { widgetRegistry } from "../../registry/index";

function LayerItem({
  node,
  depth,
  selectedId,
  onSelect,
  onDelete,
  onDuplicate,
  onRename,
}: {
  node: BuilderNode;
  depth: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(node.name || "");
  const isSelected = selectedId === node.id;
  const widget = widgetRegistry.get(node.type);
  const hasChildren = (node.children?.length ?? 0) > 0;
  const [expanded, setExpanded] = useState(true);

  const displayName = node.name || widget?.label || node.type;

  return (
    <div>
      <div
        onClick={() => onSelect(node.id)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px",
          padding: `4px 8px 4px ${8 + depth * 16}px`,
          background: isSelected ? "#eef2ff" : "transparent",
          borderRadius: "4px",
          cursor: "pointer",
          fontSize: "12px",
          color: isSelected ? "#4f46e5" : "#374151",
          borderLeft: isSelected ? "2px solid #6366f1" : "2px solid transparent",
        }}
      >
        {/* Expand/collapse */}
        {hasChildren && (
          <button
            onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
            style={{ background: "none", border: "none", padding: "0 2px", cursor: "pointer", color: "#94a3b8", fontSize: "10px" }}
          >
            {expanded ? "▼" : "▶"}
          </button>
        )}
        {!hasChildren && <span style={{ width: "16px" }} />}

        {/* Name */}
        {editing ? (
          <input
            autoFocus
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={() => { setEditing(false); onRename(node.id, editName.trim() || ""); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { setEditing(false); onRename(node.id, editName.trim() || ""); }
              if (e.key === "Escape") { setEditing(false); }
            }}
            onClick={(e) => e.stopPropagation()}
            style={{ fontSize: "12px", border: "1px solid #6366f1", borderRadius: "3px", padding: "1px 4px", flex: 1 }}
          />
        ) : (
          <span
            style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
            onDoubleClick={(e) => { e.stopPropagation(); setEditing(true); setEditName(node.name || ""); }}
            title="Double-click to rename"
          >
            {displayName}
          </span>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: "2px", flexShrink: 0 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onDuplicate(node.id); }}
            title="Duplicate"
            style={{ background: "none", border: "none", cursor: "pointer", padding: "0 2px", color: "#94a3b8", fontSize: "11px" }}
          >⧉</button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(node.id); }}
            title="Delete"
            style={{ background: "none", border: "none", cursor: "pointer", padding: "0 2px", color: "#f87171", fontSize: "11px" }}
          >✕</button>
        </div>
      </div>

      {/* Children */}
      {expanded && node.children && (
        <div>
          {node.children.map((child) => (
            <LayerItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              onDelete={onDelete}
              onDuplicate={onDuplicate}
              onRename={onRename}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function LayersPanel() {
  const root = useEditorStore((s) => s.root);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectNode = useEditorStore((s) => s.selectNode);
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const duplicateNode = useEditorStore((s) => s.duplicateNode);
  const updateNodeMeta = useEditorStore((s) => s.updateNodeMeta);

  if (root.length === 0) {
    return (
      <div style={{ padding: "24px 16px", textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>
        No layers yet. Add widgets from the Widgets panel.
      </div>
    );
  }

  return (
    <div style={{ overflowY: "auto", flex: 1, padding: "8px" }}>
      {root.map((node) => (
        <LayerItem
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          onSelect={selectNode}
          onDelete={deleteNode}
          onDuplicate={duplicateNode}
          onRename={(id, name) => updateNodeMeta(id, { name: name || undefined })}
        />
      ))}
    </div>
  );
}
