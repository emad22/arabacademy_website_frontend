"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Course {
  id: number;
  title: string;
  slug: string;
  category: string;
  level: string;
  price: number;
  currency: string;
  duration_weeks: number;
  total_hours: number;
  thumbnail_url?: string;
  description?: string;
  status: "published" | "draft" | "archived";
  is_featured: boolean;
  order: number;
  lessons_count?: number;
  scorm_package_path?: string | null;
  launch_path?: string | null;
  scorm_version?: string | null;
  created_at: string;
}

interface CourseFormState {
  title: string;
  slug: string;
  category: string;
  level: string;
  price: number;
  currency: string;
  duration_weeks: number;
  total_hours: number;
  thumbnail_url: string;
  description: string;
  status: "published" | "draft" | "archived";
  is_featured: boolean;
  order: number;
}

const emptyForm: CourseFormState = {
  title: "",
  slug: "",
  category: "Modern Standard Arabic",
  level: "Beginner",
  price: 99,
  currency: "USD",
  duration_weeks: 8,
  total_hours: 30,
  thumbnail_url: "",
  description: "",
  status: "published",
  is_featured: false,
  order: 0,
};

const CATEGORIES = [
  "Modern Standard Arabic",
  "Egyptian Colloquial",
  "Arabic for Kids & Teens",
  "Quranic & Islamic Arabic",
  "Business Arabic",
  "Grammar & Syntax",
];

const LEVELS = ["All Levels", "Beginner", "Intermediate", "Advanced"];

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CourseFormState>(emptyForm);

  // SCORM Package Management States
  const [scormModalCourse, setScormModalCourse] = useState<Course | null>(null);
  const [scormFile, setScormFile] = useState<File | null>(null);
  const [uploadingScorm, setUploadingScorm] = useState(false);
  const [deletingScorm, setDeletingScorm] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/courses`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setCourses(json.data || []);
        }
      }
    } catch {
      showToast("Network error loading courses", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        search === "" ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(search.toLowerCase()));

      const matchCategory =
        selectedCategory === "all" || c.category === selectedCategory;

      const matchLevel = selectedLevel === "all" || c.level === selectedLevel;

      const matchStatus = selectedStatus === "all" || c.status === selectedStatus;

      return matchSearch && matchCategory && matchLevel && matchStatus;
    });
  }, [courses, search, selectedCategory, selectedLevel, selectedStatus]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      order: courses.length > 0 ? Math.max(...courses.map((c) => c.order)) + 1 : 1,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (c: Course) => {
    setEditingId(c.id);
    setForm({
      title: c.title,
      slug: c.slug,
      category: c.category || "Modern Standard Arabic",
      level: c.level || "Beginner",
      price: c.price || 0,
      currency: c.currency || "USD",
      duration_weeks: c.duration_weeks || 8,
      total_hours: c.total_hours || 30,
      thumbnail_url: c.thumbnail_url || "",
      description: c.description || "",
      status: c.status || "published",
      is_featured: c.is_featured || false,
      order: c.order || 0,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast("Course title is required.", "error");
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId
        ? `${API_URL}/api/v1/cms/courses/${editingId}`
        : `${API_URL}/api/v1/cms/courses`;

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
        showToast(editingId ? "Course updated successfully!" : "Course created successfully!");
        setShowModal(false);
        fetchCourses();
      } else {
        showToast(json.message || "Operation failed", "error");
      }
    } catch {
      showToast("Error saving course", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (c: Course) => {
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/courses/${c.id}/toggle-featured`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setCourses((prev) =>
          prev.map((item) =>
            item.id === c.id ? { ...item, is_featured: !item.is_featured } : item
          )
        );
        showToast(`Course is ${!c.is_featured ? "Featured" : "Unfeatured"}`);
      }
    } catch {
      showToast("Failed to toggle featured status", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this course and all its lessons?")) return;

    setDeletingId(id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/courses/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        setCourses((prev) => prev.filter((item) => item.id !== id));
        showToast("Course deleted successfully.");
      } else {
        showToast(json.message || "Failed to delete", "error");
      }
    } catch {
      showToast("Error deleting course", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleUploadScorm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scormFile || !scormModalCourse) {
      showToast("يرجى اختيار ملف SCORM (.zip)", "error");
      return;
    }

    setUploadingScorm(true);
    try {
      const token = localStorage.getItem("aa_token");
      const formData = new FormData();
      formData.append("scorm_file", scormFile);

      const res = await fetch(`${API_URL}/api/v1/cms/courses/${scormModalCourse.id}/scorm-package`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: formData,
      });

      const json = await res.json();
      if (json.success) {
        showToast(json.message || "تم رفع وفك حزمة SCORM بنجاح!");
        setScormFile(null);
        setScormModalCourse(null);
        fetchCourses();
      } else {
        showToast(json.message || "فشل رفع الملف", "error");
      }
    } catch {
      showToast("حدث خطأ أثناء رفع ومعالجة حزمة SCORM", "error");
    } finally {
      setUploadingScorm(false);
    }
  };

  const handleDeleteScorm = async (courseId: number) => {
    if (!confirm("هل أنت متأكد من حذف حزمة SCORM لهذا الكورس؟")) return;

    setDeletingScorm(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/courses/${courseId}/scorm-package`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      const json = await res.json();
      if (json.success) {
        showToast("تم حذف حزمة SCORM بنجاح.");
        setScormModalCourse(null);
        fetchCourses();
      } else {
        showToast(json.message || "فشل الحذف", "error");
      }
    } catch {
      showToast("خطأ أثناء حذف حزمة SCORM", "error");
    } finally {
      setDeletingScorm(false);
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
            <span>Learning Management</span>
            <span>/</span>
            <span>Courses Catalog</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mt-1">
            Courses Management
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Create, price, and organize Arabic language courses, modules, and learning outcomes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/lessons"
            className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 font-bold text-sm shadow-xs transition"
          >
            📖 All Lessons
          </Link>
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition active:scale-95"
          >
            <span className="text-base font-bold">+</span>
            <span>Create Course</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search courses by title or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition"
          />
          <span className="absolute left-3.5 top-3 text-gray-400">🔍</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">All Levels</option>
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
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
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-gray-400">Loading courses catalog…</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 border border-gray-100 dark:border-gray-800 text-center">
          <div className="text-5xl mb-4">📚</div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
            No courses found
          </h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
            {search || selectedCategory !== "all" || selectedLevel !== "all"
              ? "No courses match your filter criteria."
              : "Start by creating your first course (e.g. Modern Standard Arabic Level 1)."}
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition"
          >
            + Create Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCourses.map((c) => (
            <div
              key={c.id}
              className={`bg-white dark:bg-gray-900 rounded-3xl border overflow-hidden flex flex-col justify-between transition shadow-xs ${
                c.status === "published"
                  ? "border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-900/50"
                  : "border-dashed border-gray-300 dark:border-gray-700 opacity-80"
              }`}
            >
              <div>
                {/* Thumbnail Header */}
                <div className="relative h-44 bg-gradient-to-br from-brand-900 to-brand-700 flex items-center justify-center overflow-hidden">
                  {c.thumbnail_url ? (
                    <img
                      src={c.thumbnail_url}
                      alt={c.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4 text-white">
                      <span className="text-4xl block mb-1">📖</span>
                      <span className="text-xs font-bold uppercase tracking-wider text-brand-200">
                        {c.category}
                      </span>
                    </div>
                  )}

                  {/* Level & Featured Badges */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-[10px] font-bold text-white uppercase">
                      {c.level}
                    </span>
                    <button
                      onClick={() => handleToggleFeatured(c)}
                      title={c.is_featured ? "Featured Course" : "Make Featured"}
                      className={`px-2 py-1 rounded-lg backdrop-blur-xs text-xs font-bold transition ${
                        c.is_featured
                          ? "bg-amber-400 text-amber-950"
                          : "bg-black/40 text-gray-300 hover:bg-black/70"
                      }`}
                    >
                      {c.is_featured ? "★ Featured" : "☆ Feature"}
                    </button>
                  </div>

                  {/* Price Tag */}
                  <div className="absolute bottom-3 right-3 px-3 py-1 rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xs text-xs font-black text-brand-700 dark:text-brand-300 shadow-sm">
                    {c.price > 0 ? `${c.currency || "$"}${c.price}` : "Free"}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-gray-400">
                    <span>{c.duration_weeks} Weeks · {c.total_hours} Hours</span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        c.status === "published"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-gray-900 dark:text-white line-clamp-1">
                    {c.title}
                  </h3>

                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                    {c.description || "No description provided."}
                  </p>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/lessons?course_id=${c.id}`}
                    className="text-xs font-bold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                  >
                    <span>📝 {c.lessons_count ?? 0}</span>
                  </Link>

                  <button
                    onClick={() => {
                      setScormModalCourse(c);
                      setScormFile(null);
                    }}
                    className={`text-xs font-bold inline-flex items-center gap-1 px-2.5 py-1 rounded-xl transition ${
                      c.scorm_package_path
                        ? "bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                    }`}
                    title={c.scorm_package_path ? `حزمة SCORM مرفوعة: ${c.launch_path}` : "رفع حزمة SCORM"}
                  >
                    <span>📦</span>
                    <span>{c.scorm_package_path ? `SCORM ${c.scorm_version || "1.2"}` : "رفع SCORM"}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(c)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-white dark:hover:bg-gray-700 text-xs transition"
                    title="Edit Course"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    disabled={deletingId === c.id}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-white dark:hover:bg-gray-700 text-xs transition"
                    title="Delete Course"
                  >
                    {deletingId === c.id ? "…" : "🗑️"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {editingId ? "Edit Course" : "Create New Course"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Course Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Modern Standard Arabic — Level 1 Beginner"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Category & Level */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Target Level
                  </label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Price & Currency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Duration & Hours
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Weeks"
                      value={form.duration_weeks}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          duration_weeks: parseInt(e.target.value) || 1,
                        })
                      }
                      className="w-1/2 px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    <input
                      type="number"
                      placeholder="Total Hours"
                      value={form.total_hours}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          total_hours: parseInt(e.target.value) || 1,
                        })
                      }
                      className="w-1/2 px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Thumbnail URL */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Course Thumbnail Image URL
                </label>
                <input
                  type="url"
                  placeholder="https://... or choose from media library"
                  value={form.thumbnail_url}
                  onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
                  className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Summary of what the student will achieve in this course…"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {/* Status & Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 dark:text-gray-300 mb-1.5">
                    Publication Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as any })
                    }
                    className="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 self-end pb-2">
                  <input
                    type="checkbox"
                    id="course_is_featured"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm({ ...form, is_featured: e.target.checked })
                    }
                    className="w-4 h-4 text-brand-600 rounded-sm focus:ring-brand-500"
                  />
                  <label
                    htmlFor="course_is_featured"
                    className="text-xs font-bold text-gray-800 dark:text-gray-200 cursor-pointer"
                  >
                    Feature on Homepage Carousel
                  </label>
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
                  {saving ? "Saving…" : editingId ? "Update Course" : "Save & Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCORM Upload & Package Management Modal */}
      {scormModalCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-xl p-6 sm:p-8 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-2xl bg-brand-50 text-brand-700 text-xl">📦</span>
                <div>
                  <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
                    إدارة حزمة SCORM التفاعلية
                  </h2>
                  <p className="text-xs text-gray-500 line-clamp-1">{scormModalCourse.title}</p>
                </div>
              </div>
              <button
                onClick={() => setScormModalCourse(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Current Package Status */}
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">حالة الحزمة الحالية:</span>
                {scormModalCourse.scorm_package_path ? (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 font-bold text-[11px]">
                    ✓ مرفوعة ومفكوكة بنجاح
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 font-bold text-[11px]">
                    لم يتم رفع حزمة بعد
                  </span>
                )}
              </div>

              {scormModalCourse.scorm_package_path && (
                <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1 pt-1 border-t border-gray-200/50 dark:border-gray-700/50">
                  <div className="flex justify-between">
                    <span>إصدار سكورم:</span>
                    <span className="font-mono font-bold text-brand-600">SCORM {scormModalCourse.scorm_version || "1.2"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ملف التشغيل التلقائي:</span>
                    <span className="font-mono font-bold text-gray-800 dark:text-gray-200">{scormModalCourse.launch_path || "story.html"}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Upload Form */}
            <form onSubmit={handleUploadScorm} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  اختر ملف حزمة SCORM مضغوط (.zip):
                </label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-6 text-center hover:border-brand-500 transition cursor-pointer relative bg-white dark:bg-gray-900">
                  <input
                    type="file"
                    accept=".zip"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setScormFile(e.target.files[0]);
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="space-y-2">
                    <span className="text-3xl block">📁</span>
                    {scormFile ? (
                      <p className="text-sm font-bold text-brand-600 dark:text-brand-400">
                        {scormFile.name} ({(scormFile.size / (1024 * 1024)).toFixed(1)} MB)
                      </p>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                          اضغط لاختيار ملف ZIP الصادر من Articulate Storyline
                        </p>
                        <p className="text-[11px] text-gray-400">
                          يدعم حزم SCORM 1.2 و SCORM 2004 حتى 500 ميجابايت
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                {scormModalCourse.scorm_package_path ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteScorm(scormModalCourse.id)}
                    disabled={deletingScorm}
                    className="px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition"
                  >
                    {deletingScorm ? "جاري الحذف..." : "🗑️ حذف الحزمة الحالية"}
                  </button>
                ) : <span />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setScormModalCourse(null)}
                    className="px-4 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 transition"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={!scormFile || uploadingScorm}
                    className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-2"
                  >
                    {uploadingScorm ? (
                      <>
                        <span className="animate-spin text-sm">⏳</span>
                        <span>جاري الرفع وفك الضغط...</span>
                      </>
                    ) : (
                      <span>رفع وفك الحزمة تلقائياً ←</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
