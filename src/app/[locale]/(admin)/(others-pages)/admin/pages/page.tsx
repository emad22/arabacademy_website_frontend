"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/apiFetch";
import { analyzeSeo } from "@/lib/seoScore";

// Dynamic import for Summernote Rich Text Editor
const SummernoteEditor = dynamic(
  () => import("@/components/form/SummernoteEditor"),
  {
    ssr: false,
    loading: () => (
      <div className="h-96 w-full border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800/50 flex items-center justify-center text-gray-400">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs">Loading Editor…</p>
        </div>
      </div>
    ),
  }
);

interface CmsPage {
  id: number;
  title: string;
  slug: string;
  status: string;
  template: string;
  builder_html?: string | null;
  builder_css?: string | null;
  seo_title?: string;
  seo_description?: string;
  seo_keywords?: string;
  og_image?: string;
  canonical_url?: string;
  published_at?: string | null;
  updated_at?: string;
}

interface PageMeta {
  current_page: number;
  last_page: number;
  total: number;
}

const PER_PAGE = 10;

// Builder V4 is the single page editor when enabled.
const IS_V4 = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  draft: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  archived: "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300",
};

// ─── Create New Page Modal ──────────────────────────────────────────────────
function CreatePageModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (page: CmsPage) => void;
}) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [template, setTemplate] = useState("default");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManual) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  };

  const handleCreate = async () => {
    const finalTitle = title.trim();
    if (!finalTitle) {
      setError("Please enter a page title.");
      return;
    }
    const finalSlug = slug.trim() || `page-${Date.now().toString(36)}`;

    setCreating(true);
    setError(null);
    try {
      const json = await apiPost("/api/v1/cms/pages", {
        title: finalTitle,
        slug: finalSlug,
        template,
        status: "draft",
      });

      if (!json.success || !json.data) {
        throw new Error(json.message || "Failed to create page.");
      }

      onCreated(json.data);
    } catch (e: any) {
      setError(e.message || "Failed to create page.");
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create New Page</h2>
            <p className="text-xs text-gray-500">Add a new standard website page to your CMS</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg">
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-xl">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Page Title *
            </label>
            <input
              type="text"
              placeholder="e.g. About Our Academy, Placement Test, Summer Camp"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              URL Address *
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono text-gray-400">/</span>
              <input
                type="text"
                placeholder="about-us"
                value={slug}
                onChange={(e) => {
                  setSlugManual(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                }}
                className="flex-1 px-3.5 py-2 text-sm font-mono border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
              />
            </div>
            <p className="text-[11px] text-gray-400 mt-1 font-mono">
              Live URL: arabacademy.com/{slug || "new-page"}
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Page Layout Template
            </label>
            <select
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="default">Default Page Template</option>
              <option value="landing">Full Width / Landing</option>
              <option value="blog">Blog / Article Layout</option>
              <option value="contact">Contact Layout</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-xs font-bold text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="flex-1 px-5 py-2.5 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-1.5"
          >
            <span>{creating ? "Creating…" : IS_V4 ? "Create & Open Builder" : "Create & Edit Content"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── SEO / Settings Modal ──────────────────────────────────────────────────
function SeoModal({
  page,
  onClose,
  onSaved,
}: {
  page: CmsPage;
  onClose: () => void;
  onSaved: (updated: CmsPage) => void;
}) {
  const [seoTitle, setSeoTitle] = useState(page.seo_title || "");
  const [seoDesc, setSeoDesc] = useState(page.seo_description || "");
  const [seoKeywords, setSeoKeywords] = useState(page.seo_keywords || "");
  const [ogImage, setOgImage] = useState(page.og_image || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const json = await apiPut(`/api/v1/cms/pages/${page.id}`, {
        seo_title: seoTitle,
        seo_description: seoDesc,
        seo_keywords: seoKeywords,
        og_image: ogImage,
      });
      if (json.success) {
        onSaved({
          ...page,
          seo_title: seoTitle,
          seo_description: seoDesc,
          seo_keywords: seoKeywords,
          og_image: ogImage,
        });
      }
    } catch {
      alert("Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  const analysis = analyzeSeo({
    title: seoTitle || page.title,
    description: seoDesc,
    keywords: seoKeywords,
    ogImage,
  });

  const scoreBadgeClass =
    analysis.grade === "excellent"
      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
      : analysis.grade === "good"
        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
        : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">SEO & Social Meta</h2>
              <p className="text-xs text-gray-500">Configure search engine tags for &quot;{page.title}&quot;</p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${scoreBadgeClass}`}>
              Score: {analysis.score}%
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg">
            ✕
          </button>
        </div>

        {/* Google SERP Preview */}
        <div className="p-3.5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
            🔍 Google Search Preview
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
            arabacademy.com{page.slug && page.slug !== "home" ? `/${page.slug}` : ""}
          </p>
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-400 truncate">
            {seoTitle || page.title}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-2">
            {seoDesc || "Add a meta description to improve your click-through rate on Google."}
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-gray-600 dark:text-gray-400">Meta Title</label>
              <span className={`font-semibold ${seoTitle.length > 60 ? "text-red-500" : seoTitle.length >= 30 ? "text-emerald-600" : "text-gray-400"}`}>
                {seoTitle.length}/60 chars
              </span>
            </div>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder={page.title}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
            <div className="mt-1 h-1 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${seoTitle.length > 60 ? "bg-red-500" : seoTitle.length >= 30 ? "bg-emerald-500" : "bg-amber-400"}`}
                style={{ width: `${Math.min((seoTitle.length / 60) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-gray-600 dark:text-gray-400">Meta Description</label>
              <span className={`font-semibold ${seoDesc.length > 160 ? "text-red-500" : seoDesc.length >= 110 ? "text-emerald-600" : "text-gray-400"}`}>
                {seoDesc.length}/160 chars
              </span>
            </div>
            <textarea
              rows={3}
              value={seoDesc}
              onChange={(e) => setSeoDesc(e.target.value)}
              placeholder="Brief summary of the page for Google search results (110–160 chars)..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
            <div className="mt-1 h-1 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${seoDesc.length > 160 ? "bg-red-500" : seoDesc.length >= 110 ? "bg-emerald-500" : "bg-amber-400"}`}
                style={{ width: `${Math.min((seoDesc.length / 160) * 100, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-600 dark:text-gray-400 mb-1">Meta Keywords</label>
            <input
              type="text"
              value={seoKeywords}
              onChange={(e) => setSeoKeywords(e.target.value)}
              placeholder="arabic, courses, lessons, cairo"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-600 dark:text-gray-400 mb-1">Social Share Image (OG Image URL)</label>
            <input
              type="text"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              placeholder="https://... or /images/og-image.jpg"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white font-mono text-[11px]"
            />
            {ogImage && (
              <img
                src={ogImage}
                alt="OG Preview"
                className="mt-2 w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
              />
            )}
          </div>

          {/* SEO Checklist */}
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 space-y-1.5">
            {analysis.checks.map((c) => (
              <div key={c.key} className="flex items-center gap-2 text-[11px] text-gray-600 dark:text-gray-300">
                <span>{c.status === "pass" ? "✅" : c.status === "warn" ? "⚠️" : "❌"}</span>
                <span>{c.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-xs font-medium text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving..." : "Save SEO"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Standard Clean CMS Page Editor ─────────────────────────────────────────
function StandardPageEditor({
  page,
  onClose,
  onSaved,
}: {
  page: CmsPage;
  onClose: () => void;
  onSaved: (updated: CmsPage) => void;
}) {
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [status, setStatus] = useState(page.status);
  const [template, setTemplate] = useState(page.template || "default");
  const [contentHtml, setContentHtml] = useState(page.builder_html || "");
  const [ogImage, setOgImage] = useState(page.og_image || "");
  const [seoTitle, setSeoTitle] = useState(page.seo_title || "");
  const [seoDesc, setSeoDesc] = useState(page.seo_description || "");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSave = async (overrideStatus?: string) => {
    const finalStatus = overrideStatus || status;
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload = {
        title,
        slug,
        status: finalStatus,
        template,
        builder_html: contentHtml,
        og_image: ogImage,
        seo_title: seoTitle,
        seo_description: seoDesc,
      };

      const res = await apiPut(`/api/v1/cms/pages/${page.id}`, payload);
      if (res.success) {
        setStatusMsg("Page saved successfully!");
        onSaved({ ...page, ...payload });
        setTimeout(() => setStatusMsg(null), 3000);
      } else {
        alert(res.message || "Save failed.");
      }
    } catch (e: any) {
      alert(e.message || "Error saving page.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 overflow-hidden">
      {/* ── Editor Topbar ─────────────────────────────────────────────── */}
      <header className="h-16 px-6 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center gap-1.5"
          >
            ← Back to Pages
          </button>
          <div className="h-5 w-px bg-gray-200 dark:bg-gray-800" />
          <div>
            <h1 className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-sm">
              {title || "Untitled Page"}
            </h1>
            <span className="text-[11px] text-gray-400 font-mono">
              /{slug === "home" ? "" : slug}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {statusMsg && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
              ✓ {statusMsg}
            </span>
          )}

          <a
            href={slug === "home" ? "/" : `/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            ↗ Preview Page
          </a>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-5 py-2 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>💾</span>
            <span>{saving ? "Saving…" : "Save Changes"}</span>
          </button>
        </div>
      </header>

      {/* ── Editor Main Body (Two Columns) ────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Column (Title, Slug, Rich Text Content) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Page Title & Slug Card */}
            <div className="p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  Page Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. About Arab Academy"
                  className="w-full px-4 py-2.5 text-base font-semibold border border-gray-200 dark:border-gray-700 rounded-xl dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                  URL Address Slug
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono text-gray-400">arabacademy.com/</span>
                  <input
                    type="text"
                    value={slug}
                    disabled={slug === "home"}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    placeholder="page-slug"
                    className="flex-1 px-3 py-1.5 text-sm font-mono border border-gray-200 dark:border-gray-700 rounded-lg dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            {/* Rich Text Editor Card */}
            <div className="p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                    Page Content (Rich Text & Media)
                  </h3>
                  <p className="text-xs text-gray-400">
                    Format text, add headings, bullet lists, images, tables, links, or embed videos.
                  </p>
                </div>
              </div>

              <div className="min-h-[440px]">
                <SummernoteEditor
                  value={contentHtml}
                  onChange={(html) => setContentHtml(html)}
                  placeholder="Write or paste your page content here..."
                  height={440}
                />
              </div>
            </div>
          </div>

          {/* Sidebar Column (Publishing Status, Template, SEO) */}
          <div className="lg:col-span-4 space-y-5">
            {/* Publish Settings Card */}
            <div className="p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Publishing Details
              </h3>

              <div>
                <label className="block text-xs text-gray-500 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-xl dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 capitalize"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">Layout Template</label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-xl dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="default">Default Page Layout</option>
                  <option value="landing">Full Width / Landing</option>
                  <option value="blog">Article / Blog Layout</option>
                  <option value="contact">Contact Layout</option>
                </select>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSave("published")}
                  disabled={saving}
                  className="flex-1 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-sm disabled:opacity-50"
                >
                  Publish Now
                </button>
                <button
                  type="button"
                  onClick={() => handleSave("draft")}
                  disabled={saving}
                  className="px-3 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  Save as Draft
                </button>
              </div>
            </div>

            {/* Featured Image Card */}
            <div className="p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Featured / Share Image
              </h3>
              <input
                type="text"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                placeholder="https://... image URL"
                className="w-full px-3 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-xl dark:bg-gray-800 dark:text-white font-mono text-[11px]"
              />
              {ogImage && (
                <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 h-36 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ogImage} alt="Featured" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* SEO Settings Card */}
            <div className="p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 text-xs">
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Search Engine Optimization (SEO)
              </h3>

              <div>
                <label className="block text-gray-500 mb-1">Meta Title</label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder={title}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg dark:bg-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1">Meta Description</label>
                <textarea
                  rows={3}
                  value={seoDesc}
                  onChange={(e) => setSeoDesc(e.target.value)}
                  placeholder="Summary for search engines..."
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Pages Dashboard ───────────────────────────────────────────────────
function PagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [pages, setPages] = useState<CmsPage[]>([]);
  const [meta, setMeta] = useState<PageMeta>({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [seoPage, setSeoPage] = useState<CmsPage | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const flash = (type: "success" | "error", text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const fetchPages = useCallback(async (page = 1, searchVal = search, statusVal = filterStatus) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ per_page: String(PER_PAGE), page: String(page) });
      if (searchVal) params.set("search", searchVal);
      if (statusVal !== "all") params.set("status", statusVal);
      const json = await apiGet<{ success: boolean; data?: CmsPage[]; meta?: PageMeta }>(`/api/v1/cms/pages?${params.toString()}`);
      if (json.success && json.data) {
        setPages(json.data);
        setMeta(json.meta ?? { current_page: page, last_page: 1, total: json.data.length });
        return json.data;
      }
    } catch {
      setPages([]);
      setMeta({ current_page: 1, last_page: 1, total: 0 });
    } finally {
      setLoading(false);
    }
    return [];
  }, [search, filterStatus]);

  // Initial load
  useEffect(() => {
    fetchPages(1).then((loadedPages) => {
      const editParam = searchParams.get("edit");
      if (editParam) {
        const idNum = Number(editParam);
        const match = loadedPages?.find((p: CmsPage) => p.id === idNum);
        if (match) {
          openEditor(match, false);
        } else if (idNum) {
          apiGet<{ success: boolean; data?: CmsPage }>(`/api/v1/cms/pages/${idNum}`).then((res) => {
            if (res.success && res.data) {
              setEditingPage(res.data);
            }
          });
        }
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setCurrentPage(1);
      fetchPages(1, search, filterStatus);
    }, 350);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFilterChange = (val: string) => {
    setFilterStatus(val);
    setCurrentPage(1);
    fetchPages(1, search, val);
  };

  const goToPage = (p: number) => {
    if (p < 1 || p > meta.last_page) return;
    setCurrentPage(p);
    fetchPages(p);
  };

  const openEditor = async (page: CmsPage, updateUrl = true) => {
    if (IS_V4) {
      router.push(`/admin/pages/${page.id}/builder`);
      return;
    }
    if (updateUrl && typeof window !== "undefined") {
      const newUrl = `${pathname}?edit=${page.id}`;
      window.history.pushState(null, "", newUrl);
    }
    try {
      const json = await apiGet<{ success: boolean; data?: CmsPage }>(`/api/v1/cms/pages/${page.id}`);
      if (json.success && json.data) {
        setEditingPage(json.data);
        return;
      }
    } catch {}
    setEditingPage(page);
  };

  const closeEditor = () => {
    setEditingPage(null);
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", pathname);
    }
    fetchPages(meta.current_page);
  };

  const handleStatusChange = async (page: CmsPage, newStatus: string) => {
    if (newStatus === page.status) return;
    setBusyId(page.id);
    try {
      const json = await apiPut(`/api/v1/cms/pages/${page.id}`, { status: newStatus });
      if (json.success) {
        setPages((prev) => prev.map((p) => (p.id === page.id ? { ...p, status: newStatus } : p)));
        flash("success", `"${page.title}" → ${newStatus}.`);
      } else throw new Error(json.message);
    } catch (e: any) {
      flash("error", e.message || "Status update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (page: CmsPage) => {
    setBusyId(page.id);
    try {
      const json = await apiPost(`/api/v1/cms/pages/${page.id}/duplicate`, {});
      if (json.success) {
        flash("success", `Duplicated "${page.title}".`);
        fetchPages(meta.current_page);
      } else throw new Error(json.message);
    } catch (e: any) {
      flash("error", e.message || "Duplicate failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (page: CmsPage) => {
    if (page.slug === "home") {
      alert("The home page is core to the site and cannot be deleted.");
      return;
    }
    if (!confirm(`Delete page "${page.title}"? This cannot be undone.`)) return;
    setBusyId(page.id);
    try {
      const json = await apiDelete(`/api/v1/cms/pages/${page.id}`);
      if (json.success) {
        flash("success", `Page "${page.title}" deleted.`);
        const nextPage = pages.length === 1 && meta.current_page > 1 ? meta.current_page - 1 : meta.current_page;
        fetchPages(nextPage);
      } else throw new Error(json.message);
    } catch (e: any) {
      flash("error", e.message || "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreatedPage = (newPage: CmsPage) => {
    setCreateModalOpen(false);
    flash("success", `Page "${newPage.title}" created successfully!`);
    if (IS_V4) {
      router.push(`/admin/pages/${newPage.id}/builder`);
      return;
    }
    openEditor(newPage, true);
  };

  const handleSeoSaved = (updated: CmsPage) => {
    setPages((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
    setSeoPage(null);
    flash("success", `SEO saved for "${updated.title}".`);
  };

  // If in Edit Mode, render standard CMS editor
  if (editingPage) {
    return (
      <StandardPageEditor
        page={editingPage}
        onClose={closeEditor}
        onSaved={(updated) => {
          setEditingPage(updated);
          setPages((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
        }}
      />
    );
  }

  const rangeStart = meta.total === 0 ? 0 : (meta.current_page - 1) * PER_PAGE + 1;
  const rangeEnd = Math.min(meta.current_page * PER_PAGE, meta.total);

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
            Content Management
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Website Pages</h1>
          <p className="text-sm text-gray-500">
            Create, manage, and edit your website pages with standard rich-text content.
          </p>
        </div>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Page
        </button>
      </div>

      {/* ── Status Message ─────────────────────────────────────────────── */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-sm border flex items-center justify-between ${
            statusMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-xs opacity-50 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* ── Filters ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg
            className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search pages by title or URL..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full ps-9 pe-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => onFilterChange(e.target.value)}
          className="px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* ── Pages Table ─────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
            All Website Pages
          </h2>
          <span className="text-xs text-gray-500 font-medium">{meta.total} total</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm">Loading pages...</p>
            </div>
          </div>
        ) : pages.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-4xl mb-3">
              {meta.total === 0 && !search && filterStatus === "all" ? "📄" : "🔍"}
            </p>
            <p className="text-base font-medium text-gray-500">
              {meta.total === 0 && !search && filterStatus === "all"
                ? "No pages yet"
                : "No pages match your search"}
            </p>
            {meta.total === 0 && !search && filterStatus === "all" && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="mt-4 px-5 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition-colors"
              >
                Create Your First Page
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm text-gray-600 dark:text-gray-300">
                <thead className="bg-gray-50/75 dark:bg-gray-800 text-xs text-gray-500 uppercase border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-3.5 font-bold text-start">Page Title</th>
                    <th className="px-6 py-3.5 font-bold text-start">Status</th>
                    <th className="px-6 py-3.5 font-bold text-start">Template</th>
                    <th className="px-6 py-3.5 font-bold text-start">Updated</th>
                    <th className="px-6 py-3.5 font-bold text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {pages.map((p) => {
                    const busy = busyId === p.id;
                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors ${
                          busy ? "opacity-50" : ""
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 dark:text-white truncate">
                              {p.title}
                            </div>
                            <div className="text-xs font-mono text-brand-600 dark:text-brand-400 truncate">
                              /{p.slug === "home" ? "" : p.slug}
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="relative inline-flex items-center">
                            <span
                              className={`pointer-events-none inline-block px-2.5 py-0.5 text-xs font-bold rounded-full appearance-none ${
                                STATUS_STYLES[p.status] || STATUS_STYLES.archived
                              }`}
                            >
                              {p.status}
                            </span>
                            <select
                              value={p.status}
                              disabled={busy}
                              onChange={(e) => handleStatusChange(p, e.target.value)}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                              title="Change status"
                            >
                              <option value="published">Published</option>
                              <option value="draft">Draft</option>
                              <option value="archived">Archived</option>
                            </select>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-xs text-gray-500 capitalize">
                          {p.template || "default"}
                        </td>

                        <td className="px-6 py-4 text-xs text-gray-400 whitespace-nowrap">
                          {p.updated_at
                            ? new Date(p.updated_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "—"}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {IS_V4 ? (
                              <a
                                href={`/admin/pages/${p.id}/builder`}
                                className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
                                title="Edit page in Builder V4"
                              >
                                ✏️ Edit Page
                              </a>
                            ) : (
                              <button
                                onClick={() => openEditor(p, true)}
                                disabled={busy}
                                className="px-3 py-1.5 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-lg transition-colors shadow-sm disabled:opacity-40 flex items-center gap-1.5"
                                title="Edit Content"
                              >
                                ✏️ Edit Content
                              </button>
                            )}
                            <button
                              onClick={() => setSeoPage(p)}
                              disabled={busy}
                              className="px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-200 dark:border-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-40"
                              title="SEO & Meta"
                            >
                              🔍 SEO
                            </button>
                            <button
                              onClick={() => handleDuplicate(p)}
                              disabled={busy}
                              className="px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-200 dark:border-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-40"
                              title="Duplicate page"
                            >
                              ⧉
                            </button>
                            <a
                              href={p.slug === "home" ? "/" : `/${p.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border border-gray-200 dark:border-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
                              title="View live page"
                            >
                              ↗
                            </a>
                            <button
                              onClick={() => handleDelete(p)}
                              disabled={busy || p.slug === "home"}
                              className="px-2.5 py-1.5 text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 border border-gray-200 dark:border-gray-600 rounded-lg transition-colors disabled:opacity-40"
                              title="Delete page"
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {meta.last_page > 1 && (
              <div className="px-6 py-3.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">
                  Showing{" "}
                  <strong className="text-gray-700 dark:text-gray-300">
                    {rangeStart}–{rangeEnd}
                  </strong>{" "}
                  of <strong className="text-gray-700 dark:text-gray-300">{meta.total}</strong>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => goToPage(meta.current_page - 1)}
                    disabled={meta.current_page <= 1 || loading}
                    className="px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    ← Prev
                  </button>
                  {Array.from({ length: meta.last_page }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      disabled={loading}
                      className={`w-8 h-8 text-xs font-bold rounded-lg transition-colors ${
                        p === meta.current_page
                          ? "bg-brand-500 text-white"
                          : "text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => goToPage(meta.current_page + 1)}
                    disabled={meta.current_page >= meta.last_page || loading}
                    className="px-2.5 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {createModalOpen && (
        <CreatePageModal
          onClose={() => setCreateModalOpen(false)}
          onCreated={handleCreatedPage}
        />
      )}

      {seoPage && (
        <SeoModal page={seoPage} onClose={() => setSeoPage(null)} onSaved={handleSeoSaved} />
      )}
    </div>
  );
}

export default function AdminPagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-gray-400">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PagesContent />
    </Suspense>
  );
}
