import { NextResponse } from "next/server";

export async function GET() {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
    const res = await fetch(`${apiUrl}/api/v1/public/settings`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (res.ok) {
      const json = await res.json();
      const faviconUrl = json?.data?.favicon_url;

      if (faviconUrl) {
        // Resolve absolute URL if relative
        const fullUrl = faviconUrl.startsWith("http")
          ? faviconUrl
          : `${apiUrl}${faviconUrl.startsWith("/") ? "" : "/"}${faviconUrl}`;

        // Redirect directly to the uploaded favicon in backend storage
        return NextResponse.redirect(fullUrl, {
          status: 302,
          headers: {
            "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
          },
        });
      }
    }
  } catch {
    // Backend unreachable
  }

  // Fallback 1x1 transparent GIF if no favicon configured
  const emptyIco = Buffer.from(
    "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
    "base64"
  );

  return new NextResponse(emptyIco, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "public, max-age=60",
    },
  });
}
