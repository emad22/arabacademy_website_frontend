"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featured_image?: string;
  published_at?: string;
  views_count: number;
  comments_count?: number;
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  author?: {
    id: number;
    name: string;
    avatar?: string;
  };
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

export default function BlogArchiveClient({
  initialPosts,
  categories,
  initialCategory,
}: {
  initialPosts: Post[];
  categories: Category[];
  initialCategory?: string;
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");

  const filteredPosts = useMemo(() => {
    return initialPosts.filter((post) => {
      // Category filter
      if (selectedCategory !== "all") {
        if (!post.category) return false;
        if (
          post.category.slug !== selectedCategory &&
          String(post.category.id) !== selectedCategory
        ) {
          return false;
        }
      }

      // Search filter
      if (search.trim()) {
        const query = search.toLowerCase().trim();
        const titleMatch = post.title.toLowerCase().includes(query);
        const excerptMatch = post.excerpt?.toLowerCase().includes(query) ?? false;
        const catMatch = post.category?.name.toLowerCase().includes(query) ?? false;
        if (!titleMatch && !excerptMatch && !catMatch) {
          return false;
        }
      }

      return true;
    });
  }, [initialPosts, selectedCategory, search]);

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("all");
  };

  return (
    <div className="space-y-10">
      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-base">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, topic, or keyword…"
            className="w-full pl-11 pr-10 py-3 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-400 focus:bg-white transition"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs bg-gray-200 rounded-full w-5 h-5 flex items-center justify-center transition"
            >
              ✕
            </button>
          )}
        </div>

        {/* Categories Pills */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              selectedCategory === "all"
                ? "bg-brand-600 text-white shadow-xs"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Topics ({initialPosts.length})
          </button>
          {categories.map((cat) => {
            const count = initialPosts.filter((p) => p.category?.id === cat.id).length;
            const isSelected = selectedCategory === cat.slug || selectedCategory === String(cat.id);
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(isSelected ? "all" : cat.slug)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-brand-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <span>{cat.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? "bg-white/20 text-white" : "bg-gray-200 text-gray-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header Info */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <p>
          Showing <span className="font-bold text-gray-900">{filteredPosts.length}</span>{" "}
          of {initialPosts.length} article{initialPosts.length !== 1 ? "s" : ""}
          {selectedCategory !== "all" && (
            <span>
              {" "}in{" "}
              <strong className="text-brand-600">
                {categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory}
              </strong>
            </span>
          )}
          {search && (
            <span>
              {" "}matching &ldquo;<strong>{search}</strong>&rdquo;
            </span>
          )}
        </p>

        {(search || selectedCategory !== "all") && (
          <button
            onClick={clearFilters}
            className="text-brand-600 font-semibold hover:underline"
          >
            Clear filters ✕
          </button>
        )}
      </div>

      {/* Grid of Articles */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center max-w-md mx-auto border border-gray-100 shadow-sm space-y-4">
          <span className="text-5xl block">🔍</span>
          <h3 className="text-xl font-bold text-gray-900">No matching articles found</h3>
          <p className="text-gray-500 text-xs leading-relaxed">
            We couldn&apos;t find any articles matching your search criteria. Try a different search term or clear your filters.
          </p>
          <button
            onClick={clearFilters}
            className="px-5 py-2 bg-brand-600 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-brand-700 transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPosts.map((post) => {
            const formattedDate = post.published_at
              ? new Date(post.published_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Recent";

            // Estimated read time based on excerpt/content word count
            const words = ((post.content || "") + " " + (post.excerpt || "")).split(/\s+/).length;
            const readTime = Math.max(2, Math.ceil(words / 180));

            return (
              <article
                key={post.id}
                className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col group"
              >
                {/* Thumbnail */}
                <Link href={`/blog/${post.slug}`} className="block relative aspect-[16/10] overflow-hidden bg-gray-100">
                  {post.featured_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.featured_image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-brand-800 to-brand-600 flex items-center justify-center text-white text-4xl group-hover:scale-105 transition duration-500">
                      📖
                    </div>
                  )}
                  {post.category && (
                    <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 backdrop-blur-md text-brand-800 text-xs font-bold rounded-full shadow-xs">
                      {post.category.name}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 px-2.5 py-0.5 bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold rounded-full">
                    ⏱️ {readTime} min read
                  </span>
                </Link>

                {/* Body */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{formattedDate}</span>
                      <span>•</span>
                      <span>{post.views_count} views</span>
                      {post.comments_count !== undefined && post.comments_count > 0 && (
                        <>
                          <span>•</span>
                          <span>💬 {post.comments_count}</span>
                        </>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 group-hover:text-brand-600 transition-colors line-clamp-2 leading-snug">
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h2>
                    {post.excerpt && (
                      <p className="text-gray-600 text-sm line-clamp-3 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>

                  {/* Author & Footer */}
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs uppercase overflow-hidden shrink-0">
                        {post.author?.name ? post.author.name.charAt(0) : "A"}
                      </div>
                      <span className="text-xs font-semibold text-gray-700 truncate max-w-[120px]">
                        {post.author?.name || "Arab Academy"}
                      </span>
                    </div>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="text-xs font-bold text-brand-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1 shrink-0"
                    >
                      Read Post →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
