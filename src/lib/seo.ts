import type { Metadata } from "next";
import { cache } from "react";

const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const getPublicSettings = cache(async (): Promise<Record<string, string>> => {
  try {
    const res = await fetch(`${getApiUrl()}/api/v1/public/settings`, {
      next: { revalidate: 300, tags: ["settings"] },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return {};
    const json = await res.json();
    return json.success ? json.data : {};
  } catch {
    return {};
  }
});

export interface PageSeoInput {
  slug: string;
  locale?: string;
  pageTitle?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImage?: string;
}

export async function buildPageMetadata(input: PageSeoInput): Promise<Metadata> {
  const globalSettings = await getPublicSettings();

  const siteName = globalSettings.seo_site_title || globalSettings.site_name || "Arab Academy";
  const separator = globalSettings.seo_title_separator || " | ";
  const baseUrl = (globalSettings.seo_canonical_base_url || "https://arabacademy.com").replace(/\/+$/, "");

  const rawTitle = input.seoTitle?.trim() || input.pageTitle?.trim() || "";
  const fullTitle = rawTitle
    ? rawTitle.toLowerCase().includes(siteName.toLowerCase())
      ? rawTitle
      : `${rawTitle}${separator}${siteName}`
    : `${siteName}${separator}Learn Arabic Online`;

  const description =
    input.seoDescription?.trim() ||
    globalSettings.seo_meta_description ||
    "Learn Arabic online with certified native teachers at Arab Academy.";

  const keywords =
    input.seoKeywords?.trim() ||
    globalSettings.seo_meta_keywords ||
    "learn arabic online, arabic courses, arab academy";

  const ogImage = input.ogImage?.trim() || globalSettings.seo_og_image?.trim() || "";
  const cleanSlug = input.slug === "home" ? "" : `/${input.slug.replace(/^\/+/, "")}`;
  const canonicalUrl = `${baseUrl}${cleanSlug}`;
  const twitterHandle = globalSettings.seo_twitter_handle?.trim() || undefined;

  return {
    title: fullTitle,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName,
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: fullTitle,
      description,
      ...(twitterHandle ? { creator: twitterHandle, site: twitterHandle } : {}),
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}
