"use client";

import { useState, useEffect, useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface CommentItem {
  id: number;
  author_name: string;
  author_email: string;
  content: string;
  created_at: string;
  replies?: CommentItem[];
}

export default function PostCommentsSection({ postSlug }: { postSlug: string }) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/public/posts/${postSlug}/comments`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setComments(json.data);
        }
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [postSlug]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !authorEmail.trim() || !content.trim()) return;

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch(`${API_URL}/api/v1/public/posts/${postSlug}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          author_name: authorName.trim(),
          author_email: authorEmail.trim(),
          content: content.trim(),
        }),
      });

      const json = await res.json();
      if (json.success) {
        setSuccessMsg(json.message || "Thank you! Your comment has been posted.");
        setContent("");
        if (json.data) {
          setComments((prev) => [json.data, ...prev]);
        } else {
          fetchComments();
        }
      } else {
        setErrorMsg(json.message || "Failed to submit comment. Please check your inputs.");
      }
    } catch {
      setErrorMsg("A network error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-12 pt-10 border-t border-gray-100 space-y-8">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">💬</span>
          <h2 className="text-2xl font-bold text-gray-900">
            Comments ({comments.length})
          </h2>
        </div>
      </div>

      {/* Leave a Comment Form */}
      <div className="bg-gray-50/80 rounded-2xl p-6 sm:p-8 border border-gray-100 shadow-xs">
        <h3 className="text-lg font-bold text-gray-900 mb-2">Leave a Reply</h3>
        <p className="text-xs text-gray-500 mb-6">
          Your email address will not be published. Required fields are marked *
        </p>

        {successMsg && (
          <div className="p-4 mb-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
            <span>✅</span> {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="p-4 mb-5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-2">
            <span>⚠️</span> {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Comment <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Join the discussion…"
              className="w-full px-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition"
          >
            {submitting ? "Posting…" : "Post Comment"}
          </button>
        </form>
      </div>

      {/* Comments List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-8 text-center text-gray-400 text-sm">
            Loading comments…
          </div>
        ) : comments.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm bg-white rounded-2xl border border-gray-100 p-6">
            <span className="text-3xl block mb-2">💡</span>
            Be the first to share your thoughts on this article!
          </div>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm uppercase shrink-0">
                {c.author_name ? c.author_name.charAt(0) : "U"}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-900">{c.author_name}</h4>
                  <span className="text-xs text-gray-400">
                    {new Date(c.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed pt-1 whitespace-pre-wrap">
                  {c.content}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
