"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Lesson {
  id: number;
  course_id: number;
  title: string;
  slug: string;
  order: number;
  duration_minutes: number;
  video_url?: string;
  content?: string;
  is_free_preview: boolean;
  status: "published" | "draft";
  course?: { id: number; title: string };
  created_at: string;
}

interface CourseOption {
  id: number;
  title: string;
}

interface LessonFormState {
  course_id: number | "";
  title: string;
  order: number;
  duration_minutes: number;
  video_url: string;
  content: string;
  is_free_preview: boolean;
  status: "published" | "draft";
}

const emptyForm: LessonFormState = {
  course_id: "",
  title: "",
  order: 1,
  duration_minutes: 45,
  video_url: "",
  content: "",
  is_free_preview: false,
  status: "published",
};

export default function LessonsPage() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get("course_id") || "all";

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<LessonFormState>(emptyForm);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId);
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLessons = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url =
        selectedCourseId !== "all"
          ? `${API_URL}/api/v1/cms/lessons?course_id=${selectedCourseId}`
          : `${API_URL}/api/v1/cms/lessons`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setLessons(json.data || []);
          if (json.courses) setCourses(json.courses);
        }
      }
    } catch {
      showToast("Network error loading lessons", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      const matchSearch =
        search === "" ||
        l.title.toLowerCase().includes(search.toLowerCase()) ||
        (l.course?.title && l.course.title.toLowerCase().includes(search.toLowerCase()));

      const matchStatus = selectedStatus === "all" || l.status === selectedStatus;

      return matchSearch && matchStatus;
    });
  }, [lessons, search, selectedStatus]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      course_id:
        selectedCourseId !== "all"
          ? parseInt(selectedCourseId)
          : courses.length > 0
          ? courses[0].id
          : "",
      order: lessons.length > 0 ? Math.max(...lessons.map((l) => l.order)) + 1 : 1,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (l: Lesson) => {
    setEditingId(l.id);
    setForm({
      course_id: l.course_id,
      title: l.title,
      order: l.order || 1,
      duration_minutes: l.duration_minutes || 45,
      video_url: l.video_url || "",
      content: l.content || "",
      is_free_preview: l.is_free_preview || false,
      status: l.status || "published",
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.course_id) {
      showToast("Please provide lesson title and select a course.", "error");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId
        ? `${API_URL}/api/v1/cms/lessons/${editingId}`
        : `${API_URL}/api/v1/cms/lessons`;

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
        showToast(editingId ? "Lesson updated successfully!" : "Lesson created successfully!");
        setShowModal(false);
        fetchLessons();
      } else {
        showToast(json.message || "Operation failed", "error");
      }
    } catch {
      showToast("Error saving lesson", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this lesson?")) return;

    setDeletingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/lessons/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setLessons((prev) => prev.filter((item) => item.id !== id));
        showToast("Lesson deleted successfully.");
      } else {
        showToast(json.message || "Failed to delete", "error");
      }
    } catch {
      showToast("Error deleting lesson", "error");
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
            <Link href="/admin/courses" className="hover:underline">
              Courses
            </Link>
            <span>/</span>
            <span>Lessons & Curriculum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">
            Course Lessons
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage individual units, video lectures, reading materials, and free trial previews.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/courses"
            className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 font-bold text-sm shadow-xs transition"
          >
            ← Back to Courses
          </Link>
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition active:scale-95"
          >
            <span className="text-base font-bold">+</span>
            <span>Add Lesson</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search lessons by title or course name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
          />
          <span className="absolute left-3.5 top-3 text-gray-400">🔍</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Lessons Table / List */}
      {loading ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-gray-400">Loading lessons…</p>
        </div>
      ) : filteredLessons.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="text-5xl mb-4">📝</div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
            No lessons found
          </h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
            {search || selectedCourseId !== "all"
              ? "No lessons match this filter."
              : "Add your first lesson to begin building your course curriculum."}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition"
          >
            + Create Lesson
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xs overflow-hidden">
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {filteredLessons.map((l) => (
              <div
                key={l.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-brand-50 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300 flex items-center justify-center font-black text-sm shrink-0">
                    #{l.order}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-[10px] font-bold text-gray-600 dark:text-gray-300">
                        {l.course?.title || "Unknown Course"}
                      </span>
                      {l.is_free_preview && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 text-[10px] font-bold">
                          Free Preview
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          l.status === "published"
                            ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                      {l.title}
                    </h3>

                    <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-0.5">
                      <span>⏱️ {l.duration_minutes} mins</span>
                      {l.video_url && <span>🎥 Video attached</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    onClick={() => handleOpenEdit(l)}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={() => handleDelete(l.id)}
                    disabled={deletingId === l.id}
                    className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/40 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition disabled:opacity-50"
                  >
                    {deletingId === l.id ? "…" : "🗑️ Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-xl p-6 sm:p-8 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {editingId ? "Edit Lesson" : "Add New Lesson"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Course Selection */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Select Course <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={form.course_id}
                  onChange={(e) =>
                    setForm({ ...form, course_id: parseInt(e.target.value) || "" })
                  }
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value="" disabled>
                    Choose a course…
                  </option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Lesson Title */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Lesson Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lesson 1: Introduction to Arabic Alphabet & Vowels"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Order & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Lesson Order (#)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.order}
                    onChange={(e) =>
                      setForm({ ...form, order: parseInt(e.target.value) || 1 })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.duration_minutes}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        duration_minutes: parseInt(e.target.value) || 30,
                      })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Video URL */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Video Stream / Embed URL (Vimeo, YouTube, or MP4)
                </label>
                <input
                  type="url"
                  placeholder="https://vimeo.com/... or https://youtube.com/..."
                  value={form.video_url}
                  onChange={(e) => setForm({ ...form, video_url: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Content / Notes */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Lesson Notes & Study Material
                </label>
                <textarea
                  rows={4}
                  placeholder="Vocabulary list, grammar rules, exercises, and study guidelines…"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Free preview & Status */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="is_free_preview"
                    checked={form.is_free_preview}
                    onChange={(e) =>
                      setForm({ ...form, is_free_preview: e.target.checked })
                    }
                    className="w-4 h-4 text-brand-600 rounded-sm focus:ring-brand-500"
                  />
                  <label
                    htmlFor="is_free_preview"
                    className="text-xs font-bold text-gray-800 dark:text-gray-200 cursor-pointer"
                  >
                    Free Trial Preview (Publicly accessible)
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-gray-500">Status:</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as any })
                    }
                    className="px-3 py-1.5 text-xs font-bold rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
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
                  {saving ? "Saving…" : editingId ? "Update Lesson" : "Save Lesson"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
