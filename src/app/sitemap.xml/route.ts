import { NextResponse } from "next/server";

interface SitemapEntry {
  slug: string;
  path: string;
  updated_at: string;
  type: "page" | "post";
}

interface SitemapApiResponse {
  success: boolean;
  data: {
    pages: SitemapEntry[];
    posts: SitemapEntry[];
  };
}

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://arabacademy.com";
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  let pages: SitemapEntry[] = [];
  let posts: SitemapEntry[] = [];

  try {
    const res = await fetch(`${apiUrl}/api/v1/public/sitemap-data`, {
      next: { revalidate: 3600, tags: ["sitemap"] },
    });
    if (res.ok) {
      const json: SitemapApiResponse = await res.json();
      if (json.success && json.data) {
        pages = json.data.pages || [];
        posts = json.data.posts || [];
      }
    }
  } catch {
    // If backend is momentarily unreachable, continue with fallback core routes
  }

  const coreRoutes = [
    { path: "", priority: "1.0", changefreq: "daily" },
    { path: "/courses", priority: "0.9", changefreq: "weekly" },
    { path: "/about-us", priority: "0.8", changefreq: "monthly" },
    { path: "/pricing", priority: "0.9", changefreq: "weekly" },
    { path: "/contact-us", priority: "0.7", changefreq: "monthly" },
    { path: "/how-it-works", priority: "0.8", changefreq: "monthly" },
    { path: "/book-assessment", priority: "0.9", changefreq: "weekly" },
    { path: "/blog", priority: "0.8", changefreq: "daily" },
  ];

  const nowIso = new Date().toISOString();

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

  // 1. Core routes
  for (const route of coreRoutes) {
    const loc = escapeXml(`${normalizedBaseUrl}${route.path || "/"}`);

    xml += `  <url>
    <loc>${loc}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>
`;
  }

  // 2. Dynamic published pages from Database
  for (const page of pages) {
    if (page.slug === "home" || page.path === "/" || coreRoutes.some((r) => r.path === page.path)) {
      continue;
    }

    const loc = escapeXml(`${normalizedBaseUrl}${page.path}`);
    const lastMod = page.updated_at ? new Date(page.updated_at).toISOString() : nowIso;

    xml += `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
  }

  // 3. Dynamic published blog posts from Database
  for (const post of posts) {
    const loc = escapeXml(`${normalizedBaseUrl}${post.path}`);
    const lastMod = post.updated_at ? new Date(post.updated_at).toISOString() : nowIso;

    xml += `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
`;
  }

  xml += `</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
    },
  });
}
