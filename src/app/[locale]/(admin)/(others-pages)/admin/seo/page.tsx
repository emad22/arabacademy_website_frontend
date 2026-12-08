"use client";

import { useEffect, useState, useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface SeoSettings {
  // Global SEO
  seo_site_title: string;
  seo_title_separator: string;
  seo_meta_description: string;
  seo_meta_keywords: string;
  seo_og_image: string;
  seo_twitter_handle: string;
  // Analytics & Verification
  seo_google_analytics_id: string;
  seo_google_tag_manager: string;
  seo_google_search_console: string;
  seo_facebook_pixel: string;
  // Robots & Indexing
  seo_robots_txt: string;
  seo_noindex_archive: string;
  seo_canonical_base_url: string;
  // Schema / Structured Data
  seo_schema_organization: string;
  seo_schema_type: string;
  // Redirects
  seo_redirects: string;
}

const defaults: SeoSettings = {
  seo_site_title: "Arab Academy",
  seo_title_separator: " | ",
  seo_meta_description: "Learn Arabic online with native certified teachers at Arab Academy.",
  seo_meta_keywords: "learn arabic, arabic courses, arabic teachers, arab academy",
  seo_og_image: "",
  seo_twitter_handle: "@arabacademy",
  seo_google_analytics_id: "",
  seo_google_tag_manager: "",
  seo_google_search_console: "",
  seo_facebook_pixel: "",
  seo_robots_txt: "User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: https://arabacademy.com/sitemap.xml",
  seo_noindex_archive: "0",
  seo_canonical_base_url: "https://arabacademy.com",
  seo_schema_organization: "",
  seo_schema_type: "EducationalOrganization",
  seo_redirects: "[]",
};

const tabs = [
  { key: "general", label: "General SEO", icon: "🔍" },
  { key: "social", label: "Social & OG", icon: "📣" },
  { key: "analytics", label: "Analytics", icon: "📊" },
  { key: "advanced", label: "Advanced", icon: "⚙️" },
];

export default function SeoAdminPage() {
  const [settings, setSettings] = useState<SeoSettings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/settings`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success && json.data) {
        const data = json.data;
        setSettings((prev) => {
          const merged = { ...prev };
          Object.keys(prev).forEach((key) => {
            if (data[key] !== undefined && data[key] !== null) {
              (merged as Record<string, string>)[key] = String(data[key]);
            }
          });
          return merged;
        });
      }
    } catch {
      /* network error */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const set = (key: keyof SeoSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/settings`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (json.success) {
        showToast("SEO settings saved successfully!");
      } else {
        showToast(json.message || "Failed to save.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewTitle = `${settings.seo_site_title}${settings.seo_title_separator}Arabic Courses`;

  return (
    <div className="space-y-6 relative">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold text-white
          ${toast.type === "success" ? "bg-emerald-500" : "bg-red-500"}`}>
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
            Search Engine Optimization
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">SEO Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage global SEO, analytics, and indexing settings for your website.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-60 rounded-xl shadow-sm transition-colors"
        >
          {saving ? (
            <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
          ) : (
            <>💾 Save SEO Settings</>
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mr-3" />
          Loading settings…
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* SERP Preview Card */}
          <div className="lg:col-span-12">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-xs">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">
                🔍 Google Search Preview
              </h3>
              <div className="max-w-xl p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-4 h-4 bg-brand-500 rounded-full" />
                  <span className="text-xs text-gray-500 dark:text-gray-400">arabacademy.com</span>
                </div>
                <p className="text-blue-700 dark:text-blue-400 text-base font-medium leading-snug hover:underline cursor-pointer truncate">
                  {previewTitle}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                  {settings.seo_meta_description || "No meta description set."}
                </p>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="lg:col-span-12">
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all
                    ${activeTab === tab.key
                      ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs"
                      : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"}`}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="lg:col-span-8 space-y-4">

            {/* ── GENERAL SEO TAB ── */}
            {activeTab === "general" && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">🔍 General SEO</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Core meta tags used across all pages</p>
                </div>
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                        Site Name / Brand Title
                      </label>
                      <input
                        type="text"
                        value={settings.seo_site_title}
                        onChange={(e) => set("seo_site_title", e.target.value)}
                        className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                        Title Separator
                      </label>
                      <select
                        value={settings.seo_title_separator}
                        onChange={(e) => set("seo_title_separator", e.target.value)}
                        className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                      >
                        <option value=" | "> | (pipe)</option>
                        <option value=" - "> - (dash)</option>
                        <option value=" – "> – (em dash)</option>
                        <option value=" · "> · (dot)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Default Meta Description
                      <span className="ml-2 font-normal text-gray-400">
                        ({settings.seo_meta_description.length}/160 chars)
                      </span>
                    </label>
                    <textarea
                      rows={3}
                      value={settings.seo_meta_description}
                      onChange={(e) => set("seo_meta_description", e.target.value)}
                      maxLength={160}
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white resize-none"
                    />
                    <div className={`mt-1 h-1 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden`}>
                      <div
                        className={`h-full rounded-full transition-all ${settings.seo_meta_description.length > 150 ? "bg-red-400" : settings.seo_meta_description.length > 120 ? "bg-amber-400" : "bg-emerald-400"}`}
                        style={{ width: `${Math.min((settings.seo_meta_description.length / 160) * 100, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Default Meta Keywords
                    </label>
                    <input
                      type="text"
                      value={settings.seo_meta_keywords}
                      onChange={(e) => set("seo_meta_keywords", e.target.value)}
                      placeholder="keyword1, keyword2, keyword3"
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Canonical Base URL
                    </label>
                    <input
                      type="url"
                      value={settings.seo_canonical_base_url}
                      onChange={(e) => set("seo_canonical_base_url", e.target.value)}
                      placeholder="https://arabacademy.com"
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Organization Schema Type
                    </label>
                    <select
                      value={settings.seo_schema_type}
                      onChange={(e) => set("seo_schema_type", e.target.value)}
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="EducationalOrganization">EducationalOrganization</option>
                      <option value="Organization">Organization</option>
                      <option value="LocalBusiness">LocalBusiness</option>
                      <option value="School">School</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ── SOCIAL / OG TAB ── */}
            {activeTab === "social" && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">📣 Social & Open Graph</h2>
                  <p className="text-xs text-gray-500 mt-0.5">How your site appears when shared on social media</p>
                </div>
                <div className="p-6 space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Default OG Image URL
                    </label>
                    <input
                      type="url"
                      value={settings.seo_og_image}
                      onChange={(e) => set("seo_og_image", e.target.value)}
                      placeholder="https://arabacademy.com/og-image.jpg (1200×630)"
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                    />
                    <p className="text-xs text-gray-400 mt-1">Recommended: 1200×630px JPG or PNG</p>
                    {settings.seo_og_image && (
                      <div className="mt-2 w-full max-w-xs h-32 rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={settings.seo_og_image} alt="OG preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                      Twitter / X Handle
                    </label>
                    <input
                      type="text"
                      value={settings.seo_twitter_handle}
                      onChange={(e) => set("seo_twitter_handle", e.target.value)}
                      placeholder="@arabacademy"
                      className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                    />
                  </div>

                  {/* Social Preview Mockup */}
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Facebook / LinkedIn Preview</p>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden max-w-sm">
                      {settings.seo_og_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={settings.seo_og_image} alt="og" className="w-full h-36 object-cover" />
                      ) : (
                        <div className="w-full h-36 bg-gradient-to-br from-brand-600 to-brand-900 flex items-center justify-center text-white text-4xl">🎓</div>
                      )}
                      <div className="p-3 bg-gray-50 dark:bg-gray-800">
                        <p className="text-xs text-gray-400 uppercase tracking-wide">ARABACADEMY.COM</p>
                        <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{previewTitle}</p>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{settings.seo_meta_description}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── ANALYTICS TAB ── */}
            {activeTab === "analytics" && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">📊 Analytics & Tracking</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Connect Google Analytics, Tag Manager, and Facebook Pixel</p>
                </div>
                <div className="p-6 space-y-5">
                  {[
                    { key: "seo_google_analytics_id" as const, label: "Google Analytics 4 (GA4) Measurement ID", placeholder: "G-XXXXXXXXXX", help: "Found in GA4 → Admin → Data Streams" },
                    { key: "seo_google_tag_manager" as const, label: "Google Tag Manager Container ID", placeholder: "GTM-XXXXXXX", help: "Found in GTM dashboard" },
                    { key: "seo_google_search_console" as const, label: "Google Search Console Verification", placeholder: "Meta tag content value only", help: "Only the content value from the <meta> verification tag" },
                    { key: "seo_facebook_pixel" as const, label: "Facebook / Meta Pixel ID", placeholder: "123456789012345", help: "Found in Meta Business Manager → Events Manager" },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        value={settings[field.key]}
                        onChange={(e) => set(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white font-mono"
                      />
                      <p className="text-xs text-gray-400 mt-1">💡 {field.help}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── ADVANCED TAB ── */}
            {activeTab === "advanced" && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">⚙️ Robots.txt</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Control how search engine bots crawl your website</p>
                  </div>
                  <div className="p-6">
                    <textarea
                      rows={8}
                      value={settings.seo_robots_txt}
                      onChange={(e) => set("seo_robots_txt", e.target.value)}
                      className="w-full px-4 py-3 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white font-mono resize-none"
                      spellCheck={false}
                    />
                    <div className="flex items-center gap-2 mt-3">
                      <div className="w-2 h-2 rounded-full bg-amber-400" />
                      <p className="text-xs text-gray-500">
                        Changes here will update <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">/robots.txt</code> endpoint via API
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">🗺️ Sitemap</h2>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                      <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">XML Sitemap</p>
                        <p className="text-xs text-gray-500 mt-0.5">{settings.seo_canonical_base_url}/sitemap.xml</p>
                      </div>
                      <a
                        href={`${settings.seo_canonical_base_url}/sitemap.xml`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded-lg border border-brand-200 transition"
                      >
                        View ↗
                      </a>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900 dark:text-white">🔀 URL Redirects (301 & 302)</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Executed in Next.js Middleware with 60s in-memory cache (0ms latency)</p>
                    </div>
                    <span className="text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                      Edge Cached
                    </span>
                  </div>
                  <div className="p-6 space-y-4">
                    {/* Redirects list */}
                    {(() => {
                      let list: Array<{ from: string; to: string; status: number }> = [];
                      try {
                        list = JSON.parse(settings.seo_redirects || "[]");
                        if (!Array.isArray(list)) list = [];
                      } catch {
                        list = [];
                      }

                      const removeRedirect = (index: number) => {
                        const updated = list.filter((_, i) => i !== index);
                        set("seo_redirects", JSON.stringify(updated));
                      };

                      const addRedirect = (from: string, to: string, status: number) => {
                        if (!from.trim() || !to.trim()) return;
                        const cleanFrom = from.trim().startsWith("/") ? from.trim() : `/${from.trim()}`;
                        const cleanTo = to.trim().startsWith("/") || to.trim().startsWith("http") ? to.trim() : `/${to.trim()}`;
                        const updated = [...list, { from: cleanFrom, to: cleanTo, status }];
                        set("seo_redirects", JSON.stringify(updated));
                      };

                      return (
                        <div className="space-y-3">
                          {list.length === 0 ? (
                            <p className="text-xs text-gray-400 py-3 text-center bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                              No redirects configured yet. Add your first 301/302 rule below.
                            </p>
                          ) : (
                            <div className="divide-y divide-gray-100 dark:divide-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                              {list.map((r, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 text-xs bg-white dark:bg-gray-900 gap-3">
                                  <div className="flex items-center gap-2 min-w-0 font-mono">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${r.status === 301 ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300" : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"}`}>
                                      {r.status}
                                    </span>
                                    <span className="truncate text-gray-900 dark:text-gray-100 font-semibold">{r.from}</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="truncate text-brand-600 dark:text-brand-400">{r.to}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeRedirect(idx)}
                                    className="text-red-500 hover:text-red-700 px-2 py-1 rounded text-xs hover:bg-red-50 dark:hover:bg-red-950/40"
                                    title="Delete redirect rule"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Add Form */}
                          <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200 dark:border-gray-700">
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const form = e.currentTarget;
                                const fromInput = form.elements.namedItem("from") as HTMLInputElement;
                                const toInput = form.elements.namedItem("to") as HTMLInputElement;
                                const statusSelect = form.elements.namedItem("status") as HTMLSelectElement;
                                addRedirect(fromInput.value, toInput.value, parseInt(statusSelect.value, 10));
                                form.reset();
                              }}
                              className="flex flex-wrap items-center gap-2"
                            >
                              <input
                                name="from"
                                required
                                placeholder="/old-path"
                                className="flex-1 min-w-[120px] px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono outline-none focus:ring-1 focus:ring-brand-500"
                              />
                              <span className="text-gray-400 text-xs">→</span>
                              <input
                                name="to"
                                required
                                placeholder="/new-path"
                                className="flex-1 min-w-[120px] px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono outline-none focus:ring-1 focus:ring-brand-500"
                              />
                              <select
                                name="status"
                                defaultValue="301"
                                className="px-2 py-1.5 text-xs border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none"
                              >
                                <option value="301">301 (Permanent)</option>
                                <option value="302">302 (Temporary)</option>
                              </select>
                              <button
                                type="submit"
                                className="px-3 py-1.5 text-xs font-semibold bg-brand-500 hover:bg-brand-600 text-white rounded-lg shadow-xs"
                              >
                                + Add Rule
                              </button>
                            </form>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Tips */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3">💡 SEO Quick Tips</h3>
              <ul className="space-y-3 text-xs text-gray-600 dark:text-gray-400">
                {[
                  ["🏷️", "Title", "Keep page titles under 60 characters for best display in search results."],
                  ["📝", "Description", "Meta descriptions should be 120–160 chars, unique per page."],
                  ["🖼️", "OG Image", "Use 1200×630px for perfect display on Facebook, LinkedIn, and Twitter."],
                  ["🔗", "Canonical", "Always set a canonical URL to prevent duplicate content issues."],
                  ["📊", "GA4", "GA4 uses Measurement IDs starting with G-, not UA-."],
                ].map(([icon, title, tip]) => (
                  <li key={title} className="flex gap-2.5 items-start">
                    <span className="text-base mt-0.5">{icon}</span>
                    <div>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">{title}: </span>
                      {tip}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-brand-800 dark:text-brand-300 mb-2">📈 SEO Score</h3>
              <div className="space-y-2">
                {[
                  { label: "Meta Description", done: settings.seo_meta_description.length > 50 },
                  { label: "Site Title", done: settings.seo_site_title.length > 3 },
                  { label: "OG Image", done: !!settings.seo_og_image },
                  { label: "Analytics", done: !!settings.seo_google_analytics_id },
                  { label: "Keywords", done: !!settings.seo_meta_keywords },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2">
                    <span className={`text-xs font-bold ${item.done ? "text-emerald-600" : "text-gray-400"}`}>
                      {item.done ? "✓" : "○"}
                    </span>
                    <span className={`text-xs ${item.done ? "text-gray-800 dark:text-gray-200" : "text-gray-400 line-through"}`}>
                      {item.label}
                    </span>
                  </div>
                ))}
                <div className="mt-3 h-2 bg-white dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all duration-500"
                    style={{
                      width: `${([
                        settings.seo_meta_description.length > 50,
                        settings.seo_site_title.length > 3,
                        !!settings.seo_og_image,
                        !!settings.seo_google_analytics_id,
                        !!settings.seo_meta_keywords,
                      ].filter(Boolean).length / 5) * 100}%`
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}