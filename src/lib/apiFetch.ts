/**
 * Authenticated API fetch helper between Next.js and Laravel.
 *
 * Features:
 * 1. Automatic Bearer token attachment from localStorage.
 * 2. Automatic 401 Unauthorized handling (token cleanup & safe redirect to signin).
 * 3. Native FormData support for file/image uploads without overriding multipart boundary.
 * 4. Safe parsing for 204 No Content / empty response bodies (common in Laravel DELETE/PUT).
 * 5. Full HTTP methods support: GET, POST, PUT, PATCH, DELETE.
 * 6. Strongly-typed TypeScript generics and structured ApiError.
 *
 * ⚠️  Client-only: getToken() reads localStorage → always returns null in Server Components.
 *     Do NOT use these helpers in server-side data fetching — create a separate server-side
 *     fetch utility that reads credentials from cookies / httpOnly session instead.
 *
 * ⚠️  Security note: the Bearer token is stored in localStorage which is readable by any JS
 *     on the page (XSS risk). For higher-security scenarios consider Laravel Sanctum SPA mode
 *     with httpOnly cookies and CSRF tokens instead.
 *
 * ⚠️  Laravel PUT/PATCH + FormData: PHP cannot read multipart bodies on PUT/PATCH requests.
 *     If you need to upload files via PUT/PATCH, use apiPost() and append `_method=PUT` (or
 *     `_method=PATCH`) to the FormData — Laravel's method-spoofing middleware will handle it:
 *
 *       const fd = new FormData();
 *       fd.append("_method", "PUT");
 *       fd.append("avatar", file);
 *       await apiPost("/api/profile", fd);
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// ─── Error class ──────────────────────────────────────────────────────────────

export class ApiError extends Error {
  status: number;
  statusText: string;
  data?: unknown;
  errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    statusText: string,
    data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
    this.data = data;

    if (
      data &&
      typeof data === "object" &&
      "errors" in data &&
      typeof (data as { errors: unknown }).errors === "object"
    ) {
      this.errors = (data as { errors: Record<string, string[]> }).errors;
    }
  }

  /** Returns the first validation error message across all fields, if any. */
  get firstError(): string | undefined {
    if (!this.errors) return undefined;
    const firstField = Object.values(this.errors)[0];
    return firstField?.[0];
  }
}

// ─── Options ──────────────────────────────────────────────────────────────────

export interface ApiFetchOptions extends RequestInit {
  skipAuthRedirect?: boolean;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("aa_token");
}

/**
 * Normalises any HeadersInit variant into a plain Record<string, string>.
 * Uses the native Headers constructor so both Headers objects and tuple arrays
 * are handled correctly (and keys are lowercased consistently by the spec).
 */
function normalizeHeaders(h?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!h) return out;
  new Headers(h).forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

/** Guard to safely extract a string property from an unknown error payload. */
function extractMessage(data: unknown, key: string): string | undefined {
  if (
    data &&
    typeof data === "object" &&
    key in data &&
    typeof (data as Record<string, unknown>)[key] === "string"
  ) {
    return (data as Record<string, string>)[key];
  }
  return undefined;
}

// Prevent double-redirects when multiple concurrent requests all return 401.
let _isRedirecting = false;

function handleUnauthorized(skipAuthRedirect = false): void {
  if (typeof window === "undefined") return;

  localStorage.removeItem("aa_token");
  localStorage.removeItem("aa_user");

  if (skipAuthRedirect) return;
  if (_isRedirecting) return;

  const currentPath = window.location.pathname;

  // Use exact segment matching so "/blog/signin-tips" does NOT trigger a loop.
  const segments = currentPath.split("/").filter(Boolean);
  const authPages = new Set(["signin", "login", "signup"]);
  if (segments.some((s) => authPages.has(s))) return;

  _isRedirecting = true;

  const possibleLocale = segments[0];
  const isLocale = possibleLocale === "ar" || possibleLocale === "en";
  const signinPath = isLocale ? `/${possibleLocale}/signin` : "/signin";

  const redirectUrl = `${signinPath}?redirect=${encodeURIComponent(
    currentPath + window.location.search
  )}&reason=session_expired`;

  window.location.href = redirectUrl;
}

function buildBodyAndHeaders(
  body: unknown,
  existingHeaders?: HeadersInit
): { body: BodyInit | undefined; headers: Record<string, string> } {
  // normalizeHeaders lowercases keys (e.g. "content-type") — keep that in mind
  // when doing lookups below.
  const headers: Record<string, string> = {
    accept: "application/json",
    ...normalizeHeaders(existingHeaders),
  };

  if (body === undefined || body === null) {
    return { body: undefined, headers };
  }

  // FormData: let the browser set the multipart boundary — never set Content-Type.
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    delete headers["content-type"];
    return { body, headers };
  }

  // URLSearchParams / Blob: browser sets appropriate Content-Type automatically.
  if (
    (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) ||
    (typeof Blob !== "undefined" && body instanceof Blob)
  ) {
    return { body, headers };
  }

  // Plain string: treat as a pre-serialised JSON body unless caller specified otherwise.
  if (typeof body === "string") {
    if (!headers["content-type"]) {
      headers["content-type"] = "application/json";
    }
    return { body, headers };
  }

  // Everything else: serialise to JSON.
  if (!headers["content-type"]) {
    headers["content-type"] = "application/json";
  }
  return { body: JSON.stringify(body), headers };
}

async function parseResponseBody<T>(res: Response): Promise<T> {
  if (res.status === 204 || res.status === 205) return null as T;

  const contentLength = res.headers.get("content-length");
  if (contentLength === "0") return null as T;

  const text = await res.text();
  if (!text || !text.trim()) return null as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

async function handleResponse<T>(res: Response, path: string): Promise<T> {
  if (!res.ok) {
    let errorData: unknown = null;
    let errorMessage = `API Error ${res.status}: ${res.statusText || path}`;

    try {
      errorData = await parseResponseBody<unknown>(res);
      errorMessage =
        extractMessage(errorData, "message") ??
        extractMessage(errorData, "error") ??
        errorMessage;
    } catch {
      // Ignore parsing errors for error payloads
    }

    throw new ApiError(errorMessage, res.status, res.statusText, errorData);
  }

  return parseResponseBody<T>(res);
}

// ─── Core fetch ───────────────────────────────────────────────────────────────

export async function apiFetch(
  path: string,
  options: ApiFetchOptions = {}
): Promise<Response> {
  const token = getToken();
  const { skipAuthRedirect, headers: customHeaders, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    accept: "application/json",
    ...normalizeHeaders(customHeaders),
  };

  if (token && !headers["authorization"]) {
    headers["authorization"] = `Bearer ${token}`;
  }

  // Guard: if a FormData body is passed directly to apiFetch (bypassing
  // buildBodyAndHeaders), make sure we never accidentally send a Content-Type
  // that would break the multipart boundary.
  if (typeof FormData !== "undefined" && fetchOptions.body instanceof FormData) {
    delete headers["content-type"];
  } else if (
    fetchOptions.body &&
    typeof fetchOptions.body === "string" &&
    !headers["content-type"]
  ) {
    headers["content-type"] = "application/json";
  }

  const url = path.startsWith("http") ? path : `${API_URL}${path}`;

  const res = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  if (res.status === 401) {
    handleUnauthorized(skipAuthRedirect);
  }

  return res;
}

// ─── Method helpers ───────────────────────────────────────────────────────────

/** GET — returns parsed JSON. */
export async function apiGet<T = any>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const res = await apiFetch(path, { ...options, method: "GET" });
  return handleResponse<T>(res, path);
}

/**
 * Internal shared implementation for POST / PUT / PATCH.
 *
 * ⚠️  Laravel limitation: PHP ignores multipart bodies on PUT & PATCH requests.
 *     Use apiPost() with `_method=PUT` / `_method=PATCH` appended to the
 *     FormData when you need to upload files alongside an update operation.
 */
async function apiMutate<T = any>(
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body?: unknown,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { body: resolvedBody, headers: resolvedHeaders } = buildBodyAndHeaders(
    body,
    options.headers
  );

  const res = await apiFetch(path, {
    ...options,
    method,
    body: resolvedBody,
    headers: resolvedHeaders,
  });

  return handleResponse<T>(res, path);
}

/** POST — supports JSON and FormData, returns parsed JSON. */
export async function apiPost<T = any>(
  path: string,
  body?: unknown,
  options: ApiFetchOptions = {}
): Promise<T> {
  return apiMutate<T>("POST", path, body, options);
}

/**
 * PUT — supports JSON body, returns parsed JSON.
 *
 * ⚠️  FormData + PUT does NOT work with Laravel (PHP ignores multipart bodies
 *     on non-POST requests). Use apiPost() + `_method=PUT` in FormData instead.
 */
export async function apiPut<T = any>(
  path: string,
  body?: unknown,
  options: ApiFetchOptions = {}
): Promise<T> {
  return apiMutate<T>("PUT", path, body, options);
}

/**
 * PATCH — supports JSON body, returns parsed JSON.
 *
 * ⚠️  FormData + PATCH does NOT work with Laravel (PHP ignores multipart bodies
 *     on non-POST requests). Use apiPost() + `_method=PATCH` in FormData instead.
 */
export async function apiPatch<T = any>(
  path: string,
  body?: unknown,
  options: ApiFetchOptions = {}
): Promise<T> {
  return apiMutate<T>("PATCH", path, body, options);
}

/** DELETE — handles 204 No Content safely. */
export async function apiDelete<T = any>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const res = await apiFetch(path, { ...options, method: "DELETE" });
  return handleResponse<T>(res, path);
}
