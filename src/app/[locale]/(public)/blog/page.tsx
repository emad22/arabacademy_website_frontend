import Link from "next/link";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import BlogArchiveClient from "@/components/blog/BlogArchiveClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog & Insights | Arab Academy",
  description: "Explore articles, guides, and tips on learning Arabic language, grammar, dialect differences, and cultural insights.",
  openGraph: {
    title: "Blog & Insights | Arab Academy",
    description: "Explore articles, guides, and tips on learning Arabic language, grammar, and culture.",
  },
};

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

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function getBlogData() {
  try {
    const [postsRes, catRes] = await Promise.all([
      fetch(`${API_URL}/api/v1/public/posts?per_page=50`, {
        next: { revalidate: 300, tags: ["posts"] },
        signal: AbortSignal.timeout(5000),
      }),
      fetch(`${API_URL}/api/v1/public/post-categories`, {
        next: { revalidate: 300, tags: ["posts"] },
        signal: AbortSignal.timeout(5000),
      }),
    ]);

    const postsJson = postsRes.ok ? await postsRes.json() : null;
    const catJson = catRes.ok ? await catRes.json() : null;

    return {
      posts: (postsJson?.data || []) as Post[],
      categories: (catJson?.data || []) as Category[],
    };
  } catch {
    return { posts: [], categories: [] };
  }
}

export default async function BlogArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}) {
  const { posts, categories } = await getBlogData();
  const resolvedParams = await searchParams;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <PublicHeader />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-brand-900 via-brand-800 to-brand-950 text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-700/60 text-brand-200 text-xs font-semibold tracking-wide uppercase">
            <span>📚</span>
            Knowledge &amp; Learning Hub
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Arab Academy Blog
          </h1>
          <p className="text-base sm:text-lg text-brand-100/90 max-w-2xl mx-auto leading-relaxed">
            Discover actionable tips for learning Arabic, in-depth grammar breakdowns,
            cultural explorations, and stories from native language mentors.
          </p>
        </div>
      </section>

      {/* Breadcrumbs Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 w-full">
        <Breadcrumbs items={[{ label: "Blog" }]} />
      </div>

      {/* Articles Grid & Live Search */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {posts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center max-w-xl mx-auto border border-gray-100 shadow-sm space-y-4">
            <span className="text-6xl">✍️</span>
            <h2 className="text-2xl font-bold text-gray-900">Articles Coming Soon!</h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              Our academic team is currently preparing rich, engaging articles and tutorials.
              Check back soon, or log into the admin dashboard to publish the first blog post!
            </p>
            <div className="pt-2">
              <Link
                href="/admin/posts/new"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold rounded-xl shadow-md transition"
              >
                Write an Article in Admin →
              </Link>
            </div>
          </div>
        ) : (
          <BlogArchiveClient
            initialPosts={posts}
            categories={categories}
            initialCategory={resolvedParams.category}
          />
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
