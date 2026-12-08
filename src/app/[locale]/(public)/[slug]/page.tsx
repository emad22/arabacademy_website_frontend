import DynamicPageRenderer from "@/components/public/DynamicPageRenderer";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { buildPageMetadata } from "@/lib/seo";
import { PageRenderer } from "@/builder/render/PageRenderer";
import "@/builder/registry/bootstrap";
import type { BuilderNode, PageSettings, ResolvedData } from "@/builder/core/types";

interface Props {
  params: Promise<{ slug: string; locale: string }>;
}

const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const getLegacyPage = cache(async (slug: string) => {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/public/pages/${slug}`, {
      next: { revalidate: 300, tags: ["pages", `page:${slug}`] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.success) return json.data;
    return json?.page ? json : null;
  } catch {
    return null;
  }
});

const getV4Page = cache(async (slug: string): Promise<{
  page: { id: number; slug: string; title: string; seo?: Record<string, string>; settings?: PageSettings };
  tree: BuilderNode[];
  shortcodes: ResolvedData;
} | null> => {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/public/pages-v4/${slug}`, {
      next: { revalidate: 300, tags: ["pages", `page:${slug}`] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.page ? json : null;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const isV4 = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

  if (isV4) {
    const v4 = await getV4Page(slug);
    if (v4?.page) {
      return buildPageMetadata({
        slug,
        locale,
        pageTitle: v4.page.title,
        seoTitle: v4.page.seo?.title,
        seoDescription: v4.page.seo?.description,
        seoKeywords: v4.page.seo?.keywords,
        ogImage: v4.page.seo?.og_image,
      });
    }
  }

  const legacy = await getLegacyPage(slug);
  return buildPageMetadata({
    slug,
    locale,
    pageTitle: legacy?.title,
    seoTitle: legacy?.seo_title,
    seoDescription: legacy?.seo_description,
    seoKeywords: legacy?.seo_keywords,
    ogImage: legacy?.og_image,
  });
}

export default async function CmsSlugPage({ params }: Props) {
  const { slug, locale } = await params;

  // Canonical: /home → / (redirect)
  if (slug === "home") {
    redirect(`/${locale}`);
  }

  // Canonical: /admin → /dashboard
  if (slug === "admin") {
    redirect("/dashboard");
  }

  // Canonical: /blogs → /blog (redirect)
  if (slug === "blogs") {
    redirect(`/${locale}/blog`);
  }

  const isV4 = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

  if (isV4) {
    const v4Data = await getV4Page(slug);
    if (v4Data && v4Data.tree && v4Data.tree.length > 0) {
      const { tree, shortcodes, page: v4Page } = v4Data;
      const settings: PageSettings = v4Page.settings || { dir: "ltr", lang: locale || "en" };

      return (
        <div dir={settings.dir} lang={settings.lang || locale}>
          <PublicHeader />
          <main className="builder-page-v4 min-h-[60vh]">
            <PageRenderer
              document={{
                schemaVersion: 4,
                root: tree,
                settings,
              }}
              data={shortcodes}
            />
          </main>
          <PublicFooter />
        </div>
      );
    }
  }

  const page = await getLegacyPage(slug);

  return (
    <>
      <PublicHeader />
      {/*
        Always render DynamicPageRenderer — it handles:
        - Page found in CMS → renders its sections
        - Page NOT found → fetches again client-side, then falls back to defaults
      */}
      <DynamicPageRenderer
        slug={slug}
        initialSections={page?.sections ?? []}
        initialBuilderProject={page?.builder_project ?? null}
        initialBuilderHtml={page?.builder_html ?? null}
        initialBuilderCss={page?.builder_css ?? ""}
      />
      {!page && (
        /* Page doesn't exist in CMS yet — show a helpful banner */
        <div className="bg-amber-50 border-t border-amber-200 py-4 px-6 text-center text-sm text-amber-800">
          <span className="font-semibold">&quot;{slug}&quot;</span> page hasn&apos;t been created in the CMS yet.{" "}
          <Link href="/admin/pages" className="underline font-bold hover:text-amber-900">
            Create it in the admin →
          </Link>
        </div>
      )}
      <PublicFooter />
    </>
  );
}
