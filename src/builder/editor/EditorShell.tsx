"use client";

import React, { useState } from "react";
import { useEditorStore } from "./store/editorStore";
import { useAutosave } from "./store/autosave";
import { useKeyboardShortcuts } from "./store/keyboard";
import { EditorCanvas } from "./canvas/EditorCanvas";
import { WidgetsPanel } from "./panels/WidgetsPanel";
import { LayersPanel } from "./panels/LayersPanel";
import { HistoryPanel } from "./panels/HistoryPanel";
import { PageSettingsPanel } from "./panels/PageSettingsPanel";
import { Topbar } from "./panels/Topbar";
import { InspectorShell } from "./panels/inspector/InspectorShell";
import type { PageDocument } from "../core/types";
import type { PageSeoData } from "../api/client";
import type { PanelView } from "./store/editorStore";
import "../registry/bootstrap";

interface EditorShellProps {
  initialDocument: PageDocument;
  pageId: number;
  pageTitle: string;
  pageSlug?: string;
  initialVersion: number;
  isPublished?: boolean;
  initialSeo?: PageSeoData;
  onSave: (doc: PageDocument, version: number, saveType?: "autosave" | "manual") => Promise<{ version: number } | { conflict: true; serverVersion: number; serverDoc?: PageDocument }>;
  onPublish: () => Promise<number | void>;
  onUnpublish?: () => Promise<void>;
  onSaveSeo?: (seo: PageSeoData) => Promise<void>;
  onBack: () => void;
}

export function EditorShell({
  initialDocument,
  pageId,
  pageTitle,
  pageSlug = "",
  initialVersion,
  isPublished = false,
  initialSeo,
  onSave,
  onPublish,
  onUnpublish,
  onSaveSeo,
  onBack,
}: EditorShellProps) {
  const loadDocument = useEditorStore((s) => s.loadDocument);
  const panel = useEditorStore((s) => s.panel);
  const setPanel = useEditorStore((s) => s.setPanel);
  const previewMode = useEditorStore((s) => s.previewMode);
  const [publishing, setPublishing] = useState(false);
  const [conflictVisible, setConflictVisible] = useState(false);
  const [liveIsPublished, setLiveIsPublished] = useState(isPublished);

  // Load document on first render
  React.useEffect(() => {
    loadDocument(initialDocument, pageId, initialVersion);
  }, [pageId]); // only on pageId change

  // Autosave — returns triggerManualSave for the Save button
  const { triggerManualSave } = useAutosave({
    onSave,
    onConflict: () => setConflictVisible(true),
  });

  // Keyboard shortcuts
  useKeyboardShortcuts();

  const handlePublish = async () => {
    setPublishing(true);
    try {
      if (useEditorStore.getState().dirty) {
        await triggerManualSave();
      }
      const newVersion = await onPublish();
      if (typeof newVersion === "number") {
        useEditorStore.getState().markSaved(newVersion);
      }
      setLiveIsPublished(true);
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!onUnpublish) return;
    setPublishing(true);
    try {
      await onUnpublish();
      setLiveIsPublished(false);
    } finally {
      setPublishing(false);
    }
  };

  const PANEL_TABS: { key: PanelView; label: string }[] = [
    { key: "widgets", label: "Widgets" },
    { key: "layers", label: "Layers" },
    { key: "history", label: "History" },
    { key: "settings", label: "Settings" },
  ];

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      zIndex: 99999,
      display: "flex",
      flexDirection: "column",
      height: "100vh",
      width: "100vw",
      overflow: "hidden",
      background: "#f8fafc",
    }}>
      {/* Topbar */}
      <Topbar
        pageTitle={pageTitle}
        isPublished={liveIsPublished}
        onSave={triggerManualSave}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        onBack={onBack}
        publishing={publishing}
      />

      {/* Conflict dialog */}
      {conflictVisible && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 999,
        }}>
          <div style={{
            background: "white",
            borderRadius: "12px",
            padding: "32px",
            maxWidth: "400px",
            width: "90%",
            boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
          }}>
            <h3 style={{ marginTop: 0, color: "#b91c1c" }}>⚠ Save Conflict</h3>
            <p style={{ fontSize: "14px", color: "#374151" }}>
              Someone else (or another browser tab) saved this page while you were editing.
              Your local changes may conflict with the server version.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                onClick={() => setConflictVisible(false)}
                style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", background: "white" }}
              >
                Keep editing
              </button>
              <button
                onClick={() => { setConflictVisible(false); window.location.reload(); }}
                style={{ padding: "8px 16px", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: 600 }}
              >
                Reload from server
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Editor body */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Left Dock */}
        {!previewMode && (
          <aside style={{
            width: "280px",
            background: "#f8fafc",
            borderRight: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
          }}>
            {/* Panel tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", background: "white" }}>
              {PANEL_TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setPanel(tab.key)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    background: panel === tab.key ? "#f5f3ff" : "transparent",
                    border: "none",
                    borderBottom: panel === tab.key ? "2px solid #6366f1" : "2px solid transparent",
                    color: panel === tab.key ? "#4f46e5" : "#64748b",
                    fontWeight: panel === tab.key ? 700 : 500,
                    fontSize: "12px",
                    cursor: "pointer",
                    transition: "all 150ms ease",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Panel content */}
            <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              {panel === "widgets" && <WidgetsPanel />}
              {panel === "layers" && <LayersPanel />}
              {panel === "history" && <HistoryPanel />}
              {panel === "settings" && (
              <PageSettingsPanel
                pageTitle={pageTitle}
                pageSlug={pageSlug}
                initialSeo={initialSeo}
                onSaveSeo={onSaveSeo}
              />
            )}
            </div>
          </aside>
        )}

        {/* Canvas */}
        <EditorCanvas />

        {/* Right Inspector */}
        {!previewMode && (
          <aside style={{
            width: "380px",
            minWidth: "320px",
            background: "white",
            borderLeft: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            overflow: "hidden",
          }}>
            <InspectorShell />
          </aside>
        )}
      </div>
    </div>
  );
}
