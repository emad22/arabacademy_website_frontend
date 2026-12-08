"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface CommentItem {
  id: number;
  author_name: string;
  author_email: string;
  content: string;
  status: "approved" | "pending" | "spam";
  created_at: string;
  post?: {
    id: number;
    title: string;
    slug: string;
  };
}

interface Stats {
  all: number;
  approved: number;
  pending: number;
  spam: number;
}

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [stats, setStats] = useState<Stats>({ all: 0, approved: 0, pending: 0, spam: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search) params.set("search", search);

      const res = await fetch(`${API_URL}/api/v1/cms/comments?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setComments(json.data);
        if (json.stats) setStats(json.stats);
      }
    } catch {
      /* network */
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchComments, 300);
    return () => clearTimeout(t);
  }, [fetchComments]);

  const handleStatusChange = async (id: number, newStatus: "approved" | "pending" | "spam") => {
    setUpdatingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/comments/${id}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        showToast(json.message);
        setComments((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
        );
        // refresh stats
        fetchComments();
      } else {
        showToast(json.message || "Failed to update.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this comment?")) return;
    setDeletingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/comments/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        showToast("Comment deleted.");
        setComments((prev) => prev.filter((c) => c.id !== id));
        fetchComments();
      } else {
        showToast(json.message || "Failed to delete.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold text-white transition-all
            ${toast.type === "success" ? "bg-emerald-500" : "bg-red-500"}`}
        >
          {toast.type === "success" ? "✓" : "✕"} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
            Community Engagement
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Post Comments</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Moderate, approve, and respond to reader feedback on your blog posts.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: "all", label: "All Comments", count: stats.all, icon: "💬", color: "text-gray-900 dark:text-white" },
          { key: "approved", label: "Approved", count: stats.approved, icon: "✅", color: "text-emerald-600" },
          { key: "pending", label: "Pending Review", count: stats.pending, icon: "⏳", color: "text-amber-600" },
          { key: "spam", label: "Spam", count: stats.spam, icon: "🚫", color: "text-red-500" },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className={`flex items-center gap-3.5 p-4 rounded-2xl border transition-all text-left
              ${statusFilter === s.key
                ? "border-brand-400 bg-brand-50/70 dark:bg-brand-900/20 shadow-xs"
                : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-gray-300"}`}
          >
            <span className="text-2xl">{s.icon}</span>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search comments by author, email, or content…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="spam">Spam</option>
        </select>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mr-3" />
            Loading comments…
          </div>
        ) : comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <span className="text-5xl mb-3">💬</span>
            <p className="font-medium text-gray-600 dark:text-gray-300">No comments found</p>
            <p className="text-xs text-gray-400 mt-1">Reader comments on blog posts will appear here for review.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
              <thead className="bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 uppercase border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-4 font-semibold">Author</th>
                  <th className="px-6 py-4 font-semibold">Comment</th>
                  <th className="px-6 py-4 font-semibold">In Response To</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Submitted</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {comments.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                    {/* Author */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {c.author_name ? c.author_name.charAt(0) : "U"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white leading-tight">{c.author_name}</p>
                          <p className="text-xs text-gray-400">{c.author_email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Content */}
                    <td className="px-6 py-4 max-w-md">
                      <p className="text-gray-800 dark:text-gray-200 text-sm line-clamp-3 leading-relaxed">
                        {c.content}
                      </p>
                    </td>

                    {/* Post */}
                    <td className="px-6 py-4">
                      {c.post ? (
                        <Link
                          href={`/blog/${c.post.slug}`}
                          target="_blank"
                          className="font-medium text-brand-600 hover:text-brand-700 hover:underline text-xs flex items-center gap-1 line-clamp-2"
                        >
                          <span>📄</span> {c.post.title}
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-400">Post deleted</span>
                      )}
                    </td>

                    {/* Status badge */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full
                          ${c.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : c.status === "pending"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-red-50 text-red-600 border border-red-200"}`}
                      >
                        {c.status === "approved" ? "● Approved" : c.status === "pending" ? "○ Pending" : "✕ Spam"}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-6 py-4 text-xs text-gray-400 whitespace-nowrap">
                      {new Date(c.created_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {c.status !== "approved" && (
                          <button
                            onClick={() => handleStatusChange(c.id, "approved")}
                            disabled={updatingId === c.id}
                            title="Approve Comment"
                            className="px-2.5 py-1 text-xs font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
                          >
                            Approve
                          </button>
                        )}
                        {c.status !== "spam" && (
                          <button
                            onClick={() => handleStatusChange(c.id, "spam")}
                            disabled={updatingId === c.id}
                            title="Mark as Spam"
                            className="px-2.5 py-1 text-xs font-semibold text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition"
                          >
                            Spam
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(c.id)}
                          disabled={deletingId === c.id}
                          title="Delete Comment"
                          className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
