"use client";

import React, { useState } from "react";
import { useEditorStore, useTemporal } from "../store/editorStore";
import type { DeviceMode } from "../store/editorStore";
import { BREAKPOINTS } from "../../style/breakpoints";

interface TopbarProps {
  pageTitle?: string;
  isPublished?: boolean;
  onSave?: () => void;
  onPublish?: () => void;
  onUnpublish?: () => void;
  onPreview?: () => void;
  onBack?: () => void;
  publishing?: boolean;
}

export function Topbar({ pageTitle, isPublished = false, onSave, onPublish, onUnpublish, onPreview, onBack, publishing }: TopbarProps) {
  const device         = useEditorStore((s) => s.device);
  const setDevice      = useEditorStore((s) => s.setDevice);
  const previewMode    = useEditorStore((s) => s.previewMode);
  const setPreviewMode = useEditorStore((s) => s.setPreviewMode);
  const saveStatus     = useEditorStore((s) => s.saveStatus);
  const dirty          = useEditorStore((s) => s.dirty);

  const canUndo = useTemporal((s) => s.pastStates.length > 0);
  const canRedo = useTemporal((s) => s.futureStates.length > 0);

  const statusColor =
    saveStatus === "saved"    ? "#86efac" :
    saveStatus === "conflict" ? "#fca5a5" :
    saveStatus === "error"    ? "#fca5a5" :
    saveStatus === "saving"   ? "#fde68a" :
    "rgba(255,255,255,0.5)";

  const statusLabel =
    saveStatus === "saving"   ? "Saving…"      :
    saveStatus === "saved"    ? "Saved ✓"       :
    saveStatus === "conflict" ? "Conflict ⚠"   :
    saveStatus === "error"    ? "Save error ✕"  :
    dirty                     ? "● Unsaved"     :
    "Up to date";

  const deviceIcons: Record<DeviceMode, string> = {
    desktop: "🖥",
    tablet:  "📱",
    mobile:  "📲",
  };

  return (
    <header style={{
      height: "56px",
      background: "#1e1b4b",
      color: "white",
      display: "flex",
      alignItems: "center",
      padding: "0 12px",
      gap: "8px",
      flexShrink: 0,
      zIndex: 50,
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
    }}>
      {/* Back */}
      <button
        onClick={onBack}
        style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "5px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}
      >
        ← Back
      </button>

      {/* Page title + published badge */}
      <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1, overflow: "hidden" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {pageTitle || "Page Builder V4"}
        </span>
        <span style={{
          fontSize: "10px",
          fontWeight: 700,
          padding: "2px 7px",
          borderRadius: "20px",
          background: isPublished ? "rgba(16,185,129,0.25)" : "rgba(234,179,8,0.25)",
          color:      isPublished ? "#6ee7b7"               : "#fde68a",
          letterSpacing: "0.03em",
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}>
          {isPublished ? "LIVE" : "DRAFT"}
        </span>
      </div>

      {/* Undo/Redo */}
      <button
        onClick={() => useEditorStore.temporal.getState().undo()}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        style={{ background: "rgba(255,255,255,0.1)", border: "none", color: canUndo ? "white" : "rgba(255,255,255,0.3)", padding: "5px 8px", borderRadius: "6px", cursor: canUndo ? "pointer" : "default", fontSize: "13px" }}
      >↩</button>
      <button
        onClick={() => useEditorStore.temporal.getState().redo()}
        disabled={!canRedo}
        title="Redo (Ctrl+Shift+Z)"
        style={{ background: "rgba(255,255,255,0.1)", border: "none", color: canRedo ? "white" : "rgba(255,255,255,0.3)", padding: "5px 8px", borderRadius: "6px", cursor: canRedo ? "pointer" : "default", fontSize: "13px" }}
      >↪</button>

      {/* Divider */}
      <div style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.15)" }} />

      {/* Device switcher */}
      {(["desktop", "tablet", "mobile"] as DeviceMode[]).map((d) => (
        <button
          key={d}
          onClick={() => setDevice(d)}
          title={BREAKPOINTS[d].label}
          style={{
            background: device === d ? "rgba(99,102,241,0.6)" : "rgba(255,255,255,0.1)",
            border: device === d ? "1px solid #818cf8" : "1px solid transparent",
            color: "white",
            padding: "5px 8px",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          {deviceIcons[d]}
        </button>
      ))}

      <div style={{ width: "1px", height: "24px", background: "rgba(255,255,255,0.15)" }} />

      {/* Save status indicator */}
      <span style={{ fontSize: "11px", color: statusColor, whiteSpace: "nowrap" }}>
        {statusLabel}
      </span>

      {/* Manual Save (Ctrl+S also works) */}
      {onSave && (
        <button
          onClick={onSave}
          disabled={!dirty || saveStatus === "saving"}
          title="Save (Ctrl+S)"
          style={{
            background: dirty && saveStatus !== "saving" ? "rgba(79,70,229,0.7)" : "rgba(255,255,255,0.08)",
            border: "1px solid rgba(99,102,241,0.4)",
            color: "white",
            padding: "5px 12px",
            borderRadius: "6px",
            cursor: dirty && saveStatus !== "saving" ? "pointer" : "default",
            fontSize: "12px",
            fontWeight: 600,
            opacity: dirty && saveStatus !== "saving" ? 1 : 0.4,
          }}
        >
          💾 Save
        </button>
      )}

      {/* Preview toggle */}
      <button
        onClick={() => setPreviewMode(!previewMode)}
        style={{
          background: previewMode ? "#4f46e5" : "rgba(255,255,255,0.1)",
          border: "none",
          color: "white",
          padding: "5px 12px",
          borderRadius: "6px",
          cursor: "pointer",
          fontSize: "12px",
          fontWeight: 600,
        }}
      >
        {previewMode ? "✕ Exit Preview" : "👁 Preview"}
      </button>

      {/* Unpublish / Set Draft */}
      {isPublished && onUnpublish && (
        <button
          onClick={onUnpublish}
          disabled={publishing}
          title="Unpublish and move page back to Draft"
          style={{
            background: "rgba(234,179,8,0.18)",
            border: "1px solid rgba(250,204,21,0.45)",
            color: "#fde68a",
            padding: "5px 12px",
            borderRadius: "6px",
            cursor: publishing ? "default" : "pointer",
            fontSize: "12px",
            fontWeight: 600,
            opacity: publishing ? 0.6 : 1,
            whiteSpace: "nowrap",
          }}
        >
          📝 Set Draft
        </button>
      )}

      {/* Publish */}
      {onPublish && (
        <button
          onClick={onPublish}
          disabled={publishing}
          title="Publish to live site"
          style={{
            background: publishing ? "#4b5563" : "#059669",
            border: "none",
            color: "white",
            padding: "5px 16px",
            borderRadius: "6px",
            cursor: publishing ? "default" : "pointer",
            fontSize: "12px",
            fontWeight: 700,
            opacity: publishing ? 0.7 : 1,
          }}
        >
          {publishing ? "Publishing…" : "⚡ Publish"}
        </button>
      )}
    </header>
  );
}
