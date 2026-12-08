import type { PageDocument, PageSettings } from "../core/types";

const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

async function getAuthHeaders(): Promise<HeadersInit> {
  let token: string | null = null;
  if (typeof window !== "undefined") {
    token =
      localStorage.getItem("aa_token") ||
      document.cookie
        .split("; ")
        .find((r) => r.startsWith("aa_token=") || r.startsWith("auth_token="))
        ?.split("=")[1] ||
      null;
  }
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/** Build the PageDoc payload shape the backend expects:
 *  { schemaVersion: 4, tree: BuilderNode[], page: { css, js, head, bodyClass }, settings: PageSettings }
 */
function buildDocPayload(document: PageDocument): Record<string, unknown> {
  return {
    schemaVersion: 4,
    tree: document.root,
    page: {
      css:       document.settings?.customCss ?? "",
      js:        "",
      head:      "",
      bodyClass: "",
    },
    settings: {
      dir:        document.settings?.dir        ?? "ltr",
      lang:       document.settings?.lang       ?? "en",
      fontFamily: document.settings?.fontFamily ?? "",
      customCss:  document.settings?.customCss  ?? "",
    },
  };
}

/** Reconstruct a PageDocument from the data returned by GET /builder */
function parseDocFromApi(data: Record<string, unknown>): PageDocument {
  // Backend returns data.doc = { schemaVersion, tree, page, settings }
  const raw = (data.doc ?? data) as Record<string, unknown>;
  const rawSettings = (raw.settings ?? {}) as Record<string, unknown>;
  const rawPage     = (raw.page     ?? {}) as Record<string, unknown>;

  const settings: PageSettings = {
    dir:        (rawSettings.dir  as "ltr" | "rtl") ?? "ltr",
    lang:       (rawSettings.lang as string)         ?? "en",
    fontFamily: (rawSettings.fontFamily as string)   ?? "",
    // Prefer settings.customCss, fall back to page.css for backward compat
    customCss:  (rawSettings.customCss as string)    ?? (rawPage.css as string) ?? "",
  };

  const root = (raw.tree as PageDocument["root"]) ?? [];

  return { schemaVersion: 4, root, settings };
}

// ─── Load draft builder data ───────────────────────────────────────────────────

export interface PageSeoData {
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  og_image: string;
}

export async function loadBuilderData(pageId: number): Promise<{
  document: PageDocument;
  version: number;
  pageTitle: string;
  pageSlug: string;
  isPublished: boolean;
  seo: PageSeoData;
}> {
  const empty: PageDocument = {
    schemaVersion: 4,
    root: [],
    settings: { dir: "ltr", lang: "en" },
  };
  const emptySeo: PageSeoData = {
    seo_title: "",
    seo_description: "",
    seo_keywords: "",
    og_image: "",
  };

  try {
    const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/builder`;
    const headers = await getAuthHeaders();
    const res = await fetch(url, { headers, cache: "no-store" });

    if (!res.ok) {
      return {
        document: empty,
        version: 1,
        pageTitle: `Page #${pageId}`,
        pageSlug: "",
        isPublished: false,
        seo: emptySeo,
      };
    }

    const json = await res.json();
    // Response shape: { data: { id, title, slug, doc, version, is_published, seo } }
    const data = (json.data ?? json) as Record<string, unknown>;
    const rawSeo = (data.seo ?? {}) as Record<string, unknown>;

    return {
      document:    parseDocFromApi(data),
      version:     (data.version     as number)  ?? 1,
      pageTitle:   (data.title       as string)  ?? `Page #${pageId}`,
      pageSlug:    (data.slug        as string)  ?? "",
      isPublished: (data.is_published as boolean) ?? false,
      seo: {
        seo_title:       (rawSeo.seo_title       as string) ?? "",
        seo_description: (rawSeo.seo_description as string) ?? "",
        seo_keywords:    (rawSeo.seo_keywords    as string) ?? "",
        og_image:        (rawSeo.og_image        as string) ?? "",
      },
    };
  } catch (err) {
    console.warn("[Builder] Could not load from API, using empty document:", err);
    return {
      document: empty,
      version: 1,
      pageTitle: `Page #${pageId}`,
      pageSlug: "",
      isPublished: false,
      seo: emptySeo,
    };
  }
}

// ─── Save draft ────────────────────────────────────────────────────────────────

export async function saveDraft(
  pageId: number,
  document: PageDocument,
  baseVersion: number,
  saveType: "autosave" | "manual" = "autosave"
): Promise<{ version: number } | { conflict: true; serverVersion: number; serverDoc: PageDocument }> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/builder`;
  const headers = await getAuthHeaders();

  const res = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      doc:          buildDocPayload(document),
      base_version: baseVersion,
      save_type:    saveType,
    }),
  });

  if (res.status === 409) {
    const json = await res.json().catch(() => ({})) as Record<string, unknown>;
    const conflictData = (json.data ?? {}) as Record<string, unknown>;
    return {
      conflict:      true,
      serverVersion: (conflictData.version as number) ?? baseVersion + 1,
      serverDoc:     parseDocFromApi(conflictData),
    };
  }

  const json = await res.json().catch(() => ({})) as Record<string, unknown>;
  if (!res.ok) {
    console.error(`[Builder] Save draft failed (${res.status}):`, json);
    throw new Error(`Save failed: ${res.status} — ${(json.message as string) ?? "unknown error"}`);
  }

  const responseData = (json.data ?? {}) as Record<string, unknown>;
  return { version: (responseData.version as number) ?? baseVersion + 1 };
}

// ─── Publish ───────────────────────────────────────────────────────────────────

export async function publishPage(pageId: number): Promise<number | undefined> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/publish`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, { method: "POST", headers });
  if (!res.ok) throw new Error(`Publish failed: ${res.status}`);
  const json = await res.json().catch(() => ({})) as Record<string, unknown>;
  const data = (json.data ?? {}) as Record<string, unknown>;
  return typeof data.version === "number" ? data.version : undefined;
}

export async function unpublishPage(pageId: number): Promise<void> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/unpublish`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, { method: "POST", headers });
  if (!res.ok) throw new Error(`Unpublish failed: ${res.status}`);
}

export async function savePageSeo(pageId: number, seo: PageSeoData): Promise<void> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify(seo),
  });
  if (!res.ok) throw new Error(`Save SEO failed: ${res.status}`);
}

// ─── Revisions ────────────────────────────────────────────────────────────────

export interface RevisionSummary {
  id: number;
  version: number;
  kind: "autosave" | "manual" | "publish";
  note: string | null;
  created_at: string;
  created_by?: string;
}

export async function listRevisions(pageId: number): Promise<RevisionSummary[]> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/revisions`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, { headers });
  if (!res.ok) return [];
  const json = await res.json();
  return json.data ?? [];
}

export async function restoreRevision(pageId: number, revisionId: number): Promise<void> {
  const url = `${getApiUrl()}/api/v1/cms/pages/${pageId}/revisions/${revisionId}/restore`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, { method: "POST", headers });
  if (!res.ok) throw new Error(`Restore failed: ${res.status}`);
}

// ─── Shortcode preview ────────────────────────────────────────────────────────

export async function resolveShortcode(shortcode: string): Promise<{ items: unknown[] }> {
  const url = `${getApiUrl()}/api/v1/cms/shortcodes/resolve`;
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ shortcode }),
  });
  if (!res.ok) return { items: [] };
  const json = await res.json();
  return json.data ?? { items: [] };
}
