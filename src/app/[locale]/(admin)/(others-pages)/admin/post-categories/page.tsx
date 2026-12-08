"use client";

import { useEffect, useState, useCallback } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  posts_count?: number;
  created_at?: string;
}

interface FormState {
  name: string;
  slug: string;
  description: string;
  image: string;
}

const emptyForm: FormState = { name: "", slug: "", description: "", image: "" };

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function PostCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/post-categories`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success) setCategories(json.data);
    } catch {
      /* network error */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleNameChange = (name: string) => {
    setForm((f) => ({ ...f, name, slug: editingId ? f.slug : slugify(name) }));
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      image: cat.image || "",
    });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("aa_token");
      const url = editingId
        ? `${API_URL}/api/v1/cms/post-categories/${editingId}`
        : `${API_URL}/api/v1/cms/post-categories`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          slug: form.slug.trim() || slugify(form.name),
          description: form.description.trim(),
          image: form.image.trim(),
        }),
      });
      const json = await res.json();
      if (json.success) {
        showToast(editingId ? "Category updated!" : "Category created!");
        closeForm();
        fetchCategories();
      } else {
        const errs = json.errors ? Object.values(json.errors).flat().join(" ") : json.message;
        showToast(errs || "Failed to save category.", "error");
      }
    } catch {
      showToast("Network error.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!confirm(`Delete category "${cat.name}"? Posts in this category will become uncategorized.`)) return;
    setDeletingId(cat.id);
    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/post-categories/${cat.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      const json = await res.json();
      if (json.success) {
        showToast("Category deleted.");
        setCategories((prev) => prev.filter((c) => c.id !== cat.id));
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
            Blog Organization
          </span>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Post Categories
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {categories.length} categor{categories.length !== 1 ? "ies" : "y"} total
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition-colors"
        >
          <span className="text-base">＋</span>
          New Category
        </button>
      </div>

      {/* Two-column layout: Form | List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Slide-in Form Panel */}
        {showForm && (
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
              {/* Form header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-brand-50/50 dark:bg-brand-900/10">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {editingId ? "Edit Category" : "Add New Category"}
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {editingId ? "Update category details" : "Create a new blog category"}
                  </p>
                </div>
                <button
                  onClick={closeForm}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Category Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Arabic Grammar"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    URL Slug
                  </label>
                  <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-brand-300 bg-white dark:bg-gray-800">
                    <span className="px-3 py-2.5 text-xs text-gray-400 bg-gray-50 dark:bg-gray-700 border-r border-gray-200 dark:border-gray-600 select-none">
                      /blog/category/
                    </span>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                      placeholder="arabic-grammar"
                      className="flex-1 px-3 py-2.5 text-sm bg-transparent focus:outline-none dark:text-white font-mono"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Brief description of this category…"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white resize-none"
                  />
                </div>

                {/* Image URL */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    placeholder="https://…"
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-300 dark:bg-gray-800 dark:text-white"
                  />
                  {form.image && (
                    <div className="mt-2 w-full h-24 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-700 bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={form.image} alt="preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-60 rounded-xl transition-colors"
                  >
                    {saving ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                    ) : (
                      <>{editingId ? "💾 Update Category" : "✓ Create Category"}</>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Categories Grid */}
        <div className={showForm ? "lg:col-span-8" : "lg:col-span-12"}>
          {loading ? (
            <div className="flex items-center justify-center py-20 text-gray-400">
              <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mr-3" />
              Loading categories…
            </div>
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-gray-400 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700">
              <span className="text-5xl mb-3">🗂️</span>
              <p className="font-medium text-gray-500 mb-1">No categories yet</p>
              <p className="text-sm text-gray-400 mb-4">Create your first category to organize your blog posts.</p>
              <button
                onClick={openCreate}
                className="px-4 py-2 text-sm font-bold text-brand-600 hover:text-brand-700 border border-brand-200 hover:border-brand-400 rounded-xl transition"
              >
                + Create First Category
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={`group bg-white dark:bg-gray-900 rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all duration-200
                    ${editingId === cat.id ? "border-brand-400 ring-2 ring-brand-200" : "border-gray-200 dark:border-gray-700"}`}
                >
                  {/* Cover Image or Gradient */}
                  <div className="relative h-24 overflow-hidden">
                    {cat.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center text-white text-3xl">
                        🗂️
                      </div>
                    )}
                    {/* Badge */}
                    <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/50 backdrop-blur-sm text-white text-xs rounded-full font-semibold">
                      {cat.posts_count ?? 0} posts
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 dark:text-white text-sm leading-tight">
                      {cat.name}
                    </h3>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">/{cat.slug}</p>
                    {cat.description && (
                      <p className="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-4">
                      <button
                        onClick={() => openEdit(cat)}
                        className="flex-1 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 rounded-lg transition"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDelete(cat)}
                        disabled={deletingId === cat.id}
                        className="flex-1 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition disabled:opacity-40"
                      >
                        {deletingId === cat.id ? "…" : "🗑️ Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
