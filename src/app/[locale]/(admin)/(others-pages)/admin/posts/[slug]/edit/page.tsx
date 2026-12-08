"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SummernoteEditor from "@/components/form/SummernoteEditor";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default function EditPostPage({ params }: PageProps) {
  const { slug: postSlug } = use(params);
  const router = useRouter();

  // Basic Information
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [authorName, setAuthorName] = useState("");
  const [publishedAt, setPublishedAt] = useState("");

  // Cover Image
  const [featuredImage, setFeaturedImage] = useState("");

  // SEO Information
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [schemaMarkup, setSchemaMarkup] = useState("");

  // Status & Settings
  const [status, setStatus] = useState<"published" | "draft" | "archived">("published");
  const [sortOrder, setSortOrder] = useState<number>(0);
  const [showOnHomepage, setShowOnHomepage] = useState<boolean>(false);

  // Categories & UI States
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Load post and categories
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const token = localStorage.getItem("aa_token");

        // Categories
        const catRes = await fetch(`${API_URL}/api/v1/cms/post-categories`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        const catJson = await catRes.json();
        if (catJson.success && Array.isArray(catJson.data)) {
          setCategories(catJson.data);
        }

        // Post data
        const postRes = await fetch(`${API_URL}/api/v1/cms/posts/${postSlug}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });
        const postJson = await postRes.json();

        if (isMounted && postJson.success && postJson.data) {
          const p = postJson.data;
          setTitle(p.title || "");
          setSlug(p.slug || "");
          setExcerpt(p.excerpt || "");
          setContent(p.content || "");
          setFeaturedImage(p.featured_image || "");
          setCategoryId(p.category_id || p.category?.id || "");
          setAuthorName(p.author_name || p.author?.name || "Arab Academy");
          setStatus(p.status === "draft" ? "draft" : "published");
          setSeoTitle(p.seo_title || "");
          setSeoDescription(p.seo_description || "");
          setMetaKeywords(p.meta_keywords || "");
          setCanonicalUrl(p.canonical_url || "");
          setSchemaMarkup(p.schema_markup || "");
          setSortOrder(p.sort_order || 0);
          setShowOnHomepage(Boolean(p.show_on_homepage));

          if (p.published_at) {
            const date = new Date(p.published_at);
            const isoStr = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16);
            setPublishedAt(isoStr);
          }
        }
      } catch (err) {
        console.error("Failed to load post:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [postSlug]);

  const handleGenerateSlug = () => {
    const generated = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(generated);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setFeaturedImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!title.trim()) {
      setError("Blog title is required.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem("aa_token");
      const res = await fetch(`${API_URL}/api/v1/cms/posts/${postSlug}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || undefined,
          excerpt: excerpt.trim() || undefined,
          content: content || "",
          featured_image: featuredImage.trim() || undefined,
          category_id: categoryId || undefined,
          author_name: authorName.trim() || undefined,
          status: status,
          published_at: publishedAt ? new Date(publishedAt).toISOString() : undefined,
          seo_title: seoTitle.trim() || undefined,
          seo_description: seoDescription.trim() || undefined,
          meta_keywords: metaKeywords.trim() || undefined,
          canonical_url: canonicalUrl.trim() || undefined,
          schema_markup: schemaMarkup.trim() || undefined,
          sort_order: sortOrder,
          show_on_homepage: showOnHomepage,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update blog");
      }

      setSuccessMsg("Blog post updated successfully!");
      setTimeout(() => {
        router.push("/admin/posts");
      }, 700);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred");
      }
    } finally {
      setSaving(false);
    }
  };

  const currentCategorySlug = categories.find((c) => c.id === categoryId)?.slug || "arabic";
  const previewUrl = `/blog/${slug || postSlug}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-28 text-gray-500">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mr-3"></div>
        Loading blog details...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 text-xs text-gray-400">
            <Link
              href="/admin/posts"
              className="text-gray-500 hover:text-brand-500 transition-colors font-medium"
            >
              Blogs
            </Link>
            <span>/</span>
            <span className="text-gray-400">Edit</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span>✏️</span> Edit Blog
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={previewUrl}
            target="_blank"
            className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 transition flex items-center gap-1.5"
          >
            <span>↗</span> Live Preview
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>✓</span> {saving ? "Updating..." : "Update Blog"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-medium">
          {successMsg}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────
          CARD 1: Basic Information
         ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
        {/* Card Header with Arab Academy Brand Accent */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 border-l-4 border-l-brand-500">
          <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
            ℹ️
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Basic Information
            </h2>
            <p className="text-xs text-gray-400">
              Title, slug, summary, content, category, and author details.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Master Arabic Alphabet in 14 Days"
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          {/* Slug with Generate Button & URL Preview */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Slug
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="article-slug"
                className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleGenerateSlug}
                className="px-5 py-2.5 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition"
              >
                Generate
              </button>
            </div>

            {/* Full URL Preview Box */}
            <div className="mt-2.5 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/60 text-xs">
              <span className="text-gray-400 font-medium">Full URL Preview: </span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-600 dark:text-brand-400 font-mono underline hover:text-brand-700 inline-flex items-center gap-1"
              >
                https://arabacademy.com/blog/{currentCategorySlug}/{slug || "article-slug"} <span>↗</span>
              </a>
              <p className="text-[11px] text-gray-400 mt-1">
                Leave empty to auto-generate from title, or enter custom slug
              </p>
            </div>
          </div>

          {/* Short Description */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Short Description
            </label>
            <textarea
              rows={3}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Brief summary displayed on social shares and card overviews..."
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          {/* Description (Summernote Editor) */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Description <span className="text-red-500">*</span>
            </label>
            <SummernoteEditor
              value={content}
              onChange={(newContent) => setContent(newContent)}
              placeholder="Write the full article content here with formatting, headings, and images..."
              height={450}
            />
          </div>

          {/* Grid: Category / Author / Published At */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                Blog Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              >
                <option value="">Select Category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                Author
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Dr. Ahmed Mostafa"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                Published At
              </label>
              <input
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          CARD 2: Cover Image
         ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
        {/* Card Header with Arab Academy Brand Accent */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 border-l-4 border-l-brand-500">
          <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
            🖼️
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Cover Image
            </h2>
            <p className="text-xs text-gray-400">
              High-resolution thumbnail displayed on the blog card and hero banner.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Current Cover Image Preview */}
          {featuredImage ? (
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-2">
                Current Cover Image
              </label>
              <div className="relative max-w-md aspect-[16/9] rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-xs bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredImage}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          ) : null}

          {/* Change Cover Image */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Change Cover Image
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="block w-full text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-brand-950 dark:file:text-brand-300"
              />
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              Recommended size: 1200x600px. Max size: 5MB
            </p>
          </div>

          {/* Or Image URL */}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Or Image URL
            </label>
            <input
              type="text"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="https://images.unsplash.com/photo-..."
              className="w-full px-4 py-2 text-xs rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          CARD 3: SEO Information
         ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
        {/* Card Header with Arab Academy Brand Accent */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 border-l-4 border-l-brand-500">
          <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
            🔍
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              SEO Information
            </h2>
            <p className="text-xs text-gray-400">
              Search engine meta tags, canonical URL, and structured schema markup.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Meta Title */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Meta Title
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="e.g. Master Arabic Alphabet Fast | Arab Academy"
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Recommended: 50-60 characters ({seoTitle.length} characters)
            </p>
          </div>

          {/* Meta Description */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Meta Description
            </label>
            <textarea
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Clear summary for Google search snippet..."
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Recommended: 150-160 characters ({seoDescription.length} characters)
            </p>
          </div>

          {/* Meta Keywords */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Meta Keywords
            </label>
            <input
              type="text"
              value={metaKeywords}
              onChange={(e) => setMetaKeywords(e.target.value)}
              placeholder="arabic, alphabet, learn arabic, phonetics, cairo"
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Separate keywords with commas
            </p>
          </div>

          {/* Canonical URL */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Canonical URL
            </label>
            <input
              type="text"
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder="https://arabacademy.com/blog/how-to-learn-arabic-alphabet-fast"
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-mono text-xs"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Leave empty to auto-generate from blog post URL. Use for duplicate content prevention.
            </p>
          </div>

          {/* Schema Markup (JSON-LD) */}
          <div>
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
              Schema Markup (JSON-LD)
            </label>
            <textarea
              rows={4}
              value={schemaMarkup}
              onChange={(e) => setSchemaMarkup(e.target.value)}
              placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "${title || "Article Title"}",\n  "author": {"@type": "Person", "name": "${authorName || "Arab Academy"}"}\n}`}
              className="w-full px-4 py-2.5 text-xs font-mono rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Optional: Add structured data markup for better SEO. Must be valid JSON-LD format.
            </p>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          CARD 4: Status & Settings
         ───────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden">
        {/* Card Header with Arab Academy Brand Accent */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 border-l-4 border-l-brand-500">
          <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
            ⚙️
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Status &amp; Settings
            </h2>
            <p className="text-xs text-gray-400">
              Publication visibility, sorting order, and homepage display settings.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                Status <span className="text-red-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "published" | "draft" | "archived")}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              >
                <option value="published">Active (Published on site)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200 mb-1.5">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800/80 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showOnHomepage}
                onChange={(e) => setShowOnHomepage(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                Show on Homepage
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          BOTTOM ACTIONS BAR
         ───────────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <Link
          href="/admin/posts"
          className="px-6 py-2.5 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 transition"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="px-8 py-2.5 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-sm transition disabled:opacity-50 flex items-center gap-1.5"
        >
          <span>✓</span> {saving ? "Updating..." : "Update Blog"}
        </button>
      </div>
    </form>
  );
}
