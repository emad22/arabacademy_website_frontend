"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorShell } from "./EditorShell";
import { loadBuilderData, saveDraft, publishPage, unpublishPage, savePageSeo } from "../api/client";
import type { PageSeoData } from "../api/client";
import type { PageDocument } from "../core/types";

interface BuilderPageClientProps {
  pageId: number;
}

export function BuilderPageClient({ pageId }: BuilderPageClientProps) {
  const router = useRouter();
  const [loading, setLoading]     = useState(true);
  const [error,   setError]       = useState<string | null>(null);
  const [data, setData] = useState<{
    document:    PageDocument;
    version:     number;
    pageTitle:   string;
    pageSlug:    string;
    isPublished: boolean;
    seo:         PageSeoData;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const result = await loadBuilderData(pageId);
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load builder");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [pageId]);

  if (loading) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center", background: "#f8fafc" }}>
        <div style={{ textAlign: "center", color: "#64748b" }}>
          <div style={{ fontSize: "24px", marginBottom: "8px" }}>⏳</div>
          <p style={{ fontSize: "14px", fontWeight: 500 }}>Loading Builder V4…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center", background: "#f8fafc" }}>
        <div style={{ background: "white", padding: "24px", borderRadius: "12px", border: "1px solid #fee2e2", textAlign: "center", maxWidth: "400px" }}>
          <p style={{ color: "#ef4444", fontWeight: 600, marginBottom: "8px" }}>Failed to load page</p>
          <p style={{ color: "#64748b", fontSize: "13px", marginBottom: "16px" }}>{error}</p>
          <button
            onClick={() => router.push("/admin/pages")}
            style={{ padding: "8px 16px", background: "#4f46e5", color: "white", borderRadius: "8px", border: "none", cursor: "pointer", fontSize: "13px" }}
          >
            Back to Pages
          </button>
        </div>
      </div>
    );
  }

  return (
    <EditorShell
      pageId={pageId}
      pageTitle={data.pageTitle}
      pageSlug={data.pageSlug}
      initialDocument={data.document}
      initialVersion={data.version}
      isPublished={data.isPublished}
      initialSeo={data.seo}
      onSave={async (doc: PageDocument, version: number, saveType?: "autosave" | "manual") => {
        return await saveDraft(pageId, doc, version, saveType ?? "autosave");
      }}
      onPublish={async () => {
        return await publishPage(pageId);
      }}
      onUnpublish={async () => {
        await unpublishPage(pageId);
      }}
      onSaveSeo={async (seo: PageSeoData) => {
        await savePageSeo(pageId, seo);
      }}
      onBack={() => {
        router.push("/admin/pages");
      }}
    />
  );
}
