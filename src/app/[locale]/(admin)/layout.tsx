"use client";

import { useSidebar } from "@/context/SidebarContext";
import { usePathname, useRouter } from "@/i18n/navigation";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React, { useEffect, useState } from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const pathname = usePathname();
  const router = useRouter();

  // Authentication & Authorization state
  const isPublicHome = pathname === "/" || pathname === "";
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const verifyAuth = async () => {
      if (isPublicHome) {
        setIsAuthorized(true);
        return;
      }

      try {
        const token = localStorage.getItem("aa_token");
        const userStr = localStorage.getItem("aa_user");

        if (!token || !userStr) {
          setIsAuthorized(false);
          router.replace(`/signin?redirect=${encodeURIComponent(pathname)}`);
          return;
        }

        // Quick local role check first (fast path)
        let localUser: { role?: string; roles?: string[] } | null = null;
        try {
          localUser = JSON.parse(userStr) as { role?: string; roles?: string[] };
        } catch {
          localStorage.removeItem("aa_token");
          localStorage.removeItem("aa_user");
          setIsAuthorized(false);
          router.replace("/signin");
          return;
        }

        const userRole = localUser.role || localUser.roles?.[0];
        const hasLocalAdminRole =
          userRole === "admin" ||
          userRole === "super_admin" ||
          (localUser.roles?.some((role) => ["admin", "super_admin", "editor", "supervisor"].includes(role)) ?? false);

        if (!localUser || !hasLocalAdminRole) {
          setAuthError(
            "Access Denied: Administrator role required."
          );
          setIsAuthorized(false);
          setTimeout(() => router.replace("/signin"), 2000);
          return;
        }

        // Backend verification — validate token is still active
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${apiUrl}/api/v1/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        if (res.status === 401) {
          // Only an explicit unauthorized response invalidates the stored token.
          localStorage.removeItem("aa_token");
          localStorage.removeItem("aa_user");
          setIsAuthorized(false);
          router.replace(`/signin?redirect=${encodeURIComponent(pathname)}&reason=session_expired`);
          return;
        }

        if (!res.ok) {
          setAuthError(`The session could not be verified (API returned HTTP ${res.status}). Check the Laravel API and try signing in again.`);
          setIsAuthorized(false);
          return;
        }

        const data: { user?: { role?: string; roles?: string[] } } = await res.json();
        const serverUser = data.user;
        const serverRole = serverUser?.role || serverUser?.roles?.[0];
        const hasServerAdminRole =
          serverRole === "admin" ||
          serverRole === "super_admin" ||
          (serverUser?.roles?.some((role) => ["admin", "super_admin", "editor", "supervisor"].includes(role)) ?? false);

        if (!serverUser || !hasServerAdminRole) {
          setAuthError("Access Denied: Administrator privileges required.");
          setIsAuthorized(false);
          setTimeout(() => router.replace("/signin"), 2000);
          return;
        }

        // Keep localStorage in sync with server data
        localStorage.setItem("aa_user", JSON.stringify(serverUser));
        setIsAuthorized(true);
      } catch {
        // Fail closed on network/auth verification error so localStorage cannot be spoofed
        setAuthError("Unable to verify session. Redirecting to sign in...");
        setIsAuthorized(false);
        router.replace("/signin");
      }
    };

    verifyAuth();
  }, [pathname, isPublicHome, router]);

  // If on the public homepage, render immediately without sidebar or admin layout
  if (isPublicHome) {
    return <div className="min-h-screen bg-white">{children}</div>;
  }

  // Verifying auth — show loading gate
  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center text-2xl font-bold mb-4 shadow-xs animate-pulse">
          🔒
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Verifying Administrator Privileges...
        </h2>
        <p className="text-sm text-gray-500 max-w-sm mb-6">
          This area is restricted to authorized Arab Academy administrators.
          Checking your session...
        </p>
        <button
          onClick={() => router.replace("/signin")}
          className="px-5 py-2 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-xs transition-colors"
        >
          Go to Sign In Page
        </button>
      </div>
    );
  }

  // Unauthorized — show error state before redirect
  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl font-bold mb-4 shadow-xs">
          🚫
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {authError || "Access Denied"}
        </h2>
        <p className="text-sm text-gray-500 max-w-sm mb-6">
          Redirecting to sign in page...
        </p>
        <button
          onClick={() => router.replace("/signin")}
          className="px-5 py-2 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl shadow-xs transition-colors"
        >
          Sign In Now
        </button>
      </div>
    );
  }

  // Dynamic class for main content margin based on sidebar state
  // Logical `ms-*` so the offset follows the sidebar in both LTR and RTL.
  const mainContentMargin = isMobileOpen
    ? "ms-0"
    : isExpanded || isHovered
    ? "lg:ms-[290px]"
    : "lg:ms-[90px]";

  // Fullscreen standalone view for Visual Page Builder
  if (pathname?.includes("/builder")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen xl:flex bg-gray-50 dark:bg-gray-950">
      {/* Sidebar and Backdrop */}
      <AppSidebar />
      <Backdrop />
      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
      >
        {/* Header */}
        <AppHeader />
        {/* Page Content */}
        <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">{children}</div>
      </div>
    </div>
  );
}
