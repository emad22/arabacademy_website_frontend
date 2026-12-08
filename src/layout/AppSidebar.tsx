"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/utils";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { useSidebar } from "../context/SidebarContext";
import SidebarWidget from "./SidebarWidget";

// ── Line icons (inline SVG, inherit currentColor) ───────────────────────────
const ICONS = {
  dashboard: (<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  file: (<><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><path d="M14 2v6h6" /></>),
  menu: <path d="M4 6h16M4 12h16M4 18h10" />,
  palette: (<><circle cx="13.5" cy="6.5" r=".6" /><circle cx="17.5" cy="10.5" r=".6" /><circle cx="8.5" cy="7.5" r=".6" /><circle cx="6.5" cy="12.5" r=".6" /><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.43-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z" /></>),
  image: (<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></>),
  sliders: <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />,
  pen: (<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></>),
  folder: <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />,
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  star: <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />,
  help: (<><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" /></>),
  form: (<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01" /></>),
  book: (<><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>),
  play: (<><circle cx="12" cy="12" r="10" /><path d="m10 8 6 4-6 4V8z" /></>),
  zap: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />,
  checks: <path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8" />,
  exam: (<><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><path d="M14 2v6h6M9 15l2 2 4-4" /></>),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  cap: (<><path d="M22 10 12 5 2 10l10 5 10-5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>),
  board: <path d="M2 3h20M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3M12 16v4M8 20h8" />,
  package: (<><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></>),
  tag: <path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.42 0l8.58-8.58a1 1 0 0 0 0-1.42zM7 7h.01" />,
  bag: <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" />,
  card: (<><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>),
  percent: (<><path d="M19 5 5 19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  target: (<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>),
  chart: (<><path d="M3 3v18h18" /><path d="M18 17V9M13 17V5M8 17v-3" /></>),
  search: (<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>),
} as const;

type IconName = keyof typeof ICONS;

const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {ICONS[name]}
  </svg>
);

type NavItem = { key: string; label: string; path: string; icon: IconName; permission?: string };
type NavGroup = { group: string; items: NavItem[] };

// ── Navigation: flat, grouped, permission-gated ──────────────────────────────
const NAV_GROUPS: NavGroup[] = [
  {
    group: "",
    items: [{ key: "dashboard", label: "Dashboard", path: "/dashboard", icon: "dashboard" }],
  },
  {
    group: "Website",
    items: [
      { key: "pages", label: "Pages", path: "/admin/pages", icon: "file", permission: "pages.view" },
      { key: "menus", label: "Menus", path: "/admin/menus", icon: "menu", permission: "menus.view" },
      { key: "appearance", label: "Appearance", path: "/admin/appearance", icon: "palette", permission: "pages.edit" },
      { key: "media", label: "Media Library", path: "/admin/media", icon: "image", permission: "media.view" },
      { key: "siteSettings", label: "Settings", path: "/admin/settings", icon: "sliders", permission: "settings.view" },
    ],
  },
  {
    group: "Content",
    items: [
      { key: "blog", label: "Blog Posts", path: "/admin/posts", icon: "pen", permission: "posts.view" },
      { key: "post-categories", label: "Blog Categories", path: "/admin/post-categories", icon: "folder", permission: "posts.view" },
      { key: "comments", label: "Comments", path: "/admin/comments", icon: "message", permission: "posts.edit" },
      { key: "testimonials", label: "Testimonials", path: "/admin/testimonials", icon: "star", permission: "testimonials.view" },
      { key: "faqs", label: "FAQs", path: "/admin/faqs", icon: "help", permission: "faqs.view" },
      { key: "forms", label: "Forms", path: "/admin/forms", icon: "form", permission: "forms.view" },
    ],
  },
  {
    group: "Learning",
    items: [
      { key: "courses", label: "Courses", path: "/admin/courses", icon: "book", permission: "courses.view" },
      { key: "lessons", label: "Lessons", path: "/admin/lessons", icon: "play", permission: "courses.view" },
      { key: "activities", label: "Activities", path: "/admin/activities", icon: "zap", permission: "courses.view" },
      { key: "questions", label: "Questions", path: "/admin/questions", icon: "checks", permission: "courses.view" },
      { key: "exams", label: "Exams", path: "/admin/exams", icon: "exam", permission: "courses.view" },
    ],
  },
  {
    group: "People",
    items: [
      { key: "admin-users", label: "Admin Users", path: "/admin/users", icon: "shield", permission: "users.view" },
      { key: "students", label: "Students", path: "/admin/customers", icon: "cap", permission: "students.view-all" },
      { key: "teachers", label: "Teachers", path: "/admin/teachers", icon: "board", permission: "teachers.view" },
    ],
  },
  {
    group: "Commerce",
    items: [
      { key: "products", label: "Products", path: "/admin/products", icon: "package", permission: "courses.view" },
      { key: "pricing", label: "Pricing", path: "/admin/pricing", icon: "tag", permission: "courses.view" },
      { key: "orders", label: "Orders", path: "/admin/orders", icon: "bag", permission: "payments.view" },
      { key: "payments", label: "Payments", path: "/admin/payments", icon: "card", permission: "payments.view" },
      { key: "coupons", label: "Coupons", path: "/admin/coupons", icon: "percent", permission: "coupons.view" },
    ],
  },
  {
    group: "Operations",
    items: [
      { key: "appointments", label: "Appointments", path: "/appointment-plus", icon: "calendar", permission: "appointments.view-all" },
      { key: "alpt", label: "ALPT", path: "/admin/alpt", icon: "target", permission: "academic.view" },
      { key: "reports", label: "Reports", path: "/admin/reports", icon: "chart", permission: "reports.view" },
      { key: "seo", label: "SEO", path: "/admin/seo", icon: "search", permission: "settings.view" },
    ],
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  // Read effective permissions and roles directly from cached auth user (zero flash / zero network)
  const [userPermissions, setUserPermissions] = useState<string[] | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("aa_user");
      if (stored) {
        const u = JSON.parse(stored);
        const roles = Array.isArray(u?.roles) ? u.roles : [u?.role].filter(Boolean);
        if (roles.includes("super_admin") || u?.role === "super_admin") {
          setIsSuperAdmin(true);
        }
        if (Array.isArray(u?.permissions)) {
          setUserPermissions(u.permissions);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const isItemAllowed = useCallback(
    (item: NavItem) => {
      if (!item.permission || isSuperAdmin) return true;
      if (userPermissions === null) return true; // keep visible until permissions load
      return userPermissions.includes(item.permission);
    },
    [isSuperAdmin, userPermissions]
  );

  const isActive = useCallback(
    (path: string) => pathname === path || pathname.startsWith(path + "/"),
    [pathname]
  );

  const expanded = isExpanded || isHovered || isMobileOpen;

  const renderItem = (item: NavItem) => {
    const active = isActive(item.path);
    return (
      <li key={item.key}>
        <Link
          href={item.path}
          title={!expanded ? item.label : undefined}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative flex items-center gap-3 rounded-lg py-2 text-[13.5px] font-medium outline-none transition-colors duration-150",
            "focus-visible:ring-2 focus-visible:ring-brand-500/40",
            expanded ? "px-3" : "justify-center px-0",
            active
              ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-100"
          )}
        >
          {active && (
            <span className="absolute inset-y-1.5 start-0 w-[3px] rounded-e-full bg-brand-500" />
          )}
          <span className={cn(!active && "text-gray-400 group-hover:text-gray-600")}>
            <Icon name={item.icon} />
          </span>
          {expanded && <span className="truncate">{item.label}</span>}
        </Link>
      </li>
    );
  };

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-50 flex h-full flex-col border-r border-gray-200 bg-white text-gray-900 transition-all duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900",
        "rtl:right-0 rtl:left-auto rtl:border-r-0 rtl:border-l",
        expanded ? "w-72.5" : "w-22.5",
        isMobileOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full",
        "xl:translate-x-0 xl:rtl:translate-x-0"
      )}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex h-[72px] shrink-0 items-center border-b border-gray-100 dark:border-gray-800",
          expanded ? "px-6" : "justify-center"
        )}
      >
        <Link href="/" aria-label="Arab Academy">
          {expanded ? (
            <>
              <Image className="dark:hidden" src="/images/logo/logo.jpg" alt="Arab Academy"
                width={500} height={125} priority
                style={{ width: "auto", height: "44px", objectFit: "contain" }} />
              <Image className="hidden dark:block" src="/images/logo/logo-dark.jpg" alt="Arab Academy"
                width={500} height={125} priority
                style={{ width: "auto", height: "44px", objectFit: "contain" }} />
            </>
          ) : (
            <Image src="/images/logo/logo.jpg" alt="Arab Academy"
              width={44} height={44} priority
              style={{ width: "40px", height: "40px", objectFit: "contain" }} />
          )}
        </Link>
      </div>

      {/* Scrollable nav */}
      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-4 py-4">
        <nav aria-label="Main">
          <div className="flex flex-col gap-5">
            {NAV_GROUPS.map((g, gi) => (
              <section key={g.group || `g-${gi}`}>
                {g.group && expanded && (
                  <h2 className="mb-1.5 px-3 text-xs font-semibold text-gray-400 dark:text-gray-500">
                    {g.group}
                  </h2>
                )}
                {g.group && !expanded && (
                  <div className="mx-auto mb-3 h-px w-8 bg-gray-200 dark:bg-gray-800" />
                )}
                <ul className="flex flex-col gap-0.5">
                  {g.items.filter(isItemAllowed).map(renderItem)}
                </ul>
              </section>
            ))}
          </div>
        </nav>

        {expanded && (
          <div className="mt-auto pt-6">
            <SidebarWidget />
          </div>
        )}
      </div>
    </aside>
  );
};

export default AppSidebar;