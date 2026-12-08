"use client";

import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Link, useRouter } from "@/i18n/navigation";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type LoginMode = "admin" | "student";

function setSessionCookies(token: string, rememberMe: boolean) {
  const maxAge = rememberMe ? "; max-age=2592000" : ""; // 30 days if remembered, else session
  document.cookie = `aa_token=${encodeURIComponent(token)}; path=/; SameSite=Lax${maxAge}`;
}

function SignInFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams?.get("redirect") || "";
  const reason = searchParams?.get("reason");
  const sessionExpired = reason === "session_expired";
  const unauthorized = reason === "unauthorized";

  const [mode, setMode] = useState<LoginMode>("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    sessionExpired
      ? "Your session has expired. Please sign in again."
      : unauthorized
        ? "Please sign in to access this area."
        : null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Auto-redirect if already authenticated with a valid token
  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("aa_token") : null;
    const userStr = typeof window !== "undefined" ? localStorage.getItem("aa_user") : null;
    if (!token || !userStr || sessionExpired || unauthorized) return;

    let cancelled = false;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
    fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.user) return;
        setSessionCookies(token, true);
        const role = data.user.role || data.user.roles?.[0];
        const isStaff = ["super_admin", "admin", "editor", "supervisor"].includes(role);
        router.replace(redirectTo || (isStaff ? "/dashboard" : "/"));
      })
      .catch(() => {
        // Ignore stale token; user can sign in normally
      });

    return () => {
      cancelled = true;
    };
  }, [redirectTo, router, sessionExpired, unauthorized]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
      const endpoint =
        mode === "student" ? `${apiUrl}/api/v1/lms/auth/login` : `${apiUrl}/api/v1/auth/login`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || (mode === "admin" && !data.success) || (mode === "student" && data.status !== "success")) {
        throw new Error(data.message || "Invalid email or password.");
      }

      if (mode === "admin") {
        const userRole = data.user?.role || data.user?.roles?.[0];
        const hasAdminRole =
          userRole === "admin" ||
          userRole === "super_admin" ||
          (Array.isArray(data.user?.roles) &&
            data.user.roles.some((r: string) =>
              ["admin", "super_admin", "editor", "supervisor"].includes(r)
            ));

        if (!hasAdminRole) {
          throw new Error("Access denied. Administrator role required.");
        }
      }

      localStorage.setItem("aa_token", data.token);
      localStorage.setItem("aa_user", JSON.stringify(data.user));
      localStorage.setItem("aa_auth_mode", mode);
      setSessionCookies(data.token, isChecked);

      setSuccessMessage("Signed in successfully! Redirecting…");
      const target = redirectTo || (mode === "admin" ? "/dashboard" : "/");
      setTimeout(() => {
        router.push(target);
      }, 600);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Connection failed. Please ensure the backend server is running."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2 p-6 sm:p-12">
      <div className="mx-auto mb-5 w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center text-sm font-medium text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400"
        >
          <ChevronLeftIcon className="rtl:rotate-180 me-1" />
          Back to Arab Academy Website
        </Link>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div>
          {/* Mode Switcher */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => {
                setMode("admin");
                setErrorMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "admin"
                  ? "bg-white text-brand-600 shadow-xs dark:bg-gray-900 dark:text-brand-400"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
              }`}
            >
              Admin / Staff CMS
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("student");
                setErrorMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === "student"
                  ? "bg-white text-brand-600 shadow-xs dark:bg-gray-900 dark:text-brand-400"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
              }`}
            >
              Student Portal
            </button>
          </div>

          <div className="mb-6">
            <span className="inline-block px-3 py-1 mb-2 text-xs font-semibold rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {mode === "admin" ? "Arab Academy Administration" : "Arab Academy Learning Portal"}
            </span>
            <h1 className="mb-1 text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              {mode === "admin" ? "Sign In to CMS Portal" : "Student Sign In"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {mode === "admin"
                ? "Manage website content, sections, courses, and AppointmentPlus."
                : "Access your Arabic courses, lessons, and progress."}
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label>
                {mode === "student" ? "Email or Moodle Username" : "Email Address"}{" "}
                <span className="text-error-500">*</span>
              </Label>
              <Input
                type={mode === "student" ? "text" : "email"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === "student" ? "student@arabacademy.com" : "admin@arabacademy.com"}
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>
                  Password <span className="text-error-500">*</span>
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="inset-e-4 absolute top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeIcon className="w-5 h-5 fill-current" />
                  ) : (
                    <EyeCloseIcon className="w-5 h-5 fill-current" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox checked={isChecked} onChange={setIsChecked} />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Remember me
                </span>
              </div>
              {process.env.NODE_ENV === "development" && mode === "admin" && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail("admin@arabacademy.com");
                    setPassword("password123");
                  }}
                  className="text-xs text-brand-600 hover:underline"
                >
                  Fill Dev Admin
                </button>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-500 hover:bg-brand-600 text-white font-medium py-3 rounded-xl transition duration-200 shadow-md shadow-brand-500/20"
            >
              {isLoading
                ? "Signing in..."
                : mode === "admin"
                  ? "Sign In to Admin Dashboard"
                  : "Sign In to Student Portal"}
            </Button>
          </form>

          {mode === "student" && (
            <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
              New student?{" "}
              <Link href="/signup" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
                Create an account
              </Link>
            </p>
          )}

          <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-gray-500 dark:border-gray-800">
            Protected by Arab Academy Security &copy; {new Date().getFullYear()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SignInForm() {
  return (
    <Suspense
      fallback={
        <div className="flex w-full flex-1 items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full" />
        </div>
      }
    >
      <SignInFormInner />
    </Suspense>
  );
}
