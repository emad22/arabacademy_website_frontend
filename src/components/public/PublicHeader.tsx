"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import type { MenuItemData } from "@/types/menu";
import { MobileMenuItem, NavItem } from "./MegaMenu";

// ─────────────────────────────────────────────────────────────────────────────
// Action button types & helpers (unchanged from original)
// ─────────────────────────────────────────────────────────────────────────────

export interface HeaderActionButton {
  id?: string;
  label: string;
  url: string;
  target?: string;
  style?: "primary" | "secondary" | "accent" | "outline" | "dark" | "emerald" | string;
  enabled: boolean | string;
}

interface PublicHeaderProps {
  initialSettings?: Record<string, any> | null;
  initialMenuItems?: MenuItemData[] | null;
}

export const DEFAULT_HEADER_ACTION_BUTTONS: HeaderActionButton[] = [
  { id: "btn_free_lesson", label: "Free Lesson", url: "/appointment-plus?service=free-lesson", target: "_self", style: "accent", enabled: true },
  { id: "btn_signup",      label: "Sign Up",     url: "/signup",  target: "_self", style: "primary",   enabled: true },
  { id: "btn_login",       label: "Login",       url: "/signin",  target: "_self", style: "outline",   enabled: true },
  { id: "btn_alpt",        label: "ALPT Login",  url: "https://alpt.arabacademy.com", target: "_blank", style: "secondary", enabled: true },
];

export function parseActionButtons(d: Record<string, any> | null | undefined): HeaderActionButton[] {
  if (!d) return DEFAULT_HEADER_ACTION_BUTTONS;

  let customButtons: HeaderActionButton[] | null = null;
  if (d.header_action_buttons) {
    if (Array.isArray(d.header_action_buttons)) {
      customButtons = d.header_action_buttons;
    } else if (typeof d.header_action_buttons === "string") {
      try {
        const parsed = JSON.parse(d.header_action_buttons);
        if (Array.isArray(parsed)) customButtons = parsed;
      } catch { /* ignore */ }
    }
  }

  if (customButtons && customButtons.length > 0) {
    return customButtons.map((b, idx) => ({
      id: b.id || `btn_${idx}`,
      label: b.label || "Action",
      url: b.url || "#",
      target: b.target || "_self",
      style: b.style || "primary",
      enabled: b.enabled === true || b.enabled === "1" || b.enabled === "true",
    }));
  }

  const fallback: HeaderActionButton[] = [];
  if (d.header_signup_enabled === "1" || d.header_signup_enabled === true || d.header_signup_enabled === undefined)
    fallback.push({ id: "btn_signup", label: d.header_signup_text || "Sign Up", url: d.header_signup_url || "/signup", target: "_self", style: "primary", enabled: true });
  if (d.header_login_enabled === "1" || d.header_login_enabled === true || d.header_login_enabled === undefined)
    fallback.push({ id: "btn_login", label: d.header_login_text || "Login", url: d.header_login_url || "/signin", target: "_self", style: "outline", enabled: true });
  if (d.header_alpt_enabled === "1" || d.header_alpt_enabled === true || d.header_alpt_enabled === undefined)
    fallback.push({ id: "btn_alpt", label: d.header_alpt_text || "ALPT Login", url: d.header_alpt_url || d.alpt_login_url || "https://alpt.arabacademy.com", target: d.header_alpt_target || "_blank", style: "secondary", enabled: true });

  return fallback.length > 0 ? fallback : DEFAULT_HEADER_ACTION_BUTTONS;
}

export function getActionButtonClass(style?: string): string {
  switch (style) {
    case "accent":    return "bg-amber-500 hover:bg-amber-600 text-white shadow-xs border border-amber-600/20";
    case "emerald":   return "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs";
    case "secondary": return "bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 shadow-xs";
    case "outline":   return "bg-transparent hover:bg-gray-100 text-gray-700 border border-gray-300 shadow-xs";
    case "dark":      return "bg-slate-900 hover:bg-slate-800 text-white shadow-xs";
    case "primary":
    default:          return "bg-brand-500 hover:bg-brand-600 text-white shadow-xs";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PublicHeader
// ─────────────────────────────────────────────────────────────────────────────

export default function PublicHeader({ initialSettings, initialMenuItems }: PublicHeaderProps = {}) {
  const headerRef = useRef<HTMLElement>(null);

  const [actionButtons, setActionButtons] = useState<HeaderActionButton[]>(parseActionButtons(initialSettings));
  const [logoUrl, setLogoUrl]             = useState<string>(initialSettings?.logo_light_url ?? "");
  const [menuItems, setMenuItems]         = useState<MenuItemData[]>(initialMenuItems ?? []);
  const [isReady, setIsReady]             = useState(Boolean(initialSettings));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Search modal state
  const [searchOpen, setSearchOpen]       = useState(false);
  const [searchQuery, setSearchQuery]     = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{ title: string; url: string; kind: "Course" | "Article" }[]>([]);

  // Close mobile drawer or search modal on Escape; Ctrl/Cmd+K opens search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Lock body scroll when mobile drawer or search modal is open
  useEffect(() => {
    if (mobileMenuOpen || searchOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen, searchOpen]);

  // Debounced public search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || q.length < 2) {
      setSearchResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
      try {
        const [coursesRes, postsRes] = await Promise.all([
          fetch(`${apiUrl}/api/v1/public/courses?search=${encodeURIComponent(q)}&per_page=5`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch(`${apiUrl}/api/v1/public/posts?search=${encodeURIComponent(q)}&per_page=5`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        if (cancelled) return;

        const items: { title: string; url: string; kind: "Course" | "Article" }[] = [];
        const courses = coursesRes?.data?.data ?? coursesRes?.data ?? [];
        if (Array.isArray(courses)) {
          for (const c of courses.slice(0, 5)) {
            if (c?.title && c?.slug) items.push({ title: c.title, url: `/courses/${c.slug}`, kind: "Course" });
          }
        }
        const posts = postsRes?.data?.data ?? postsRes?.data ?? [];
        if (Array.isArray(posts)) {
          for (const p of posts.slice(0, 5)) {
            if (p?.title && p?.slug) items.push({ title: p.title, url: `/blog/${p.slug}`, kind: "Article" });
          }
        }
        setSearchResults(items);
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  // Keep --header-height CSS variable in sync so MegaPanel positions correctly
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const update = () => {
      document.documentElement.style.setProperty(
        "--header-height",
        `${header.offsetHeight}px`
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // Fetch settings & menu from API only if not supplied via initial props
  useEffect(() => {
    // Clean up any stale localStorage menu to prevent flash of obsolete navigation
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("aa_public_header_menu");
      } catch { /* ignore */ }
    }

    // If both are already provided by server props, avoid redundant client fetches
    if (initialSettings && initialMenuItems && initialMenuItems.length > 0) {
      setIsReady(true);
      return;
    }

    const fetchData = async () => {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
      try {
        const [menuRes, settingsRes] = await Promise.all([
          fetch(`${apiUrl}/api/v1/public/menus/header_main`),
          fetch(`${apiUrl}/api/v1/public/settings`),
        ]);

        const menuJson = await menuRes.json();
        if (menuJson.success && Array.isArray(menuJson.data?.items)) {
          setMenuItems(menuJson.data.items);
        }

        const settingsJson = await settingsRes.json();
        if (settingsJson.success && settingsJson.data) {
          const d = settingsJson.data;
          setActionButtons(parseActionButtons(d));
          if (d.logo_light_url) setLogoUrl(d.logo_light_url);
          setIsReady(true);
        }
      } catch {
        if (!isReady) {
          setActionButtons(DEFAULT_HEADER_ACTION_BUTTONS);
          setLogoUrl("/images/logo/logo.jpg");
          setIsReady(true);
        }
      }
    };

    fetchData();
  }, [initialSettings, initialMenuItems]);

  const effectiveLogo  = logoUrl || "/images/logo/logo.jpg";
  const activeButtons  = actionButtons.filter((b) => b.enabled);

  return (
    <header ref={headerRef} className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      {/* Top Announcement Bar from Figma */}
      <div className="bg-[#0E1318] text-gray-300 border-b border-white/5 py-1.5 px-4 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="font-medium text-white/90">Courses, bookings & ALPT in one account</span>
          <span className="text-gray-400 hidden sm:inline">One free lesson per email · no payment</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            {effectiveLogo ? (
              <img
                src={effectiveLogo}
                alt="Arab Academy — The trusted way to learn Arabic"
                className="h-11 w-auto max-w-[220px] object-contain transition-opacity duration-200"
              />
            ) : (
              <div className="w-36 h-10 bg-gray-100 rounded-md animate-pulse" />
            )}
          </Link>

          {/* Desktop Navigation — uses NavItem which handles link / dropdown / mega */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {menuItems.map((item) => (
              <NavItem key={item.id ?? item.title} item={item} headerRef={headerRef} />
            ))}
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden sm:flex items-center gap-2 xl:gap-2.5 min-h-[38px]">
            {isReady ? (
              activeButtons.map((btn) => {
                const isExternal = btn.url.startsWith("http") || btn.target === "_blank";
                const cls = `px-3.5 py-2 text-xs font-bold tracking-wider uppercase rounded-md shadow-xs transition-all animate-in fade-in duration-200 inline-flex items-center justify-center ${getActionButtonClass(btn.style)}`;
                return isExternal ? (
                  <a key={btn.id ?? btn.label} href={btn.url} target={btn.target ?? "_blank"} rel="noopener noreferrer" className={cls}>
                    {btn.label}
                  </a>
                ) : (
                  <Link key={btn.id ?? btn.label} href={btn.url as any} target={btn.target} className={cls}>
                    {btn.label}
                  </Link>
                );
              })
            ) : (
              <div className="w-24 h-8 opacity-0" />
            )}

            {/* Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search (Ctrl+K)"
              className="p-2 text-gray-600 hover:text-brand-500 hover:bg-gray-50 rounded-md transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>

          {/* Mobile hamburger */}
          <div className="flex lg:hidden items-center gap-2">
            {isReady && activeButtons.length > 0 && (
              <Link href={activeButtons[0].url as any} className={`px-3 py-1.5 text-xs font-bold rounded-md ${getActionButtonClass(activeButtons[0].style)}`}>
                {activeButtons[0].label}
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-600 hover:text-brand-500"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[var(--header-height,80px)] bottom-0 z-50 bg-black/30 backdrop-blur-xs animate-in fade-in duration-150" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="h-full max-h-[calc(100vh-var(--header-height,80px))] overflow-y-auto border-t border-gray-100 bg-white shadow-xl animate-in slide-in-from-top-2 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-7xl mx-auto px-4 py-4 space-y-2">
              {/* Mobile Search bar */}
              <div className="pb-2 border-b border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSearchOpen(true);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search courses &amp; articles…
                </button>
              </div>

              {menuItems.map((item) => (
                <MobileMenuItem key={item.id ?? item.title} item={item} onClose={() => setMobileMenuOpen(false)} />
              ))}

              {isReady && activeButtons.length > 0 && (
                <div className="pt-3 flex flex-col gap-2">
                  {activeButtons.map((btn) => {
                    const isExternal = btn.url.startsWith("http") || btn.target === "_blank";
                    const cls = `w-full text-center py-2.5 text-sm font-bold rounded-md transition-all ${getActionButtonClass(btn.style)}`;
                    return isExternal ? (
                      <a key={btn.id ?? btn.label} href={btn.url} target={btn.target ?? "_blank"} rel="noopener noreferrer" onClick={() => setMobileMenuOpen(false)} className={cls}>
                        {btn.label}
                      </a>
                    ) : (
                      <Link key={btn.id ?? btn.label} href={btn.url as any} target={btn.target} onClick={() => setMobileMenuOpen(false)} className={cls}>
                        {btn.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-gray-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
              <svg className="w-5 h-5 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Arabic courses, articles, or topics…"
                className="flex-1 text-sm text-gray-800 placeholder-gray-400 outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded border border-gray-200"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3">
              {searchLoading ? (
                <p className="text-xs text-gray-400 text-center py-6">Searching…</p>
              ) : searchQuery.trim().length < 2 ? (
                <div className="space-y-1">
                  <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Quick Links</p>
                  {[
                    { label: "All Arabic Courses", url: "/courses" },
                    { label: "Book a Free Trial Lesson", url: "/appointment-plus?service=free-lesson" },
                    { label: "Blog & Learning Resources", url: "/blog" },
                  ].map((q) => (
                    <Link
                      key={q.url}
                      href={q.url as any}
                      onClick={() => setSearchOpen(false)}
                      className="block px-3 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-600 rounded-lg transition-colors"
                    >
                      {q.label}
                    </Link>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-6">No matching courses or articles found.</p>
              ) : (
                <div className="space-y-1">
                  {searchResults.map((res) => (
                    <Link
                      key={`${res.kind}-${res.url}`}
                      href={res.url as any}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 text-sm text-gray-800 hover:bg-brand-50 hover:text-brand-600 rounded-lg transition-colors"
                    >
                      <span className="font-medium truncate">{res.title}</span>
                      <span className="ms-2 shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                        {res.kind}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
