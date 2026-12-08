import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import crypto from "crypto";

function timingSafeMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b || typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    let body: {
      secret?: string;
      path?: string;
      paths?: string[];
      tag?: string;
      tags?: string[];
    } = {};
    try {
      body = (await req.json()) as typeof body;
    } catch {
      // Empty or non-JSON body
    }

    const providedSecret = bearerToken || body.secret;
    const expectedSecret = process.env.REVALIDATE_SECRET;

    if (!expectedSecret || !providedSecret || !timingSafeMatch(providedSecret, expectedSecret)) {
      return NextResponse.json({ message: "Invalid or missing revalidation secret token" }, { status: 401 });
    }

    // Collect paths
    const rawPaths: string[] = [];
    if (Array.isArray(body.paths)) {
      rawPaths.push(...body.paths);
    }
    if (typeof body.path === "string" && body.path) {
      rawPaths.push(body.path);
    }

    // Collect tags
    const rawTags: string[] = [];
    if (Array.isArray(body.tags)) {
      rawTags.push(...body.tags);
    }
    if (typeof body.tag === "string" && body.tag) {
      rawTags.push(body.tag);
    }

    // Revalidate paths
    for (const p of rawPaths) {
      if (!p) continue;
      revalidatePath(p);
      if (!p.startsWith("/en") && !p.startsWith("/ar")) {
        revalidatePath(`/en${p === "/" ? "" : p}`);
        revalidatePath(`/ar${p === "/" ? "" : p}`);
      }
    }

    // Revalidate tags
    for (const t of rawTags) {
      if (!t) continue;
      try {
        revalidateTag(t, "max");
      } catch {
        // Fallback for next-intl or custom cache handler
      }
    }

    return NextResponse.json({
      revalidated: true,
      paths: rawPaths,
      tags: rawTags,
      timestamp: Date.now(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: "Failed to revalidate",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
