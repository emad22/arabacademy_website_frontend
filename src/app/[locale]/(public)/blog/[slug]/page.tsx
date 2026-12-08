import Link from "next/link";
import { sanitizeHtml } from "@/lib/sanitize";
import { notFound } from "next/navigation";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import PostCommentsSection from "@/components/blog/PostCommentsSection";
import type { Metadata } from "next";
import { cache } from "react";

interface Props {
  params: Promise<{ slug: string; locale: string }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featured_image?: string;
  published_at?: string;
  author_name?: string;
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

const getPost = cache(async (slug: string): Promise<Post | null> => {
  try {
    const res = await fetch(`${API_URL}/api/v1/public/posts/${slug}`, {
      next: { revalidate: 300, tags: ["posts", `post:${slug}`] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch {
    return null;
  }
});

async function getRecentPosts(currentSlug: string): Promise<Post[]> {
  try {
    const res = await fetch(`${API_URL}/api/v1/public/posts?per_page=6`, {
      next: { revalidate: 300, tags: ["posts"] },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      return json.data.filter((p: Post) => p.slug !== currentSlug).slice(0, 4);
    }
    return [];
  } catch {
    return [];
  }
}

async function getRelatedPosts(slug: string): Promise<Post[]> {
  try {
    const res = await fetch(`${API_URL}/api/v1/public/posts/${slug}/related`, {
      next: { revalidate: 300, tags: ["posts", `post:${slug}`] },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    return { title: "Article Not Found | Arab Academy" };
  }

  return {
    title: `${post.title} | Arab Academy`,
    description: post.excerpt || "Learn Arabic online with native certified teachers at Arab Academy.",
    openGraph: {
      title: post.title,
      description: post.excerpt || "",
      images: post.featured_image ? [post.featured_image] : [],
    },
  };
}

export default async function BlogPostDetailPage({ params }: Props) {
  const { slug } = await params;

  const [post, recentPosts, relatedPosts] = await Promise.all([
    getPost(slug),
    getRecentPosts(slug),
    getRelatedPosts(slug),
  ]);

  if (!post) {
    notFound();
  }

  const categoryName = post.category?.name || "Arabic Studies";
  const authorName = post.author_name || post.author?.name || "Dr. Ahmed Mostafa";

  const formattedDate = post.published_at
    ? new Date(post.published_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Recently Published";

  return (
    <div className="min-h-screen bg-gray-50/40 flex flex-col font-sans text-gray-900 selection:bg-brand-500 selection:text-white">
      <PublicHeader />

      {/* Main Container - 2 Columns Layout exactly like reference */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: "Blog", href: "/blog" },
            ...(post.category ? [{ label: post.category.name, href: `/blog?category=${post.category.slug}` }] : []),
            { label: post.title },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
          
          {/* ─────────────────────────────────────────────────────────────
              LEFT COLUMN: Main Article (8 cols / ~68%)
             ───────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-8 space-y-8">
            <article className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
              
              {/* Featured Hero Banner Image */}
              {post.featured_image ? (
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden shadow-xs bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.featured_image}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-full aspect-[21/9] rounded-2xl bg-gradient-to-tr from-brand-900 to-brand-700 flex items-center justify-center text-white text-5xl shadow-xs">
                  📖
                </div>
              )}

              {/* Article Title */}
              <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-950 tracking-tight leading-snug pt-2">
                {post.title}
              </h1>

              {/* Meta Line with Icons */}
              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-500 border-b border-gray-100 pb-6">
                <div className="flex items-center gap-2">
                  <span className="text-brand-600">🕒</span>
                  <span>{formattedDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-brand-600">📁</span>
                  <Link href={`/blog?category=${post.category?.slug || ""}`} className="font-semibold text-gray-800 hover:text-brand-600 transition">
                    {categoryName}
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-brand-600">👤</span>
                  <span className="font-semibold text-gray-800">{authorName}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-400">
                  <span>👁️</span>
                  <span>{post.views_count} views</span>
                </div>
              </div>

              {/* Excerpt Lead if available */}
              {post.excerpt && (
                <p className="text-lg text-gray-700 font-light leading-relaxed italic border-l-4 border-brand-500 pl-4 py-1 bg-brand-50/30 rounded-r-xl">
                  {post.excerpt}
                </p>
              )}

              {/* Summernote Article Body Typography */}
              <div
                className="prose prose-lg max-w-none text-gray-800 leading-[1.85] font-normal pt-2
                  [&>h1]:text-2xl [&>h1]:sm:text-3xl [&>h1]:font-black [&>h1]:text-gray-950 [&>h1]:mt-10 [&>h1]:mb-4
                  [&>h2]:text-xl [&>h2]:sm:text-2xl [&>h2]:font-bold [&>h2]:text-gray-900 [&>h2]:mt-8 [&>h2]:mb-3
                  [&>h3]:text-lg [&>h3]:sm:text-xl [&>h3]:font-bold [&>h3]:text-gray-900 [&>h3]:mt-6 [&>h3]:mb-2
                  [&>p]:mb-6 [&>p]:text-[17px] [&>p]:text-gray-700
                  [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-6 [&>ul>li]:mb-2
                  [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-6 [&>ol>li]:mb-2
                  [&>blockquote]:border-l-4 [&>blockquote]:border-brand-500 [&>blockquote]:bg-brand-50/40 [&>blockquote]:p-4 [&>blockquote]:rounded-r-xl [&>blockquote]:italic [&>blockquote]:text-gray-800 [&>blockquote]:my-6
                  [&>img]:rounded-2xl [&>img]:my-6 [&>img]:shadow-sm [&>img]:w-full
                  [&>table]:w-full [&>table]:border-collapse [&>table]:my-6 [&>table]:rounded-xl [&>table]:overflow-hidden [&>table]:border [&>table]:border-gray-200
                  [&>table_th]:border [&>table_th]:border-gray-200 [&>table_th]:bg-gray-50 [&>table_th]:p-3 [&>table_th]:text-left [&>table_th]:font-bold
                  [&>table_td]:border [&>table_td]:border-gray-200 [&>table_td]:p-3
                  [&>a]:text-brand-600 [&>a]:underline hover:[&>a]:text-brand-700"
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(
                    post.content || "<p>No content has been added to this article yet.</p>"
                  ),
                }}
              />

              {/* Share Article Row */}
              <div className="pt-8 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Share this article:
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${post.title} - https://arabacademy.com/blog/${post.slug}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition flex items-center gap-1.5"
                  >
                    <span>💬</span> WhatsApp
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(`https://arabacademy.com/blog/${post.slug}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold hover:bg-sky-100 transition flex items-center gap-1.5"
                  >
                    <span>🐦</span> X / Twitter
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://arabacademy.com/blog/${post.slug}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition flex items-center gap-1.5"
                  >
                    <span>📘</span> Facebook
                  </a>
                </div>
              </div>
            </article>

            {/* Related Articles Section */}
            {relatedPosts.length > 0 && (
              <section className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">📚</span>
                    <h3 className="text-xl font-bold text-gray-900">Related Articles</h3>
                  </div>
                  {post.category && (
                    <Link
                      href={`/blog?category=${post.category.slug}`}
                      className="text-xs font-bold text-brand-600 hover:text-brand-700 transition"
                    >
                      More in {post.category.name} →
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedPosts.slice(0, 4).map((rel) => (
                    <Link
                      key={rel.id}
                      href={`/blog/${rel.slug}`}
                      className="group bg-gray-50/70 hover:bg-brand-50/20 rounded-2xl p-4 border border-gray-100 hover:border-brand-200 transition duration-300 flex gap-3.5 items-start"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-200 shrink-0">
                        {rel.featured_image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={rel.featured_image}
                            alt={rel.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-brand-100 text-brand-700 flex items-center justify-center text-xl font-bold">
                            📖
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                          {rel.category?.name || "Article"}
                        </span>
                        <h4 className="text-sm font-bold text-gray-900 group-hover:text-brand-600 transition line-clamp-2 mt-0.5 leading-snug">
                          {rel.title}
                        </h4>
                        <p className="text-xs text-gray-400 mt-1">
                          {rel.published_at
                            ? new Date(rel.published_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "Recent"}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Comments Section */}
            <PostCommentsSection postSlug={post.slug} />
          </div>

          {/* ─────────────────────────────────────────────────────────────
              RIGHT COLUMN: Sticky Sidebar (4 cols / ~32%)
             ───────────────────────────────────────────────────────────── */}
          <aside className="lg:col-span-4 space-y-6 sticky top-24">
            
            {/* Card 1: Author Box (Exactly like screenshot with circular avatar, role & bio) */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-center">
              {/* Circular Avatar with Brand Ring */}
              <div className="relative w-28 h-28 mx-auto rounded-full overflow-hidden border-4 border-brand-200/80 shadow-md bg-brand-50 flex items-center justify-center">
                {post.author?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.author.avatar}
                    alt={authorName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-extrabold text-brand-700">
                    {authorName.charAt(0)}
                  </span>
                )}
              </div>

              {/* Author Name */}
              <h3 className="text-xl font-bold text-gray-900 mt-5">
                {authorName}
              </h3>

              {/* Author Title / Role in Brand Colors */}
              <p className="text-xs font-bold text-brand-600 tracking-wider uppercase mt-1">
                ARABIC &amp; LINGUISTICS INSTRUCTOR
              </p>

              {/* Author Bio */}
              <p className="text-xs text-gray-500 leading-relaxed mt-4">
                Senior instructor and certified native Arabic linguist at Arab Academy Cairo. With over 15 years of experience teaching Modern Standard Arabic, Egyptian Colloquial, and Quranic Arabic to students across 90+ countries.
              </p>
            </div>

            {/* Card 2: Recent Posts (Exactly like screenshot with clock icon and thumbnail list) */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
                <div className="w-7 h-7 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center text-sm">
                  🔄
                </div>
                <h3 className="text-lg font-bold text-gray-900">
                  Recent Posts
                </h3>
              </div>

              <div className="space-y-4">
                {recentPosts.length > 0 ? (
                  recentPosts.map((r) => {
                    const rDate = r.published_at
                      ? new Date(r.published_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Recent";

                    return (
                      <Link
                        key={r.id}
                        href={`/blog/${r.slug}`}
                        className="flex items-center gap-3.5 group p-2 rounded-2xl hover:bg-gray-50 transition"
                      >
                        {/* Thumbnail */}
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                          {r.featured_image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={r.featured_image}
                              alt={r.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                          ) : (
                            <div className="w-full h-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg">
                              📖
                            </div>
                          )}
                        </div>

                        {/* Text */}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-gray-900 group-hover:text-brand-600 transition line-clamp-2 leading-snug">
                            {r.title}
                          </h4>
                          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <span>📅</span> {rDate}
                          </p>
                        </div>
                      </Link>
                    );
                  })
                ) : (
                  <p className="text-xs text-gray-400 py-2">No other articles published yet.</p>
                )}
              </div>
            </div>

            {/* Quick All Articles Link */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 text-center shadow-xs">
              <Link
                href="/blog"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 transition"
              >
                ← View All Blog Articles
              </Link>
            </div>
          </aside>
        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────
          FLOATING ACTION BUTTONS (Matching screenshot)
         ───────────────────────────────────────────────────────────── */}
      {/* Floating CTA Button (Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-40">
        <Link
          href="/appointment-plus?service=free-lesson"
          className="inline-flex items-center gap-2 px-6 py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm rounded-full shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
        >
          <span>🎓</span>
          <span>Get a free trial now</span>
        </Link>
      </div>

      {/* Floating WhatsApp Quick Contact (Bottom Left) */}
      <div className="fixed bottom-6 left-6 z-40">
        <a
          href="https://wa.me/201000000000"
          target="_blank"
          rel="noreferrer"
          className="w-12 h-12 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-lg transition hover:scale-110 text-xl"
          title="Chat on WhatsApp"
        >
          💬
        </a>
      </div>

      <PublicFooter />
    </div>
  );
}
