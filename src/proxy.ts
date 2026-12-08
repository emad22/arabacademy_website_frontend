import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

interface RedirectRule {
  from: string;
  to: string;
  status: 301 | 302;
}

// In-memory cache for redirects to prevent hitting backend on every visit
let cachedRedirects: RedirectRule[] = [];
let lastFetchedAt = 0;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds TTL

function normalizePath(path: string): string {
  if (!path) return "/";
  let normalized = path.trim().toLowerCase();
  // Strip trailing slash except for root "/"
  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized.startsWith("/") ? normalized : `/${normalized}`;
}

async function getRedirects(): Promise<RedirectRule[]> {
  const now = Date.now();
  // Cache even when empty so an empty ruleset doesn't trigger backend fetch on every request
  if (lastFetchedAt > 0 && now - lastFetchedAt < CACHE_TTL_MS) {
    return cachedRedirects;
  }

  const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  try {
    const res = await fetch(`${apiUrl}/api/v1/public/redirects`, {
      next: { revalidate: 60 },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(2000), // 2-second timeout to avoid blocking page requests
    });

    if (res.ok) {
      const json = await res.json();
      const rawRedirects = json.data;
      if (Array.isArray(rawRedirects)) {
        cachedRedirects = rawRedirects.map((r: { from?: string; to?: string; status?: number }) => ({
          from: normalizePath(String(r.from || "")),
          to: String(r.to || "").trim(),
          status: r.status === 302 ? 302 : 301,
        }));
        lastFetchedAt = now;
        return cachedRedirects;
      }
    }
  } catch {
    // If backend is momentarily unreachable or times out, return stale cache
  }

  // Record fetch attempt even on failure to avoid hammering down server on every hit
  lastFetchedAt = now;
  return cachedRedirects;
}

const intlMiddleware = createIntlMiddleware(routing);

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1. Skip API, static assets, Next internals, sitemap/robots, and direct files
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/_vercel") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/favicon.ico" ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // 2. Normalize path: correctly strip locale prefix (/en or /ar) with boundary check
  // E.g. /arabic-in-cairo remains /arabic-in-cairo (not bic-in-cairo)
  // /enroll remains /enroll (not roll)
  const pathWithoutLocale = pathname.replace(/^\/(en|ar)(?=\/|$)/, "") || "/";
  const normalizedCurrent = normalizePath(pathname);
  const normalizedWithoutLocale = normalizePath(pathWithoutLocale);

  // 3. Check cached redirects (0ms latency from memory)
  const redirects = await getRedirects();

  if (redirects.length > 0) {
    const match = redirects.find((r) => {
      const targetFrom = r.from;
      return targetFrom === normalizedCurrent || targetFrom === normalizedWithoutLocale;
    });

    if (match && match.to) {
      const targetToNormalized = normalizePath(match.to);

      // Loop protection: do not redirect if destination matches current path
      if (targetToNormalized !== normalizedCurrent && targetToNormalized !== normalizedWithoutLocale) {
        let destination = match.to;

        // External vs relative resolution
        if (destination.startsWith("http://") || destination.startsWith("https://")) {
          // Preserve query params if destination doesn't have any
          if (search && !destination.includes("?")) {
            destination += search;
          }
        } else {
          // Internal relative path — preserve search params
          const destUrl = new URL(destination, req.url);
          if (search && !destUrl.search) {
            destUrl.search = search;
          }
          destination = destUrl.toString();
        }

        return NextResponse.redirect(destination, match.status === 302 ? 302 : 301);
      }
    }
  }

  // 4. Protect admin/dashboard routes at the edge when aa_token cookie is absent
  const protectedAdminPrefixes = [
    "/dashboard",
    "/admin",
    "/services",
    "/teachers",
    "/locations",
    "/customers",
    "/calendar",
    "/appointment-plus",
    "/profile",
    "/blank",
    "/avatars",
    "/badge",
    "/buttons",
    "/images",
    "/videos",
    "/alerts",
    "/modals",
    "/line-chart",
    "/bar-chart",
    "/basic-tables",
    "/form-elements",
  ];
  const isProtectedAdmin = protectedAdminPrefixes.some(
    (prefix) => normalizedWithoutLocale === prefix || normalizedWithoutLocale.startsWith(`${prefix}/`)
  );
  if (isProtectedAdmin) {
    const tokenCookie = req.cookies.get("aa_token")?.value || req.cookies.get("auth_token")?.value;
    if (!tokenCookie) {
      const localeMatch = pathname.match(/^\/(en|ar)(?=\/|$)/);
      const localePrefix = localeMatch ? `/${localeMatch[1]}` : "";
      const signInUrl = new URL(`${localePrefix}/signin`, req.url);
      signInUrl.searchParams.set("redirect", pathname);
      signInUrl.searchParams.set("reason", "unauthorized");
      return NextResponse.redirect(signInUrl);
    }
  }

  // 5. Delegate to next-intl for localization routing (including all app/[locale] pages)
  return intlMiddleware(req);
}

export default proxy;

export const config = {
  matcher: ["/((?!api/|_next/|_vercel/|.*\\..*).*)"],
};
