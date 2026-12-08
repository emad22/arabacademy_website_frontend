"use client";

import React, { useMemo, useRef, useState } from "react";
import { useEditorStore } from "../store/editorStore";
import type { PageSeoData } from "../../api/client";
import { uploadMediaFile } from "../controls/ImagePickerControl";
import { analyzeSeo } from "../../../lib/seoScore";

const CSS_PLACEHOLDER = `@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}
.anim-fade-up {
  animation: fadeUp .8s ease both;
}`;

/** Classes and @keyframes declared in the page-level CSS (used for quick hints). */
function collectCssMeta(css: string): { classes: string[]; keyframes: string[] } {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const classes = new Set<string>();
  const keyframes = new Set<string>();
  for (const m of clean.matchAll(/@keyframes\s+([A-Za-z_][\w-]*)/g)) keyframes.add(m[1]);
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const selector = m[1].trim();
    if (!selector || selector.startsWith("@")) continue;
    for (const c of selector.matchAll(/\.([A-Za-z_][\w-]*)/g)) classes.add(c[1]);
  }
  return { classes: [...classes], keyframes: [...keyframes] };
}

const FONT_OPTIONS = [
  { label: "Default (System / Theme)", value: "" },
  { label: "Inter", value: "'Inter', sans-serif" },
  { label: "Cairo (Arabic + Latin)", value: "'Cairo', sans-serif" },
  { label: "Tajawal (Arabic)", value: "'Tajawal', sans-serif" },
  { label: "IBM Plex Sans Arabic", value: "'IBM Plex Sans Arabic', sans-serif" },
  { label: "Plus Jakarta Sans", value: "'Plus Jakarta Sans', sans-serif" },
];

interface PageSettingsPanelProps {
  pageTitle?: string;
  pageSlug?: string;
  initialSeo?: PageSeoData;
  onSaveSeo?: (seo: PageSeoData) => Promise<void>;
}

export function PageSettingsPanel({
  pageTitle = "Untitled Page",
  pageSlug = "",
  initialSeo,
  onSaveSeo,
}: PageSettingsPanelProps) {
  const settings = useEditorStore((s) => s.settings);
  const updateSettings = useEditorStore((s) => s.updateSettings);

  const [subTab, setSubTab] = useState<"design" | "seo">("design");
  const [seo, setSeo] = useState<PageSeoData>(() => ({
    seo_title: initialSeo?.seo_title || "",
    seo_description: initialSeo?.seo_description || "",
    seo_keywords: initialSeo?.seo_keywords || "",
    og_image: initialSeo?.og_image || "",
  }));
  const [savingSeo, setSavingSeo] = useState(false);
  const [seoStatus, setSeoStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [uploadingOg, setUploadingOg] = useState(false);
  const ogFileRef = useRef<HTMLInputElement>(null);

  const seoAnalysis = useMemo(
    () =>
      analyzeSeo({
        title: seo.seo_title || pageTitle,
        description: seo.seo_description,
        keywords: seo.seo_keywords,
        ogImage: seo.og_image,
      }),
    [seo, pageTitle]
  );

  const handleSaveSeo = async () => {
    if (!onSaveSeo) return;
    setSavingSeo(true);
    setSeoStatus(null);
    try {
      await onSaveSeo(seo);
      setSeoStatus({ type: "ok", text: "SEO saved ✓" });
      setTimeout(() => setSeoStatus(null), 2500);
    } catch {
      setSeoStatus({ type: "err", text: "Failed to save SEO" });
    } finally {
      setSavingSeo(false);
    }
  };

  const handleOgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOg(true);
    try {
      const url = await uploadMediaFile(file);
      if (url) setSeo((prev) => ({ ...prev, og_image: url }));
    } catch {
      setSeoStatus({ type: "err", text: "Image upload failed" });
    } finally {
      setUploadingOg(false);
      e.target.value = "";
    }
  };

  const customCss = settings?.customCss || "";
  const { classes, keyframes } = useMemo(() => collectCssMeta(customCss), [customCss]);
  const [copied, setCopied] = useState<string | null>(null);

  const copyClass = (name: string) => {
    navigator.clipboard?.writeText(name).then(() => {
      setCopied(name);
      setTimeout(() => setCopied((c) => (c === name ? null : c)), 1500);
    }).catch(() => {});
  };

  const scoreColor =
    seoAnalysis.grade === "excellent"
      ? "#059669"
      : seoAnalysis.grade === "good"
        ? "#d97706"
        : "#dc2626";

  return (
    <div style={{ padding: "12px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
      {/* Sub-tabs: Design & CSS | SEO */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", background: "#f1f5f9", padding: "3px", borderRadius: "8px" }}>
        <button
          type="button"
          onClick={() => setSubTab("design")}
          style={{
            padding: "6px 8px",
            fontSize: "11px",
            fontWeight: 700,
            borderRadius: "6px",
            border: "none",
            background: subTab === "design" ? "white" : "transparent",
            color: subTab === "design" ? "#4f46e5" : "#64748b",
            boxShadow: subTab === "design" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
            cursor: "pointer",
          }}
        >
          🎨 Design &amp; CSS
        </button>
        <button
          type="button"
          onClick={() => setSubTab("seo")}
          style={{
            padding: "6px 8px",
            fontSize: "11px",
            fontWeight: 700,
            borderRadius: "6px",
            border: "none",
            background: subTab === "seo" ? "white" : "transparent",
            color: subTab === "seo" ? "#4f46e5" : "#64748b",
            boxShadow: subTab === "seo" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
          }}
        >
          <span>🔍 SEO</span>
          <span style={{
            fontSize: "10px",
            fontWeight: 800,
            padding: "1px 5px",
            borderRadius: "999px",
            background: `${scoreColor}20`,
            color: scoreColor,
          }}>
            {seoAnalysis.score}%
          </span>
        </button>
      </div>

      {subTab === "seo" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Google SERP Preview */}
          <div style={{ padding: "10px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
            <div style={{ fontSize: "10px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
              Google Search Preview
            </div>
            <div style={{ fontSize: "11px", color: "#475569", marginBottom: "2px", wordBreak: "break-all" }}>
              arabacademy.com{pageSlug && pageSlug !== "home" ? `/${pageSlug}` : ""}
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "#1d4ed8", lineHeight: 1.3, marginBottom: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {seo.seo_title || pageTitle}
            </div>
            <div style={{ fontSize: "11px", color: "#475569", lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {seo.seo_description || "Add a meta description to improve your click-through rate on Google."}
            </div>
          </div>

          {/* Meta Title */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
              <span>Meta Title</span>
              <span style={{ color: seo.seo_title.length > 60 ? "#dc2626" : seo.seo_title.length >= 30 ? "#059669" : "#94a3b8" }}>
                {seo.seo_title.length}/60
              </span>
            </div>
            <input
              type="text"
              value={seo.seo_title}
              onChange={(e) => setSeo((p) => ({ ...p, seo_title: e.target.value }))}
              placeholder={pageTitle}
              style={{ width: "100%", padding: "7px 9px", fontSize: "12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "white" }}
            />
            <div style={{ height: "3px", background: "#e2e8f0", borderRadius: "999px", marginTop: "4px", overflow: "hidden" }}>
              <div style={{
                height: "100%",
                width: `${Math.min((seo.seo_title.length / 60) * 100, 100)}%`,
                background: seo.seo_title.length > 60 ? "#ef4444" : seo.seo_title.length >= 30 ? "#10b981" : "#f59e0b",
                transition: "width 0.2s",
              }} />
            </div>
          </div>

          {/* Meta Description */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
              <span>Meta Description</span>
              <span style={{ color: seo.seo_description.length > 160 ? "#dc2626" : seo.seo_description.length >= 110 ? "#059669" : "#94a3b8" }}>
                {seo.seo_description.length}/160
              </span>
            </div>
            <textarea
              rows={3}
              value={seo.seo_description}
              onChange={(e) => setSeo((p) => ({ ...p, seo_description: e.target.value }))}
              placeholder="Write a compelling summary (110–160 characters)..."
              style={{ width: "100%", padding: "7px 9px", fontSize: "12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "white", resize: "vertical" }}
            />
            <div style={{ height: "3px", background: "#e2e8f0", borderRadius: "999px", marginTop: "4px", overflow: "hidden" }}>
              <div style={{
                height: "100%",
                width: `${Math.min((seo.seo_description.length / 160) * 100, 100)}%`,
                background: seo.seo_description.length > 160 ? "#ef4444" : seo.seo_description.length >= 110 ? "#10b981" : "#f59e0b",
                transition: "width 0.2s",
              }} />
            </div>
          </div>

          {/* Meta Keywords */}
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
              Meta Keywords (comma-separated)
            </label>
            <input
              type="text"
              value={seo.seo_keywords}
              onChange={(e) => setSeo((p) => ({ ...p, seo_keywords: e.target.value }))}
              placeholder="learn arabic, arabic courses, cairo"
              style={{ width: "100%", padding: "7px 9px", fontSize: "12px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "white" }}
            />
          </div>

          {/* OG Image */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <label style={{ fontSize: "11px", fontWeight: 600, color: "#475569" }}>
                Social Share Image (OG)
              </label>
              <button
                type="button"
                onClick={() => ogFileRef.current?.click()}
                disabled={uploadingOg}
                style={{ fontSize: "10px", fontWeight: 600, color: "#4f46e5", background: "#eef2ff", border: "none", padding: "2px 8px", borderRadius: "4px", cursor: "pointer" }}
              >
                {uploadingOg ? "Uploading…" : "Upload"}
              </button>
              <input ref={ogFileRef} type="file" accept="image/*" onChange={handleOgUpload} style={{ display: "none" }} />
            </div>
            <input
              type="text"
              value={seo.og_image}
              onChange={(e) => setSeo((p) => ({ ...p, og_image: e.target.value }))}
              placeholder="https://... or /storage/..."
              style={{ width: "100%", padding: "7px 9px", fontSize: "11px", fontFamily: "monospace", borderRadius: "6px", border: "1px solid #cbd5e1", background: "white" }}
            />
            {seo.og_image && (
              <img
                src={seo.og_image}
                alt="OG preview"
                style={{ marginTop: "6px", width: "100%", height: "96px", objectFit: "cover", borderRadius: "6px", border: "1px solid #e2e8f0" }}
              />
            )}
          </div>

          {/* SEO Checklist */}
          <div style={{ padding: "8px 10px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "5px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", fontWeight: 700, color: "#334155" }}>
              <span>SEO Checklist</span>
              <span style={{ color: scoreColor }}>{seoAnalysis.score}/100</span>
            </div>
            {seoAnalysis.checks.map((c) => (
              <div key={c.key} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "10px", color: "#475569" }}>
                <span>{c.status === "pass" ? "✅" : c.status === "warn" ? "⚠️" : "❌"}</span>
                <span>{c.label}</span>
              </div>
            ))}
          </div>

          {/* Save SEO Button */}
          {onSaveSeo && (
            <button
              type="button"
              onClick={handleSaveSeo}
              disabled={savingSeo}
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: "12px",
                fontWeight: 700,
                color: "white",
                background: savingSeo ? "#94a3b8" : "#4f46e5",
                border: "none",
                borderRadius: "8px",
                cursor: savingSeo ? "default" : "pointer",
              }}
            >
              {savingSeo ? "Saving SEO…" : "💾 Save SEO Settings"}
            </button>
          )}
          {seoStatus && (
            <div style={{ fontSize: "11px", fontWeight: 600, textAlign: "center", color: seoStatus.type === "ok" ? "#059669" : "#dc2626" }}>
              {seoStatus.text}
            </div>
          )}
        </div>
      ) : (
        <>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
            Page Settings
          </div>

      {/* Direction */}
      <div>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
          Text Direction (RTL / LTR)
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
          {(["ltr", "rtl"] as const).map((dir) => (
            <button
              key={dir}
              onClick={() => updateSettings({ dir })}
              style={{
                padding: "7px",
                fontSize: "12px",
                fontWeight: 600,
                borderRadius: "6px",
                border: settings?.dir === dir ? "1px solid #6366f1" : "1px solid #cbd5e1",
                background: settings?.dir === dir ? "#eef2ff" : "white",
                color: settings?.dir === dir ? "#4338ca" : "#475569",
                cursor: "pointer",
                textTransform: "uppercase",
              }}
            >
              {dir === "ltr" ? "LTR (Left → Right)" : "RTL (Right → Left)"}
            </button>
          ))}
        </div>
      </div>

      {/* Language */}
      <div>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
          Page Language
        </label>
        <select
          value={settings?.lang || "en"}
          onChange={(e) => updateSettings({ lang: e.target.value })}
          style={{
            width: "100%",
            padding: "7px 8px",
            fontSize: "12px",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "white",
          }}
        >
          <option value="en">English (en)</option>
          <option value="ar">العربية (ar)</option>
        </select>
      </div>

      {/* Font Family */}
      <div>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "6px" }}>
          Page Font Family
        </label>
        <select
          value={settings?.fontFamily || ""}
          onChange={(e) => updateSettings({ fontFamily: e.target.value })}
          style={{
            width: "100%",
            padding: "7px 8px",
            fontSize: "12px",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "white",
          }}
        >
          {FONT_OPTIONS.map((opt) => (
            <option key={opt.label} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Animations & Custom CSS */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Animations &amp; Custom CSS
        </label>
        <span dir="rtl" style={{ fontSize: "10px", lineHeight: 1.5, color: "#94a3b8", display: "block", marginBottom: "6px" }}>
          ضع هنا كل الـ @keyframes وكلاسات الأنيميشن مرة واحدة — بتتطبق فورًا على الكانفس وعلى الصفحة المنشورة.
          بعد كده ضيف اسم الكلاس لأي عنصر من Advanced → Custom CSS Classes، أو استخدم Motion tab للأنيميشن الجاهزة.
        </span>
        <textarea
          value={customCss}
          onChange={(e) => updateSettings({ customCss: e.target.value })}
          placeholder={CSS_PLACEHOLDER}
          rows={14}
          spellCheck={false}
          style={{
            width: "100%",
            minHeight: "240px",
            padding: "8px",
            fontSize: "12px",
            fontFamily: "monospace",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
            resize: "vertical",
          }}
        />

        {classes.length > 0 && (
          <div style={{ marginTop: "10px" }}>
            <div style={{ fontSize: "10px", fontWeight: 600, color: "#64748b", marginBottom: "4px" }}>
              Classes detected (click to copy → Advanced → Custom CSS Classes)
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
              {classes.map((name) => (
                <button
                  key={name}
                  onClick={() => copyClass(name)}
                  title="Copy class name"
                  style={{
                    fontSize: "10px",
                    fontFamily: "monospace",
                    padding: "2px 8px",
                    borderRadius: "999px",
                    border: "1px solid #c7d2fe",
                    background: copied === name ? "#4f46e5" : "#eef2ff",
                    color: copied === name ? "white" : "#4338ca",
                    cursor: "pointer",
                  }}
                >
                  {copied === name ? "✓ copied" : `.${name}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {keyframes.length > 0 && (
          <div style={{ marginTop: "8px", fontSize: "10px", color: "#64748b" }}>
            Keyframes: {keyframes.map((k) => `@${k}`).join(", ")}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}
