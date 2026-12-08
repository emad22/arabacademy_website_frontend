"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useEditorStore } from "../store/editorStore";
import {
  listRevisions,
  restoreRevision,
  loadBuilderData,
  type RevisionSummary,
} from "../../api/client";

export function HistoryPanel() {
  const pageId = useEditorStore((s) => s.pageId);
  const loadDocument = useEditorStore((s) => s.loadDocument);

  const [revisions, setRevisions] = useState<RevisionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchRevisions = useCallback(async () => {
    if (!pageId) return;
    setLoading(true);
    setError(null);
    try {
      const items = await listRevisions(pageId);
      setRevisions(items);
    } catch {
      setError("Failed to load revision history.");
    } finally {
      setLoading(false);
    }
  }, [pageId]);

  useEffect(() => {
    fetchRevisions();
  }, [fetchRevisions]);

  const handleRestore = async (rev: RevisionSummary) => {
    if (!pageId) return;
    if (!window.confirm(`Restore version v${rev.version}? Unsaved changes will be replaced.`)) {
      return;
    }
    setRestoringId(rev.id);
    setError(null);
    try {
      await restoreRevision(pageId, rev.id);
      const fresh = await loadBuilderData(pageId);
      loadDocument(fresh.document, pageId, fresh.version);
      await fetchRevisions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore revision.");
    } finally {
      setRestoringId(null);
    }
  };

  const badgeStyle = (kind: RevisionSummary["kind"]): React.CSSProperties => {
    if (kind === "publish") {
      return { background: "#dcfce7", color: "#166534" };
    }
    if (kind === "manual") {
      return { background: "#e0e7ff", color: "#3730a3" };
    }
    return { background: "#f1f5f9", color: "#475569" };
  };

  return (
    <div style={{ padding: "12px", overflowY: "auto", flex: 1 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Revision History</span>
        <button
          onClick={fetchRevisions}
          disabled={loading}
          style={{
            fontSize: "11px",
            padding: "4px 8px",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "white",
            color: "#475569",
            cursor: loading ? "default" : "pointer",
          }}
        >
          {loading ? "Loading…" : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div style={{ fontSize: "12px", color: "#b91c1c", background: "#fef2f2", padding: "8px", borderRadius: "6px", marginBottom: "10px" }}>
          {error}
        </div>
      )}

      {!loading && revisions.length === 0 ? (
        <p style={{ fontSize: "12px", color: "#94a3b8", textAlign: "center", marginTop: "24px" }}>
          No saved revisions yet. Press Save (Ctrl+S) or Publish to create a snapshot.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {revisions.map((rev) => (
            <div
              key={rev.id}
              style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#1e293b" }}>
                  v{rev.version}
                </span>
                <span
                  style={{
                    ...badgeStyle(rev.kind),
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: "999px",
                    textTransform: "uppercase",
                  }}
                >
                  {rev.kind}
                </span>
              </div>
              {rev.note && (
                <div style={{ fontSize: "11px", color: "#475569", marginBottom: "4px" }}>
                  {rev.note}
                </div>
              )}
              <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "8px" }}>
                {rev.created_at ? new Date(rev.created_at).toLocaleString() : ""}
                {rev.created_by ? ` • ${rev.created_by}` : ""}
              </div>
              <button
                onClick={() => handleRestore(rev)}
                disabled={restoringId === rev.id}
                style={{
                  width: "100%",
                  padding: "5px 8px",
                  fontSize: "11px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "1px solid #c7d2fe",
                  background: "#eef2ff",
                  color: "#4338ca",
                  cursor: restoringId === rev.id ? "default" : "pointer",
                }}
              >
                {restoringId === rev.id ? "Restoring…" : "Restore this version"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
