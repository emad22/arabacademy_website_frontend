"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Testimonial {
  id: number;
  name: string;
  role: string;
  avatar_url?: string;
  content: string;
  rating: number;
  order: number;
  is_active: boolean;
  created_at: string;
}

interface TestimonialFormState {
  name: string;
  role: string;
  avatar_url: string;
  content: string;
  rating: number;
  order: number;
  is_active: boolean;
}

const emptyForm: TestimonialFormState = {
  name: "",
  role: "Student",
  avatar_url: "",
  content: "",
  rating: 5,
  order: 0,
  is_active: true,
};

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestimonialFormState>(emptyForm);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"all" | "active" | "inactive">("all");

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchTestimonials = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/testimonials`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setTestimonials(json.data || []);
        }
      }
    } catch {
      showToast("Network error loading testimonials", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTestimonials();
  }, [fetchTestimonials]);

  const filteredTestimonials = useMemo(() => {
    return testimonials.filter((t) => {
      const matchSearch =
        search === "" ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.role.toLowerCase().includes(search.toLowerCase()) ||
        t.content.toLowerCase().includes(search.toLowerCase());

      const matchStatus =
        selectedStatus === "all" ||
        (selectedStatus === "active" ? t.is_active : !t.is_active);

      return matchSearch && matchStatus;
    });
  }, [testimonials, search, selectedStatus]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      order: testimonials.length > 0 ? Math.max(...testimonials.map((t) => t.order)) + 1 : 1,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (t: Testimonial) => {
    setEditingId(t.id);
    setForm({
      name: t.name,
      role: t.role || "Student",
      avatar_url: t.avatar_url || "",
      content: t.content,
      rating: t.rating || 5,
      order: t.order || 0,
      is_active: t.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.content.trim()) {
      showToast("Please provide both reviewer name and review quote.", "error");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId
        ? `${API_URL}/api/v1/cms/testimonials/${editingId}`
        : `${API_URL}/api/v1/cms/testimonials`;

      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = await res.json();
      if (json.success) {
        showToast(editingId ? "Review updated successfully!" : "Review created successfully!");
        setShowModal(false);
        fetchTestimonials();
      } else {
        showToast(json.message || "Operation failed", "error");
      }
    } catch {
      showToast("Error saving testimonial", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (t: Testimonial) => {
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/testimonials/${t.id}/toggle-status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setTestimonials((prev) =>
          prev.map((item) =>
            item.id === t.id ? { ...item, is_active: !item.is_active } : item
          )
        );
        showToast(`Review is now ${!t.is_active ? "Published" : "Draft"}`);
      }
    } catch {
      showToast("Failed to toggle status", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this testimonial?")) return;

    setDeletingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/testimonials/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setTestimonials((prev) => prev.filter((item) => item.id !== id));
        showToast("Review deleted successfully.");
      } else {
        showToast(json.message || "Failed to delete", "error");
      }
    } catch {
      showToast("Error deleting review", "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold flex items-center gap-3 transition-all transform animate-bounce ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          <span>{toast.type === "success" ? "✓" : "⚠"}</span>
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <span>Website & Content</span>
            <span>/</span>
            <span>Testimonials & Reviews</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">
            Student & Parent Testimonials
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage social proof, reviews, and 5-star student success stories shown on landing pages.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition active:scale-95"
        >
          <span className="text-base font-bold">+</span>
          <span>Add Testimonial</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search by student name, role or feedback…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
          />
          <span className="absolute left-3.5 top-3 text-gray-400">🔍</span>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as any)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Reviews</option>
            <option value="active">Active (Published)</option>
            <option value="inactive">Inactive (Draft)</option>
          </select>
        </div>
      </div>

      {/* Testimonials Grid */}
      {loading ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-gray-400">Loading student reviews…</p>
        </div>
      ) : filteredTestimonials.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="text-5xl mb-4">🌟</div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
            No testimonials found
          </h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
            {search || selectedStatus !== "all"
              ? "No reviews match your filters."
              : "Add real student feedback and ratings to build trust with new learners."}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition"
          >
            + Add Review
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTestimonials.map((t) => (
            <div
              key={t.id}
              className={`bg-white dark:bg-gray-900 rounded-3xl border p-6 flex flex-col justify-between transition shadow-xs ${
                t.is_active
                  ? "border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-900/40"
                  : "border-dashed border-gray-300 dark:border-gray-700 opacity-75"
              }`}
            >
              <div>
                {/* Top header inside card */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  {/* Rating Stars */}
                  <div className="flex items-center gap-1 text-amber-400 text-sm">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i}>{i < t.rating ? "★" : "☆"}</span>
                    ))}
                    <span className="text-[11px] font-bold text-gray-400 ml-1">
                      ({t.rating}/5)
                    </span>
                  </div>

                  {/* Status badge button */}
                  <button
                    onClick={() => handleToggleStatus(t)}
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition ${
                      t.is_active
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    {t.is_active ? "Published" : "Draft"}
                  </button>
                </div>

                {/* Quote Content */}
                <p className="text-xs text-gray-700 dark:text-gray-300 italic leading-relaxed line-clamp-4 mb-6">
                  “{t.content}”
                </p>
              </div>

              {/* Author & Footer */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                    {t.avatar_url ? (
                      <img
                        src={t.avatar_url}
                        alt={t.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      t.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate">
                      {t.name}
                    </h4>
                    <p className="text-[11px] text-gray-400 truncate">
                      {t.role || "Student"}
                    </p>
                  </div>
                </div>

                {/* Edit & Delete Buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(t)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs transition"
                    title="Edit Review"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(t.id)}
                    disabled={deletingId === t.id}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs transition"
                    title="Delete Review"
                  >
                    {deletingId === t.id ? "…" : "🗑️"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-xl p-6 sm:p-8 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {editingId ? "Edit Testimonial" : "Add Student Testimonial"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Student / Parent Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Role / Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Adult Learner, Mother of 2"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Avatar URL */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Avatar Photo URL (or leave blank for initial)
                </label>
                <input
                  type="url"
                  placeholder="https://... or /images/..."
                  value={form.avatar_url}
                  onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Review Quote */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Testimonial Quote <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="What did the student say about their experience with Arab Academy?…"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Rating & Order */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Rating (Stars)
                  </label>
                  <select
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: parseInt(e.target.value) || 5 })
                    }
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    <option value={5}>★★★★★ (5 Stars)</option>
                    <option value={4}>★★★★☆ (4 Stars)</option>
                    <option value={3}>★★★☆☆ (3 Stars)</option>
                    <option value={2}>★★☆☆☆ (2 Stars)</option>
                    <option value={1}>★☆☆☆☆ (1 Star)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={form.order}
                    onChange={(e) =>
                      setForm({ ...form, order: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Status Switch */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="testimonial_is_active"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 text-brand-600 rounded-sm focus:ring-brand-500"
                />
                <label
                  htmlFor="testimonial_is_active"
                  className="text-xs font-bold text-gray-800 dark:text-gray-200 cursor-pointer"
                >
                  Publish Immediately (Show in reviews slider)
                </label>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-gray-900 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition"
                >
                  {saving ? "Saving…" : editingId ? "Update Review" : "Publish Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
