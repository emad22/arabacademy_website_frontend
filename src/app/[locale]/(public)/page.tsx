import DynamicPageRenderer from "@/components/public/DynamicPageRenderer";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import type { Metadata } from "next";
import { cache } from "react";
import { buildPageMetadata } from "@/lib/seo";
import { PageRenderer } from "@/builder/render/PageRenderer";
import "@/builder/registry/bootstrap";
import type { BuilderNode, PageSettings, ResolvedData } from "@/builder/core/types";

interface Props {
  params?: Promise<{ locale?: string }>;
}

const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const getLegacyHomePage = cache(async () => {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/public/pages/home`, {
      next: { revalidate: 300, tags: ["pages", "page:home"] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    // Backend publicShow returns { page, tree, shortcodes } directly (or { success, data })
    if (json?.success && json?.data) return json.data;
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

export async function generateMetadata({ params }: Props = {}): Promise<Metadata> {
  const resolvedParams = params ? await params : undefined;
  const isV4 = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

  if (isV4) {
    const v4 = await getV4Page("home");
    if (v4?.page) {
      return buildPageMetadata({
        slug: "home",
        locale: resolvedParams?.locale,
        pageTitle: v4.page.title,
        seoTitle: v4.page.seo?.title,
        seoDescription: v4.page.seo?.description,
        seoKeywords: v4.page.seo?.keywords,
        ogImage: v4.page.seo?.og_image,
      });
    }
  }

  const legacy = await getLegacyHomePage();
  return buildPageMetadata({
    slug: "home",
    locale: resolvedParams?.locale,
    pageTitle: legacy?.page?.title || legacy?.title,
    seoTitle: legacy?.page?.seo?.title || legacy?.seo_title,
    seoDescription: legacy?.page?.seo?.description || legacy?.seo_description,
    seoKeywords: legacy?.page?.seo?.keywords || legacy?.seo_keywords,
    ogImage: legacy?.page?.seo?.og_image || legacy?.og_image,
  });
}

export default async function HomePage({ params }: Props = {}) {
  const resolvedParams = params ? await params : undefined;
  const locale = resolvedParams?.locale || "en";
  const isV4 = process.env.NEXT_PUBLIC_BUILDER_V4 === "true";

  if (isV4) {
    const v4Data = await getV4Page("home");
    if (v4Data && v4Data.tree && v4Data.tree.length > 0) {
      const { tree, shortcodes, page: v4Page } = v4Data;
      const settings: PageSettings = v4Page.settings || { dir: "ltr", lang: locale };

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

  const page = await getLegacyHomePage();

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <PublicHeader />
      <div className="flex-1">
        <DynamicPageRenderer
          slug="home"
          initialSections={page?.sections ?? []}
          initialBuilderProject={page?.builder_project ?? null}
          initialBuilderHtml={page?.builder_html ?? null}
          initialBuilderCss={page?.builder_css ?? ""}
        />
      </div>
      <PublicFooter />
    </div>
  );
}
