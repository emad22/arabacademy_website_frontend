"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface DashboardData {
  stats: {
    posts: { total: number; published: number; drafts: number; views: number };
    pages: { total: number };
    categories: { total: number };
    submissions: { total: number; new: number };
    comments: { total: number; pending: number };
    users: { total: number };
  };
  recent_posts: Array<{
    id: number;
    title: string;
    slug: string;
    status: string;
    views_count: number;
    created_at: string;
    category?: { name: string };
  }>;
  recent_submissions: Array<{
    id: number;
    name?: string;
    email?: string;
    form_type?: string;
    status: string;
    created_at: string;
  }>;
  recent_comments: Array<{
    id: number;
    author_name: string;
    content: string;
    status: string;
    created_at: string;
    post?: { title: string; slug: string };
  }>;
}

export default function CmsDashboardOverview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick Draft State
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftToast, setDraftToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/dashboard/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) setData(json.data);
      }
    } catch {
      /* network */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleQuickDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;

    setSavingDraft(true);
    setDraftToast(null);

    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/dashboard/quick-draft`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          title: draftTitle.trim(),
          excerpt: draftContent.trim(),
        }),
      });

      const json = await res.json();
      if (json.success) {
        setDraftToast({ msg: "Draft saved successfully!", type: "success" });
        setDraftTitle("");
        setDraftContent("");
        fetchStats();
      } else {
        setDraftToast({ msg: json.message || "Failed to save draft.", type: "error" });
      }
    } catch {
      setDraftToast({ msg: "Network error saving draft.", type: "error" });
    } finally {
      setSavingDraft(false);
      setTimeout(() => setDraftToast(null), 3500);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 border border-gray-100 dark:border-gray-800 shadow-xs mb-6 text-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs">Loading CMS overview…</p>
      </div>
    );
  }

  const s = data?.stats;

  return (
    <div className="space-y-6 mb-6">
      {/* Welcome & Quick Action Bar */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 rounded-3xl p-6 sm:p-8 text-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-200">
            Arab Academy CMS Control Center
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Welcome to your Dashboard
          </h2>
          <p className="text-sm text-brand-100 mt-1 max-w-xl">
            Manage your pages, publish articles with GrapesJS builder, review student inquiries, and monitor SEO.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/pages"
            className="px-4 py-2.5 bg-white text-brand-900 hover:bg-brand-50 text-xs font-bold rounded-xl shadow-xs transition"
          >
            🎨 Page Builder
          </Link>
          <Link
            href="/admin/posts/new"
            className="px-4 py-2.5 bg-brand-600/80 hover:bg-brand-600 text-white text-xs font-bold rounded-xl border border-white/20 transition"
          >
            ✍️ New Post
          </Link>
          <Link
            href="/admin/seo"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl transition"
          >
            🔍 SEO Settings
          </Link>
        </div>
      </div>

      {/* Real CMS Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Posts Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center text-xl">
              📝
            </span>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {s?.posts.published ?? 0} Live
            </span>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-3">
            {s?.posts.total ?? 0}
          </h3>
          <p className="text-xs text-gray-500 font-medium">Articles &amp; Posts</p>
          <p className="text-[11px] text-gray-400 mt-2">
            👁️ {s?.posts.views ?? 0} total article views
          </p>
        </div>

        {/* Dynamic Pages Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl">
              🌐
            </span>
            <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
              GrapesJS
            </span>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-3">
            {s?.pages.total ?? 0}
          </h3>
          <p className="text-xs text-gray-500 font-medium">Published Pages</p>
          <Link href="/admin/pages" className="text-[11px] text-brand-600 font-semibold hover:underline mt-2 inline-block">
            Manage Pages →
          </Link>
        </div>

        {/* Form Submissions Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl">
              📬
            </span>
            {(s?.submissions.new ?? 0) > 0 ? (
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full animate-pulse">
                {s?.submissions.new} New!
              </span>
            ) : (
              <span className="text-[11px] text-gray-400">All clear</span>
            )}
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-3">
            {s?.submissions.total ?? 0}
          </h3>
          <p className="text-xs text-gray-500 font-medium">Form Submissions</p>
          <Link href="/admin/forms" className="text-[11px] text-brand-600 font-semibold hover:underline mt-2 inline-block">
            View Inquiries →
          </Link>
        </div>

        {/* Comments & Users Card */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xl">
              💬
            </span>
            <span className="text-[11px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
              {s?.users.total ?? 1} Users
            </span>
          </div>
          <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-3">
            {s?.comments.total ?? 0}
          </h3>
          <p className="text-xs text-gray-500 font-medium">Blog Comments</p>
          <Link href="/admin/comments" className="text-[11px] text-brand-600 font-semibold hover:underline mt-2 inline-block">
            Moderate Comments →
          </Link>
        </div>
      </div>

      {/* Two Column Layout: Quick Draft (Left) & Recent Inquiries + Posts (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Quick Draft Widget (like WordPress) */}
        <div className="lg:col-span-5 bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚡</span>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Quick Draft</h3>
              <p className="text-xs text-gray-400">Jot down an article idea and save as draft.</p>
            </div>
          </div>

          {draftToast && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold ${
                draftToast.type === "success"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {draftToast.type === "success" ? "✓" : "✕"} {draftToast.msg}
            </div>
          )}

          <form onSubmit={handleQuickDraft} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Article Title…"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400 dark:bg-gray-800 dark:text-white"
            />
            <textarea
              rows={3}
              placeholder="What's on your mind? (Excerpt or notes)…"
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400 dark:bg-gray-800 dark:text-white resize-none"
            />
            <button
              type="submit"
              disabled={savingDraft || !draftTitle.trim()}
              className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition shadow-xs"
            >
              {savingDraft ? "Saving Draft…" : "💾 Save Quick Draft"}
            </button>
          </form>
        </div>

        {/* Recent Activity Tabs / Lists */}
        <div className="lg:col-span-7 space-y-6">
          {/* Recent Form Inquiries */}
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-base">📩</span>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Recent Inquiries</h3>
              </div>
              <Link href="/admin/forms" className="text-xs text-brand-600 font-semibold hover:underline">
                View all →
              </Link>
            </div>

            {data?.recent_submissions && data.recent_submissions.length > 0 ? (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.recent_submissions.map((sub) => (
                  <div key={sub.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{sub.name || "Inquirer"}</p>
                      <p className="text-gray-400 text-[11px]">{sub.email || sub.form_type}</p>
                    </div>
                    <span className="text-gray-400 text-[11px]">
                      {new Date(sub.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-3 text-center">No inquiries received yet.</p>
            )}
          </div>

          {/* Recent Posts */}
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-base">📰</span>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Recent Articles</h3>
              </div>
              <Link href="/admin/posts" className="text-xs text-brand-600 font-semibold hover:underline">
                All posts →
              </Link>
            </div>

            {data?.recent_posts && data.recent_posts.length > 0 ? (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.recent_posts.map((post) => (
                  <div key={post.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-3">
                      <Link
                        href={`/admin/posts/${post.slug}`}
                        className="font-semibold text-gray-900 dark:text-white hover:text-brand-600 transition truncate block"
                      >
                        {post.title}
                      </Link>
                      <p className="text-gray-400 text-[11px]">
                        {post.category?.name || "General"} · {post.views_count} views
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        post.status === "published"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-3 text-center">No articles created yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
