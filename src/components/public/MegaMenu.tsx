"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import type { MenuItemData } from "@/types/menu";

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

/** Arrow chevron — rotates when panel is open */
function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${open ? "rotate-180 text-brand-500" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

/** A badge pill */
function Badge({ label }: { label: string }) {
  return (
    <span className="ms-2 inline-flex items-center rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-semibold text-white leading-none">
      {label}
    </span>
  );
}

/** Icon renderer — renders a named icon or falls back to a dot */
function ItemIcon({ name }: { name?: string }) {
  if (!name) return null;
  // If it looks like a URL / path render an <img>
  if (name.startsWith("/") || name.startsWith("http")) {
    return <img src={name} alt="" className="w-4 h-4 object-contain shrink-0" />;
  }
  // Otherwise render as text (emoji, ligature icon, etc.)
  return <span className="text-base leading-none shrink-0">{name}</span>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Simple Dropdown (display_type === "dropdown")
// ─────────────────────────────────────────────────────────────────────────────

function DropdownPanel({ item, onClose }: { item: MenuItemData; onClose: () => void }) {
  const radius = item.settings?.border_radius;
  const radiusClass =
    radius === "none"
      ? "rounded-none"
      : radius === "sm"
      ? "rounded-md"
      : radius === "lg"
      ? "rounded-2xl"
      : radius === "full"
      ? "rounded-3xl"
      : "rounded-xl";

  return (
    <div className="absolute top-full start-0 w-64 pt-2 z-50">
      <div className={`bg-white shadow-2xl border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2 duration-150 ${radiusClass}`}>
        {item.children?.map((sub) => (
          <Link
            key={sub.id ?? sub.title}
            href={(sub.url ?? "#") as any}
            target={sub.target ?? "_self"}
            onClick={onClose}
            className="group flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:text-brand-500 hover:bg-brand-50 transition-colors"
          >
            <ItemIcon name={sub.icon} />
            <span className="flex-1">{sub.title}</span>
            {sub.badge && <Badge label={sub.badge} />}
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Mega Panel (display_type === "mega")
// ─────────────────────────────────────────────────────────────────────────────

const COLS_CLASS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

function MegaPanel({
  item,
  onClose,
  containerRef,
}: {
  item: MenuItemData;
  onClose: () => void;
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const s = item.settings ?? {};
  const colsCount = s.columns ?? 4;
  const colsClass = COLS_CLASS[colsCount] ?? "grid-cols-4";
  const featured = s.featured;
  const hasFeatured = !!(featured?.image || featured?.title);
  const featuredRight = featured?.position !== "left";

  const radius = s.border_radius;
  const panelBorderRadius =
    radius === "none"
      ? "0"
      : radius === "sm"
      ? "0 0 8px 8px"
      : radius === "lg"
      ? "0 0 24px 24px"
      : radius === "full"
      ? "0 0 32px 32px"
      : "0 0 16px 16px";

  // Use CSS sticky positioning so the panel naturally sits under the header
  // without reading getBoundingClientRect() during render.
  return (
    <div
      className="fixed inset-x-0 z-50 mt-0"
      style={{ top: "var(--header-height, 108px)" }}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 -z-10"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        className="relative mx-auto animate-in fade-in slide-in-from-top-3 duration-200"
        style={{
          maxWidth: s.width === "full" ? "100%" : "80rem",
          background: s.background ?? undefined,
        }}
      >
        <div
          className="bg-white shadow-2xl border-t-2 border-brand-500"
          style={{ borderRadius: panelBorderRadius }}
        >
          <div className="px-8 py-7">
            <div
              className={`grid gap-8 ${
                hasFeatured
                  ? featuredRight
                    ? "grid-cols-[1fr_240px]"
                    : "grid-cols-[240px_1fr]"
                  : ""
              }`}
            >
              {/* Columns area */}
              {hasFeatured && !featuredRight && <FeaturedBlock featured={featured} onClose={onClose} />}

              <div className={`grid ${colsClass} gap-6`}>
                {item.children?.map((col) => (
                  <MegaColumn key={col.id ?? col.title} col={col} onClose={onClose} />
                ))}
              </div>

              {hasFeatured && featuredRight && <FeaturedBlock featured={featured} onClose={onClose} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A single column (is_heading item + its children links) */
function MegaColumn({ col, onClose }: { col: MenuItemData; onClose: () => void }) {
  return (
    <div className="space-y-1">
      {/* Column heading */}
      {col.is_heading || !col.url || col.url === "#" ? (
        <div className="flex items-center gap-2 mb-3">
          {col.image && (
            <img src={col.image} alt={col.title} className="w-5 h-5 rounded object-cover shrink-0" />
          )}
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{col.title}</span>
        </div>
      ) : (
        <Link
          href={col.url as any}
          target={col.target}
          onClick={onClose}
          className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-brand-500 transition-colors"
        >
          <ItemIcon name={col.icon} />
          <span>{col.title}</span>
        </Link>
      )}

      {/* Links inside the column */}
      <ul className="space-y-0.5">
        {col.children?.map((link) => (
          <li key={link.id ?? link.title}>
            <Link
              href={(link.url ?? "#") as any}
              target={link.target ?? "_self"}
              onClick={onClose}
              className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-600 transition-colors"
            >
              <ItemIcon name={link.icon} />
              <span className="flex-1 leading-snug">
                {link.title}
                {link.description && (
                  <span className="block text-xs text-gray-400 mt-0.5 group-hover:text-brand-400">
                    {link.description}
                  </span>
                )}
              </span>
              {link.badge && <Badge label={link.badge} />}
            </Link>

            {/* Sub-links (depth 4) */}
            {link.children && link.children.length > 0 && (
              <ul className="mt-0.5 ms-7 space-y-0.5 border-s border-gray-100 ps-3">
                {link.children.map((sub) => (
                  <li key={sub.id ?? sub.title}>
                    <Link
                      href={(sub.url ?? "#") as any}
                      target={sub.target ?? "_self"}
                      onClick={onClose}
                      className="block py-1.5 text-xs text-gray-500 hover:text-brand-500 transition-colors"
                    >
                      {sub.title}
                      {sub.badge && <Badge label={sub.badge} />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Featured promo block (image + title + CTA) */
function FeaturedBlock({
  featured,
  onClose,
}: {
  featured: NonNullable<MenuItemData["settings"]>["featured"];
  onClose: () => void;
}) {
  if (!featured) return null;
  return (
    <div className="rounded-xl overflow-hidden border border-gray-100 flex flex-col">
      {featured.image && (
        <div className="relative h-36 shrink-0 overflow-hidden">
          <img
            src={featured.image}
            alt={featured.title ?? ""}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-4 flex flex-col flex-1 bg-gradient-to-b from-brand-50 to-white">
        {featured.title && (
          <p className="text-sm font-semibold text-gray-800 leading-snug mb-1">{featured.title}</p>
        )}
        {featured.description && (
          <p className="text-xs text-gray-500 mb-3 flex-1">{featured.description}</p>
        )}
        {featured.button_url && featured.button_text && (
          <Link
            href={featured.button_url as any}
            onClick={onClose}
            className="mt-auto inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-600 transition-colors"
          >
            {featured.button_text}
          </Link>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MobileMenuItem — recursive accordion
// ─────────────────────────────────────────────────────────────────────────────

function MobileMenuItem({ item, depth = 0, onClose }: { item: MenuItemData; depth?: number; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  const isCoursesMega = item.display_type === "courses_mega";
  const coursesPrograms = item.settings?.courses_mega?.programs ?? [];
  const hasChildren = (item.children?.length ?? 0) > 0 || (isCoursesMega && coursesPrograms.length > 0);
  const isHeading = item.is_heading || !item.url || item.url === "#";
  const indentClass = depth === 0 ? "ms-4" : "ms-6";

  return (
    <div>
      <div className="flex items-center">
        {isHeading ? (
          <span
            className={`flex-1 flex items-center gap-2 py-2 text-sm font-medium rounded-md select-none ${
              depth === 0
                ? "px-3 text-gray-800"
                : depth === 1 && item.is_heading
                ? "px-3 text-xs font-bold uppercase tracking-widest text-gray-400"
                : "px-6 text-gray-600"
            }`}
          >
            <ItemIcon name={item.icon} />
            {item.title}
            {item.badge && <Badge label={item.badge} />}
          </span>
        ) : (
          <Link
            href={(item.url ?? "#") as any}
            target={item.target}
            onClick={() => { if (!hasChildren) onClose(); }}
            className={`flex-1 flex items-center gap-2 py-2 text-sm font-medium rounded-md transition-colors ${
              depth === 0
                ? "px-3 text-gray-800 hover:bg-brand-50 hover:text-brand-500"
                : "px-6 text-gray-600 hover:text-brand-500"
            }`}
          >
            <ItemIcon name={item.icon} />
            {item.title}
            {item.badge && <Badge label={item.badge} />}
          </Link>
        )}
        {hasChildren && (
          <button
            onClick={() => setOpen(!open)}
            className="p-2 text-gray-400 hover:text-brand-500 transition-colors"
            aria-label={open ? "Collapse" : "Expand"}
          >
            <Chevron open={open} />
          </button>
        )}
      </div>
      {hasChildren && open && (
        <div className={`border-s-2 ${indentClass} border-gray-100`}>
          {item.children?.map((child) => (
            <MobileMenuItem key={child.id ?? child.title} item={child} depth={depth + 1} onClose={onClose} />
          ))}

          {isCoursesMega && coursesPrograms.map((prog) => (
            <div key={prog.id} className="py-1">
              <Link
                href={(prog.viewAllLink || "/courses") as any}
                onClick={onClose}
                className="block px-6 py-1.5 text-sm font-medium text-gray-700 hover:text-brand-500"
              >
                <span className="me-1.5">{prog.emoji}</span> {prog.title}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main NavItem — desktop top-level item
// ─────────────────────────────────────────────────────────────────────────────

import CoursesMegaMenu from "./CoursesMegaMenu";

export function NavItem({
  item,
  headerRef,
}: {
  item: MenuItemData;
  headerRef: React.RefObject<HTMLElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const type = item.display_type ?? (item.children?.length ? "dropdown" : "link");
  const isCourses = type === "courses_mega";

  const handleEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setOpen(true);
  };

  const handleLeave = () => {
    timerRef.current = setTimeout(() => setOpen(false), 180);
  };

  const close = () => setOpen(false);

  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      buttonRef.current?.focus(); // return focus to trigger button
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    // Only close when focus truly leaves the whole NavItem (not moving to a child)
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setOpen(false);
    }
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const radius = item.settings?.border_radius;
  const itemRadiusClass =
    radius === "none"
      ? "rounded-none"
      : radius === "sm"
      ? "rounded-sm"
      : radius === "lg"
      ? "rounded-xl"
      : radius === "full"
      ? "rounded-full px-4"
      : "rounded-md";

  if (type === "link") {
    return (
      <Link
        href={(item.url ?? "#") as any}
        target={item.target ?? "_self"}
        className={`px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-500 transition-colors flex items-center gap-1.5 hover:bg-brand-50/60 ${itemRadiusClass} ${item.css_class ?? ""}`}
      >
        <ItemIcon name={item.icon} />
        {item.title}
        {item.badge && <Badge label={item.badge} />}
      </Link>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        className={`px-3 py-2 text-sm font-medium transition-colors flex items-center gap-1.5 bg-transparent border-0 shadow-none outline-none hover:bg-brand-50/60 ${itemRadiusClass} ${
          open ? "text-[#9C2444] bg-rose-50/60 font-semibold" : "text-gray-700 hover:text-brand-500"
        } ${item.css_class ?? ""}`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <ItemIcon name={item.icon} />
        {item.title}
        {item.badge && <Badge label={item.badge} />}
        <Chevron open={open} />
      </button>

      {open && isCourses && <CoursesMegaMenu onClose={close} containerRef={headerRef} settings={item.settings?.courses_mega as any} />}
      {open && !isCourses && type === "dropdown" && <DropdownPanel item={item} onClose={close} />}
      {open && !isCourses && type === "mega" && <MegaPanel item={item} onClose={close} containerRef={headerRef} />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Exports for mobile use
// ─────────────────────────────────────────────────────────────────────────────
export { MobileMenuItem };
