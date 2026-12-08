"use client";

import { useEffect, useMemo, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import type { DragStartEvent, DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  height,
  countAll,
  findPath,
  findNode,
  isDescendant,
  getVisibleKeys,
  addChildTo,
  outdentNode,
  cloneTree,
  hasEmptyTitle,
} from "@/lib/menuTree";
import { apiFetch } from "@/lib/apiFetch";
import {
  HeaderActionButton,
  DEFAULT_HEADER_ACTION_BUTTONS,
  parseActionButtons,
  getActionButtonClass,
} from "@/components/public/PublicHeader";

import type {
  DisplayType,
  MegaFeatured as Featured,
  CourseLevelItem,
  CoursesProgram,
  CoursesMegaSettings,
} from "@/types/menu";
import { DEFAULT_COURSES_MEGA } from "@/types/menu";

interface MenuSettings {
  columns?: number;
  width?: "auto" | "container" | "full";
  featured?: Featured;
  courses_mega?: CoursesMegaSettings;
  border_radius?: "none" | "sm" | "md" | "lg" | "xl" | "full";
}
interface MenuItem {
  _k: string; // client-only key, stripped before saving
  id?: number;
  title: string;
  url: string;
  type?: string;
  linkable_id?: number | null;
  display_type?: DisplayType;
  badge?: string | null;
  icon?: string | null;
  image?: string | null;
  description?: string | null;
  target?: string | null;
  css_class?: string | null;
  is_heading?: boolean;
  is_active?: boolean;
  is_broken?: boolean;
  settings?: MenuSettings | null;
  order: number;
  children: MenuItem[];
}
interface Menu {
  id: number;
  name: string;
  location: string;
  is_active: boolean;
}

export interface LinkTarget {
  type: "page" | "course" | "category" | "custom";
  id?: number;
  title: string;
  url: string;
  subtitle?: string;
  group?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const MAX_DEPTH = 4; // must match MenuController::MAX_DEPTH

const DESTINATIONS = [
  { label: "Home", url: "/" },
  { label: "Courses", url: "/courses" },
  { label: "Modern Standard Arabic", url: "/courses/modern-standard-arabic" },
  { label: "Egyptian Colloquial", url: "/courses/egyptian-colloquial" },
  { label: "Arabic for Kids & Teens", url: "/courses/kids-teens" },
  { label: "Pricing & Plans", url: "/pricing" },
  { label: "How it Works", url: "/how-it-works" },
  { label: "Blog", url: "/blog" },
  { label: "About Us", url: "/about-us" },
  { label: "Contact Us", url: "/contact-us" },
  { label: "Appointment+ hub", url: "/appointment-plus" },
  { label: "Free lesson booking", url: "/appointment-plus?service=free-lesson" },
  { label: "Sign Up", url: "/signup" },
  { label: "Sign In", url: "/signin" },
  { label: "ALPT portal", url: "https://alpt.arabacademy.com" },
];

const BUTTON_PRESETS: { title: string; button: Partial<HeaderActionButton> }[] = [
  { title: "Free Lesson", button: { label: "Free Lesson", url: "/appointment-plus?service=free-lesson", style: "accent", target: "_self", enabled: true } },
  { title: "Book Trial", button: { label: "Book Trial", url: "/appointment-plus", style: "primary", target: "_self", enabled: true } },
  { title: "Sign Up", button: { label: "Sign Up", url: "/signup", style: "primary", target: "_self", enabled: true } },
  { title: "Login", button: { label: "Login", url: "/signin", style: "outline", target: "_self", enabled: true } },
  { title: "ALPT Login", button: { label: "ALPT Login", url: "https://alpt.arabacademy.com", style: "secondary", target: "_blank", enabled: true } },
];

const STYLE_OPTIONS = [
  { value: "accent", label: "Gold" },
  { value: "primary", label: "Maroon (brand)" },
  { value: "emerald", label: "Green" },
  { value: "secondary", label: "Soft maroon" },
  { value: "outline", label: "Outline" },
  { value: "dark", label: "Dark" },
];

const STYLE_HINTS: Record<DisplayType, string> = {
  link: "A single link. No panel opens.",
  dropdown: "A simple list of links under this item.",
  mega: "A wide panel with columns and an optional featured block.",
  courses_mega: "The visual Courses mega menu with programs, levels, and a promo card — built visually below.",
};

// ─────────────────────────────────────────────────────────────────────────────
// Tree helpers (all immutable)
// ─────────────────────────────────────────────────────────────────────────────
let keyCounter = 0;
const newKey = () => `k${Date.now().toString(36)}${(keyCounter++).toString(36)}`;

const makeItem = (title: string, url: string, extra: Partial<MenuItem> = {}): MenuItem => ({
  _k: newKey(),
  title,
  url,
  display_type: "link",
  is_active: true,
  order: 0,
  children: [],
  ...extra,
});

const hydrate = (items: any[] = []): MenuItem[] =>
  items.map((it, i) => ({
    ...it,
    _k: newKey(),
    is_active: it.is_active ?? true,
    display_type: it.display_type ?? (it.children?.length ? "dropdown" : "link"),
    order: i + 1,
    children: hydrate(it.children),
  }));

const dehydrate = (items: MenuItem[]): any[] =>
  items.map(({ _k, is_broken, children, ...rest }, i) => ({ ...rest, order: i + 1, children: dehydrate(children) }));

const snapshot = (items: MenuItem[], buttons: HeaderActionButton[]) => JSON.stringify([dehydrate(items), buttons]);

const patchNode = (items: MenuItem[], key: string, patch: Partial<MenuItem>): MenuItem[] =>
  items.map((x) => (x._k === key ? { ...x, ...patch } : { ...x, children: patchNode(x.children, key, patch) }));

const editList = (items: MenuItem[], key: string, op: (list: MenuItem[], i: number) => MenuItem[]): MenuItem[] => {
  const i = items.findIndex((x) => x._k === key);
  if (i >= 0) return op(items, i);
  return items.map((x) => (x.children.length ? { ...x, children: editList(x.children, key, op) } : x));
};

const live = (items: MenuItem[]) => items.filter((x) => x.is_active !== false);

// ─────────────────────────────────────────────────────────────────────────────
// Styles & small UI parts
// ─────────────────────────────────────────────────────────────────────────────
const fieldBase =
  "w-full rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white";
const field = `${fieldBase} px-3 py-2 text-sm`;
const fieldSm = `${fieldBase} px-2.5 py-1.5 text-[13px]`;
const labelCls = "mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400";
const panel = "rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900";
const btnPrimary =
  "inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-50";
const btnSecondary =
  "inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";
const btnSoft =
  "inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-[13px] font-semibold text-brand-700 transition hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20";
const iconBtn =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:pointer-events-none disabled:opacity-30 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white";
const iconBtnDanger =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30 dark:hover:bg-red-500/10";

const ICON_PATHS = {
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />,
  up: <path d="m18 15-6-6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  save: <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  check: <path d="M20 6 9 17l-5-5" />,
  alert: (<><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></>),
  copy: (<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
  indent: (<><path d="M3 6h18M11 12h10M11 18h10" /><path d="m3 9 3 3-3 3" /></>),
  outdent: (<><path d="M3 6h18M11 12h10M11 18h10" /><path d="m6 9-3 3 3 3" /></>),
  eyeOff: (<><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><path d="m1 1 22 22" /></>),
  grip: (
    <>
      <circle cx="8" cy="6" r="1.5" fill="currentColor" />
      <circle cx="8" cy="12" r="1.5" fill="currentColor" />
      <circle cx="8" cy="18" r="1.5" fill="currentColor" />
      <circle cx="16" cy="6" r="1.5" fill="currentColor" />
      <circle cx="16" cy="12" r="1.5" fill="currentColor" />
      <circle cx="16" cy="18" r="1.5" fill="currentColor" />
    </>
  ),
} as const;

const Ico = ({ name, className = "" }: { name: keyof typeof ICON_PATHS; className?: string }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
    {ICON_PATHS[name]}
  </svg>
);

const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button" role="switch" aria-checked={checked} aria-label={label} title={label}
    onClick={() => onChange(!checked)}
    className={`relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${checked ? "bg-emerald-600" : "bg-gray-300 dark:bg-gray-700"}`}
  >
    <span className={`absolute start-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4 rtl:-translate-x-4" : ""}`} />
  </button>
);

function Segmented<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-gray-300 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-950">
      {options.map((o) => (
        <button
          key={String(o.value)} type="button" role="radio" aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${o.value === value
              ? "bg-white text-brand-700 shadow-xs dark:bg-gray-800 dark:text-brand-300"
              : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Input({ value, onChange, className = "", ...rest }: {
  value?: string | null; onChange: (v: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return <input {...rest} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${field} ${className}`} />;
}

const Field = ({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) => (
  <label className={`block ${className}`}>
    <span className={labelCls}>{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
  </label>
);

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="border-t border-gray-100 pt-5 first:border-t-0 first:pt-0 dark:border-gray-800">
    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
    {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    <div className="mt-3 space-y-3">{children}</div>
  </section>
);

// ─────────────────────────────────────────────────────────────────────────────
// Live preview — shows the real panel of whatever top-level item is selected
// ─────────────────────────────────────────────────────────────────────────────
function PreviewPanel({ item, selectedKey, onSelect }: { item: MenuItem; selectedKey: string | null; onSelect: (k: string) => void }) {
  const link = (it: MenuItem) => (
    <button
      type="button" onClick={() => onSelect(it._k)}
      className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-start text-[13px] transition-colors ${it._k === selectedKey ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
        }`}
    >
      <span className="truncate">{it.title || "Untitled"}</span>
      {it.badge && <span className="rounded bg-amber-100 px-1.5 text-[10px] font-semibold leading-4 text-amber-800">{it.badge}</span>}
    </button>
  );

  if (item.display_type !== "mega") {
    return (
      <div className="w-60 rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg dark:border-gray-700 dark:bg-gray-900">
        {live(item.children).map((c) => (<div key={c._k}>{link(c)}</div>))}
      </div>
    );
  }

  const s = item.settings ?? {};
  const f = s.featured;
  const featured = f && (
    <div className="w-60 shrink-0 rounded-lg bg-gray-50 p-3 dark:bg-gray-950">
      {f.image && (
        <img src={f.image} alt="" className="mb-2 h-28 w-full rounded-md object-cover" onError={(e) => ((e.target as HTMLElement).style.display = "none")} />
      )}
      <p className="text-sm font-semibold text-gray-900 dark:text-white">{f.title || "Featured title"}</p>
      {f.description && <p className="mt-1 text-xs text-gray-500">{f.description}</p>}
      {f.button_text && <span className="mt-2 inline-block rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">{f.button_text}</span>}
    </div>
  );
  const widthCls = s.width === "full" ? "w-full" : s.width === "auto" ? "max-w-2xl" : "max-w-5xl";

  return (
    <div className={`${widthCls} flex gap-6 rounded-lg border border-gray-200 bg-white p-5 shadow-lg dark:border-gray-700 dark:bg-gray-900`}>
      {f?.position === "left" && featured}
      <div className="grid min-w-0 flex-1 gap-x-6 gap-y-4" style={{ gridTemplateColumns: `repeat(${s.columns ?? 4}, minmax(0, 1fr))` }}>
        {live(item.children).map((col) => (
          <div key={col._k} className="min-w-0">
            <button
              type="button" onClick={() => onSelect(col._k)}
              className={`mb-1 block w-full rounded-md px-2 py-1 text-start text-sm font-semibold ${col._k === selectedKey ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "text-gray-900 hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                }`}
            >
              {col.title || "Untitled"}
            </button>
            {live(col.children).map((l) => (<div key={l._k}>{link(l)}</div>))}
          </div>
        ))}
      </div>
      {(!f || f.position !== "left") && featured}
    </div>
  );
}

function HeaderPreview({ items, buttons, rootKey, selectedKey, onSelect }: {
  items: MenuItem[]; buttons: HeaderActionButton[]; rootKey: string | null; selectedKey: string | null; onSelect: (k: string) => void;
}) {
  const root = items.find((i) => i._k === rootKey);
  const hasPanel = (it: MenuItem) => it.display_type !== "link" && live(it.children).length > 0;

  return (
    <section aria-label="Live preview" className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gray-200 bg-white px-4 py-2.5 dark:border-gray-800 dark:bg-gray-900">
        <span className="font-serif text-base font-bold text-brand-900 dark:text-white">Arab Academy</span>
        <nav className="flex flex-wrap items-center gap-0.5" aria-label="Preview navigation">
          {live(items).map((it) => (
            <button
              key={it._k} type="button" onClick={() => onSelect(it._k)}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${it._k === rootKey ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                }`}
            >
              {it.title || "Untitled"}
              {it.badge && <span className="rounded bg-amber-100 px-1.5 text-[10px] font-semibold leading-4 text-amber-800">{it.badge}</span>}
              {hasPanel(it) && <Ico name="down" className="h-3 w-3 text-gray-400" />}
            </button>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          {buttons.filter((b) => b.enabled).map((b) => (
            <span key={b.id || b.label} className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${getActionButtonClass(b.style)}`}>{b.label}</span>
          ))}
        </div>
      </div>
      <div className="min-h-16 p-4">
        {root && hasPanel(root) ? (
          <PreviewPanel item={root} selectedKey={selectedKey} onSelect={onSelect} />
        ) : (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Select a Dropdown or Mega menu item to see its panel here. Nothing goes live until you save.
          </p>
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Inspector — edits the selected item
// ─────────────────────────────────────────────────────────────────────────────
interface InspectorProps {
  node: MenuItem;
  depth: number;
  crumbs: string;
  parentIsMega: boolean;
  isFirst: boolean;
  isLast: boolean;
  canIndent: boolean;
  linkTargets?: LinkTarget[];
  onPatch: (p: Partial<MenuItem>) => void;
  onMove: (dir: -1 | 1) => void;
  onIndent: () => void;
  onOutdent: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAddChild: () => void;
}

function Inspector(p: InspectorProps) {
  const { node, depth } = p;
  const s: MenuSettings = node.settings ?? {};
  const setSettings = (patch: Partial<MenuSettings>) => p.onPatch({ settings: { ...s, ...patch } });
  const setFeatured = (patch: Partial<Featured>) => setSettings({ featured: { ...(s.featured ?? {}), ...patch } });
  const isTop = depth === 1;
  const isMega = isTop && node.display_type === "mega";
  const isCoursesMega = isTop && node.display_type === "courses_mega";
  const addLabel = node.display_type === "mega" && isTop ? "Add column" : "Add sub-item";

  // Courses mega helpers
  const cm: CoursesMegaSettings = s.courses_mega ?? { ...DEFAULT_COURSES_MEGA };
  const setCm = (patch: Partial<CoursesMegaSettings>) => setSettings({ courses_mega: { ...cm, ...patch } });
  const setProgram = (idx: number, patch: Partial<CoursesProgram>) => {
    const programs = cm.programs.map((prog, i) => i === idx ? { ...prog, ...patch } : prog);
    setCm({ programs });
  };
  const setCourseItem = (progIdx: number, level: "beginner" | "intermediate" | "advanced", itemIdx: number, patch: Partial<CourseLevelItem>) => {
    const programs = cm.programs.map((prog, i) => {
      if (i !== progIdx) return prog;
      const updated = prog[level].map((c, j) => j === itemIdx ? { ...c, ...patch } : c);
      return { ...prog, [level]: updated };
    });
    setCm({ programs });
  };
  const addCourseItem = (progIdx: number, level: "beginner" | "intermediate" | "advanced") => {
    const programs = cm.programs.map((prog, i) =>
      i === progIdx ? { ...prog, [level]: [...prog[level], { code: "", name: "", link: "/courses" }] } : prog
    );
    setCm({ programs });
  };
  const removeCourseItem = (progIdx: number, level: "beginner" | "intermediate" | "advanced", itemIdx: number) => {
    const programs = cm.programs.map((prog, i) =>
      i === progIdx ? { ...prog, [level]: prog[level].filter((_, j) => j !== itemIdx) } : prog
    );
    setCm({ programs });
  };
  const addProgram = () => setCm({
    programs: [...cm.programs, {
      id: `prog_${Date.now()}`, title: "New Program", subtitle: "", badge: "", emoji: "📚",
      beginner: [{ code: "", name: "", link: "/courses" }],
      intermediate: [{ code: "", name: "", link: "/courses" }],
      advanced: [{ code: "", name: "", link: "/courses" }],
      viewAllText: "View all →", viewAllLink: "/courses",
    }]
  });
  const removeProgram = (idx: number) => setCm({ programs: cm.programs.filter((_, i) => i !== idx) });
  const [expandedProg, setExpandedProg] = useState<number>(0);

  return (
    <div className={panel}>
      <header className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-4 dark:border-gray-800">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-gray-900 dark:text-white">{node.title || "Untitled"}</h2>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">{p.crumbs}</p>
        </div>
        <button type="button" onClick={p.onAddChild} disabled={depth >= MAX_DEPTH} className={btnSoft}>
          <Ico name="plus" /> {addLabel}
        </button>
        <div className="flex items-center">
          <button type="button" onClick={() => p.onMove(-1)} disabled={p.isFirst} title="Move up" aria-label="Move up" className={iconBtn}><Ico name="up" /></button>
          <button type="button" onClick={() => p.onMove(1)} disabled={p.isLast} title="Move down" aria-label="Move down" className={iconBtn}><Ico name="down" /></button>
          <button type="button" onClick={p.onIndent} disabled={!p.canIndent} title="Nest under the item above" aria-label="Nest under the item above" className={iconBtn}><Ico name="indent" /></button>
          <button type="button" onClick={p.onOutdent} disabled={depth <= 1} title="Move out one level" aria-label="Move out one level" className={iconBtn}><Ico name="outdent" /></button>
          <button type="button" onClick={p.onDuplicate} title="Duplicate" aria-label="Duplicate" className={iconBtn}><Ico name="copy" /></button>
          <button type="button" onClick={p.onDelete} title="Delete" aria-label="Delete" className={iconBtnDanger}><Ico name="trash" /></button>
        </div>
      </header>

      <div className="space-y-5 p-4">
        <Section title="Link">
          {node.is_broken && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-amber-600">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>The linked resource was deleted or unpublished. Please re-link or enter a new URL.</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link Target (Picker)" hint="Choose a page, course, category, or set custom URL" className="sm:col-span-2">
              <select
                aria-label="Link Target Picker"
                value={
                  node.type && node.linkable_id
                    ? `${node.type}:${node.linkable_id}`
                    : "custom"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "custom") {
                    p.onPatch({ type: "custom", linkable_id: null });
                    return;
                  }
                  const [t, idStr] = val.split(":");
                  const idNum = Number(idStr);
                  const target = p.linkTargets?.find((x) => x.type === t && x.id === idNum);
                  if (target) {
                    p.onPatch({
                      type: target.type,
                      linkable_id: target.id,
                      url: target.url,
                      title: node.title.trim() === "" ? target.title : node.title,
                      is_broken: false,
                    });
                  }
                }}
                className={fieldSm}
              >
                <option value="custom">✏️ Custom URL / External Link</option>
                {p.linkTargets && p.linkTargets.length > 0 && (
                  <>
                    <optgroup label="📄 Published Pages">
                      {p.linkTargets.filter((x) => x.type === "page").map((x) => (
                        <option key={`page:${x.id}`} value={`page:${x.id}`}>
                          {x.title} ({x.url})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="🎓 Published Courses">
                      {p.linkTargets.filter((x) => x.type === "course").map((x) => (
                        <option key={`course:${x.id}`} value={`course:${x.id}`}>
                          {x.title} ({x.url})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="🏷️ Blog Categories">
                      {p.linkTargets.filter((x) => x.type === "category").map((x) => (
                        <option key={`category:${x.id}`} value={`category:${x.id}`}>
                          {x.title} ({x.url})
                        </option>
                      ))}
                    </optgroup>
                  </>
                )}
              </select>
            </Field>

            <Field label="Label">
              <Input value={node.title} onChange={(v) => p.onPatch({ title: v })} placeholder="e.g. Courses" className="font-medium" />
            </Field>
            <Field label="Badge" hint="Short text next to the label, e.g. New">
              <Input value={node.badge} onChange={(v) => p.onPatch({ badge: v })} placeholder="None" />
            </Field>
            <Field label="URL" hint={node.is_heading ? "Optional. Leave empty if the heading isn't a link." : undefined} className="sm:col-span-2">
              <Input
                value={node.url}
                list="menu-destinations"
                onChange={(v) => p.onPatch({ url: v, type: "custom", linkable_id: null, is_broken: false })}
                placeholder="/path or https://"
                className="font-mono text-[13px]"
              />
            </Field>
          </div>
        </Section>

        <Section title="Shape & Border Radius" hint="Controls the corner roundness of this item or its dropdown / panel.">
          <div className="space-y-2">
            <span className={labelCls}>Corner roundness (Border radius)</span>
            <Segmented<string>
              label="Border radius"
              value={s.border_radius ?? "md"}
              options={[
                { value: "none", label: "Flat (0)" },
                { value: "sm", label: "Small (4px)" },
                { value: "md", label: "Medium (8px)" },
                { value: "lg", label: "Large (16px)" },
                { value: "full", label: "Pill (Full)" },
              ]}
              onChange={(v) => setSettings({ border_radius: v as any })}
            />
          </div>
        </Section>

        {isTop && (
          <Section title="Menu style" hint="Decides what opens when a visitor hovers this item.">
            <Segmented<DisplayType>
              label="Menu style" value={node.display_type ?? "link"}
              options={[
                { value: "link", label: "Link" },
                { value: "dropdown", label: "Dropdown" },
                { value: "mega", label: "Mega menu" },
                { value: "courses_mega", label: "🎓 Courses menu" },
              ]}
              onChange={(v) => p.onPatch({
                display_type: v,
                settings: v === "mega" && !node.settings
                  ? { columns: 4, width: "container" }
                  : v === "courses_mega" && !s.courses_mega
                    ? { courses_mega: { ...DEFAULT_COURSES_MEGA } }
                    : node.settings,
              })}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">{STYLE_HINTS[node.display_type ?? "link"]}</p>
            {node.display_type === "link" && node.children.length > 0 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                This item has {node.children.length} sub-items, but they stay hidden while the style is Link.
              </p>
            )}
          </Section>
        )}

        {isMega && (
          <Section title="Mega panel" hint="Each sub-item of this item becomes a column. Add links inside each column.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className={labelCls}>Grid columns</span>
                <Segmented<number>
                  label="Grid columns" value={s.columns ?? 4}
                  options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))}
                  onChange={(v) => setSettings({ columns: v })}
                />
              </div>
              <Field label="Panel width">
                <select value={s.width ?? "container"} onChange={(e) => setSettings({ width: e.target.value as MenuSettings["width"] })} className={field}>
                  <option value="auto">Fit content</option>
                  <option value="container">Page width</option>
                  <option value="full">Full width</option>
                </select>
              </Field>
            </div>

            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Featured block</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">A promo card with an image and a button beside the columns.</p>
                </div>
                <Toggle
                  checked={Boolean(s.featured)} label={s.featured ? "Remove featured block" : "Add featured block"}
                  onChange={(v) => setSettings({ featured: v ? { position: "right", title: "", button_text: "" } : undefined })}
                />
              </div>
              {s.featured && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <span className={labelCls}>Position</span>
                    <Segmented<"left" | "right">
                      label="Featured position" value={s.featured.position ?? "right"}
                      options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]}
                      onChange={(v) => setFeatured({ position: v })}
                    />
                  </div>
                  <Field label="Title"><Input value={s.featured.title} onChange={(v) => setFeatured({ title: v })} /></Field>
                  <Field label="Image URL"><Input value={s.featured.image} onChange={(v) => setFeatured({ image: v })} placeholder="/uploads/promo.jpg" className="font-mono text-[13px]" /></Field>
                  <Field label="Description" className="sm:col-span-2">
                    <textarea rows={2} value={s.featured.description ?? ""} onChange={(e) => setFeatured({ description: e.target.value })} className={field} />
                  </Field>
                  <Field label="Button label"><Input value={s.featured.button_text} onChange={(v) => setFeatured({ button_text: v })} /></Field>
                  <Field label="Button URL"><Input value={s.featured.button_url} list="menu-destinations" onChange={(v) => setFeatured({ button_url: v })} className="font-mono text-[13px]" /></Field>
                </div>
              )}
            </div>
          </Section>
        )}

        {depth === 2 && p.parentIsMega && (
          <Section title="Column">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Use as column heading</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Shown as the column title, with its sub-items listed underneath.</p>
              </div>
              <Toggle checked={Boolean(node.is_heading)} onChange={(v) => p.onPatch({ is_heading: v })} label="Use as column heading" />
            </div>
          </Section>
        )}

        {isCoursesMega && (
          <Section title="🎓 Courses Mega Menu Builder" hint="Build your courses dropdown visually. Changes save when you click Save menu.">

            {/* Programs list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Programs (left sidebar)</span>
                <button type="button" onClick={addProgram} className={btnSoft}>
                  <Ico name="plus" /> Add program
                </button>
              </div>

              {cm.programs.map((prog, pi) => (
                <div key={prog.id} className="rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-950">
                  {/* Program Header */}
                  <div className="flex items-center gap-2 p-3">
                    <button
                      type="button"
                      onClick={() => setExpandedProg(expandedProg === pi ? -1 : pi)}
                      className="flex flex-1 items-center gap-2 text-left"
                    >
                      <Ico name="chevron" className={`h-3.5 w-3.5 transition-transform ${expandedProg === pi ? "rotate-90" : ""}`} />
                      <span className="text-base">{prog.emoji}</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{prog.title || "Untitled"}</span>
                      {prog.badge && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">{prog.badge}</span>}
                    </button>
                    {cm.programs.length > 1 && (
                      <button type="button" onClick={() => removeProgram(pi)} className={iconBtnDanger} title="Remove program">
                        <Ico name="trash" />
                      </button>
                    )}
                  </div>

                  {/* Program Fields */}
                  {expandedProg === pi && (
                    <div className="border-t border-gray-200 p-3 dark:border-gray-700 space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="Emoji">
                          <Input value={prog.emoji} onChange={(v) => setProgram(pi, { emoji: v })} placeholder="📖" />
                        </Field>
                        <Field label="Badge" hint="e.g. 17 levels">
                          <Input value={prog.badge} onChange={(v) => setProgram(pi, { badge: v })} placeholder="17 levels" />
                        </Field>
                        <Field label="Subtitle">
                          <Input value={prog.subtitle} onChange={(v) => setProgram(pi, { subtitle: v })} placeholder="Alphabet to advanced" />
                        </Field>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Program Title">
                          <Input value={prog.title} onChange={(v) => setProgram(pi, { title: v })} placeholder="Modern Standard Arabic" />
                        </Field>
                        <Field label="View All Link">
                          <Input value={prog.viewAllLink} list="menu-destinations" onChange={(v) => setProgram(pi, { viewAllLink: v })} className="font-mono text-[13px]" placeholder="/courses/..." />
                        </Field>
                      </div>
                      <Field label="View All Text">
                        <Input value={prog.viewAllText} onChange={(v) => setProgram(pi, { viewAllText: v })} placeholder="View all MSA courses →" />
                      </Field>

                      {/* Course level editors */}
                      {(["beginner", "intermediate", "advanced"] as const).map((level) => (
                        <div key={level} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 capitalize">{level}</span>
                            <button type="button" onClick={() => addCourseItem(pi, level)} className="text-[11px] text-brand-600 hover:underline font-semibold">
                              + Add course
                            </button>
                          </div>
                          <div className="space-y-2">
                            {prog[level].map((c, ci) => (
                              <div key={ci} className="flex gap-2 items-center">
                                <input
                                  value={c.code}
                                  onChange={(e) => setCourseItem(pi, level, ci, { code: e.target.value })}
                                  placeholder="MSA 100"
                                  className={`${fieldSm} w-24 shrink-0 font-mono font-bold`}
                                />
                                <input
                                  value={c.name}
                                  onChange={(e) => setCourseItem(pi, level, ci, { name: e.target.value })}
                                  placeholder="Course name"
                                  className={`${fieldSm} flex-1`}
                                />
                                <input
                                  value={c.link}
                                  onChange={(e) => setCourseItem(pi, level, ci, { link: e.target.value })}
                                  list="menu-destinations"
                                  placeholder="/courses/..."
                                  className={`${fieldSm} w-40 font-mono text-[11px]`}
                                />
                                <button type="button" onClick={() => removeCourseItem(pi, level, ci)} className={iconBtnDanger}>
                                  <Ico name="x" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Right side links */}
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 space-y-3 mt-2">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Right sidebar links</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="ALPT test link">
                  <Input value={cm.alpt_link} list="menu-destinations" onChange={(v) => setCm({ alpt_link: v })} className="font-mono text-[13px]" />
                </Field>
                <Field label="Learn in Cairo link">
                  <Input value={cm.cairo_link} list="menu-destinations" onChange={(v) => setCm({ cairo_link: v })} className="font-mono text-[13px]" />
                </Field>
              </div>
            </div>

            {/* Promo card */}
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 space-y-3 mt-2">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Promo card</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Card title">
                  <Input value={cm.promo_title} onChange={(v) => setCm({ promo_title: v })} placeholder="Not sure where to start?" />
                </Field>
                <Field label="Card description">
                  <Input value={cm.promo_desc} onChange={(v) => setCm({ promo_desc: v })} />
                </Field>
                <Field label="Button text">
                  <Input value={cm.promo_btn_text} onChange={(v) => setCm({ promo_btn_text: v })} />
                </Field>
                <Field label="Button link">
                  <Input value={cm.promo_btn_link} list="menu-destinations" onChange={(v) => setCm({ promo_btn_link: v })} className="font-mono text-[13px]" />
                </Field>
                <Field label="Background image URL" className="sm:col-span-2">
                  <Input value={cm.promo_image} onChange={(v) => setCm({ promo_image: v })} className="font-mono text-[13px]" placeholder="/images/cards/card-01.jpg" />
                </Field>
              </div>
            </div>

            {/* Bottom bar */}
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 space-y-3 mt-2">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Bottom bar</p>
              <Field label="Tip text">
                <Input value={cm.bottom_tip} onChange={(v) => setCm({ bottom_tip: v })} placeholder="New to Arabic? Most learners start with MSA 100 or ECA 101." />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Pricing link">
                  <Input value={cm.bottom_pricing_link} list="menu-destinations" onChange={(v) => setCm({ bottom_pricing_link: v })} className="font-mono text-[13px]" />
                </Field>
                <Field label="Browse all courses link">
                  <Input value={cm.bottom_all_link} list="menu-destinations" onChange={(v) => setCm({ bottom_all_link: v })} className="font-mono text-[13px]" />
                </Field>
              </div>
            </div>

          </Section>
        )}

        <Section title="Visibility">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">Show on the website</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Hidden items stay saved but visitors don't see them.</p>
            </div>
            <Toggle checked={node.is_active !== false} onChange={(v) => p.onPatch({ is_active: v })} label="Show on the website" />
          </div>
        </Section>

        <details className="group border-t border-gray-100 pt-5 dark:border-gray-800">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-gray-900 focus-visible:outline-none dark:text-white">
            <Ico name="chevron" className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
            Icon, image and behavior
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Icon name" hint="Name of an icon your header knows, e.g. book-open"><Input value={node.icon} onChange={(v) => p.onPatch({ icon: v })} /></Field>
            <Field label="Image URL"><Input value={node.image} onChange={(v) => p.onPatch({ image: v })} className="font-mono text-[13px]" /></Field>
            <Field label="Short description" hint="Shown under the label inside mega panels" className="sm:col-span-2">
              <Input value={node.description} onChange={(v) => p.onPatch({ description: v })} />
            </Field>
            <Field label="Opens in">
              <select value={node.target ?? "_self"} onChange={(e) => p.onPatch({ target: e.target.value })} className={field}>
                <option value="_self">Same tab</option>
                <option value="_blank">New tab</option>
              </select>
            </Field>
            <Field label="CSS class"><Input value={node.css_class} onChange={(v) => p.onPatch({ css_class: v })} className="font-mono text-[13px]" /></Field>
          </div>
        </details>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Page
// ═════════════════════════════════════════════════════════════════════════════
export default function AdminMenusPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState<number | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [actionButtons, setActionButtons] = useState<HeaderActionButton[]>(DEFAULT_HEADER_ACTION_BUTTONS);
  const [selected, setSelected] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [baseline, setBaseline] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [tab, setTab] = useState<"links" | "buttons">("links");
  const [linkTargets, setLinkTargets] = useState<LinkTarget[]>([]);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const visibleKeys = useMemo(() => getVisibleKeys(menuItems, collapsed), [menuItems, collapsed]);
  const activeDragNode = useMemo(() => (activeDragId ? findNode(menuItems, activeDragId) : null), [menuItems, activeDragId]);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  const [showEmbed, setShowEmbed] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  // ── Derived ───────────────────────────────────────────────────────────────
  const path = useMemo(() => (selected ? findPath(menuItems, selected) : null), [menuItems, selected]);
  const node = path ? path[path.length - 1] : null;
  const depth = path?.length ?? 0;
  const parent = path && path.length > 1 ? path[path.length - 2] : null;
  const siblings = parent ? parent.children : menuItems;
  const idx = node ? siblings.findIndex((x) => x._k === node._k) : -1;
  const rootKey = path ? path[0]._k : null;

  const dirty = useMemo(() => baseline !== "" && snapshot(menuItems, actionButtons) !== baseline, [baseline, menuItems, actionButtons]);

  // ── Loading ───────────────────────────────────────────────────────────────
  const loadMenu = async (id: number): Promise<MenuItem[]> => {
    const res = await apiFetch(`/api/v1/cms/menus/${id}`);
    const json = await res.json();
    const items = hydrate(json.success ? json.data?.items : []);
    setMenuItems(items);
    setSelected(items[0]?._k ?? null);
    setCollapsed({});
    return items;
  };

  const init = async (preferId?: number | null) => {
    setLoading(true);
    try {
      const [menusRes, settingsRes] = await Promise.all([apiFetch("/api/v1/cms/menus"), apiFetch("/api/v1/cms/settings")]);

      // Fetch dynamic link targets in background
      apiFetch("/api/v1/cms/menus/link-targets")
        .then((r) => r.json())
        .then((targetsJson) => {
          if (targetsJson.success && Array.isArray(targetsJson.data)) {
            setLinkTargets(targetsJson.data);
          }
        })
        .catch(() => {});

      // 403 → user lacks menus.view permission
      if (menusRes.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }

      const menusJson = await menusRes.json();

      let buttons = DEFAULT_HEADER_ACTION_BUTTONS;
      try {
        const s = await settingsRes.json();
        if (s.success && s.data) buttons = parseActionButtons(s.data);
      } catch { /* keep defaults */ }
      setActionButtons(buttons);

      if (menusJson.success && Array.isArray(menusJson.data) && menusJson.data.length > 0) {
        setMenus(menusJson.data);
        const id = preferId ?? menusJson.data[0].id;
        setSelectedMenuId(id);
        const items = await loadMenu(id);
        setBaseline(snapshot(items, buttons));
      } else {
        setMenus([]);
        setMenuItems([]);
        setBaseline(snapshot([], buttons));
      }
    } catch {
      setStatus({ type: "error", text: "Couldn't load the menus. Check that the Laravel server is running." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { init(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  useEffect(() => {
    if (!showCreate) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShowCreate(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCreate]);

  const confirmDiscard = () => !dirty || window.confirm("You have unsaved changes. Discard them?");

  const handleSelectMenu = async (id: number) => {
    if (id === selectedMenuId || !confirmDiscard()) return;
    setSelectedMenuId(id);
    setStatus(null);
    setLoading(true);
    try {
      const items = await loadMenu(id);
      setBaseline(snapshot(items, actionButtons));
    } finally {
      setLoading(false);
    }
  };

  // ── Item actions ──────────────────────────────────────────────────────────
  const patch = (p: Partial<MenuItem>) => node && setMenuItems((prev) => patchNode(prev, node._k, p));

  const addTop = (title = "New link", url = "/", extra: Partial<MenuItem> = {}) => {
    const n = makeItem(title, url, extra);
    setMenuItems((prev) => [...prev, n]);
    setSelected(n._k);
  };

  const addChild = () => {
    if (!node || depth >= MAX_DEPTH) return;
    const isColumn = depth === 1 && node.display_type === "mega";
    const child = isColumn ? makeItem("New column", "#", { is_heading: true }) : makeItem("New link", "/");
    setMenuItems((prev) => addChildTo(prev, node._k, child));
    setCollapsed((c) => ({ ...c, [node._k]: false }));
    setSelected(child._k);
  };

  const move = (dir: -1 | 1) =>
    node && setMenuItems((prev) => editList(prev, node._k, (l, i) => {
      const t = i + dir;
      if (t < 0 || t >= l.length) return l;
      const n = [...l];
      [n[i], n[t]] = [n[t], n[i]];
      return n;
    }));

  const indent = () =>
    node && setMenuItems((prev) => editList(prev, node._k, (l, i) => {
      if (i === 0) return l;
      const prevSibling = l[i - 1];
      const n = [...l];
      n.splice(i, 1);
      n[i - 1] = {
        ...prevSibling,
        display_type: prevSibling.display_type === "link" ? "dropdown" : prevSibling.display_type,
        children: [...prevSibling.children, { ...l[i], display_type: "link" }],
      };
      return n;
    }));

  const outdent = () => node && depth > 1 && setMenuItems((prev) => outdentNode(prev, node._k));

  const duplicate = () => {
    if (!node) return;
    const copy = { ...cloneTree(node, newKey), title: `${node.title} (copy)` };
    setMenuItems((prev) => editList(prev, node._k, (l, i) => [...l.slice(0, i + 1), copy, ...l.slice(i + 1)]));
    setSelected(copy._k);
  };

  const remove = () => {
    if (!node) return;
    const n = countAll(node);
    if (n > 0 && !window.confirm(`Delete "${node.title}" and its ${n} sub-item${n > 1 ? "s" : ""}?`)) return;
    const next = siblings[idx + 1]?._k ?? siblings[idx - 1]?._k ?? parent?._k ?? null;
    setMenuItems((prev) => editList(prev, node._k, (l, i) => l.filter((_, j) => j !== i)));
    setSelected(next);
  };

  // ── Drag & drop reordering ────────────────────────────────────────────────
  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);

    if (!over || active.id === over.id) return;

    const activeKey = String(active.id);
    const overKey = String(over.id);

    const activePath = findPath(menuItems, activeKey);
    const overPath = findPath(menuItems, overKey);
    if (!activePath || !overPath) return;

    const activeNode = activePath[activePath.length - 1];
    const overNode = overPath[overPath.length - 1];

    if (isDescendant(activeNode, overKey)) {
      return;
    }

    const activeParentKey = activePath.length > 1 ? activePath[activePath.length - 2]._k : null;
    const overParentKey = overPath.length > 1 ? overPath[overPath.length - 2]._k : null;

    if (activeParentKey === overParentKey) {
      if (activeParentKey === null) {
        setMenuItems((prev) => {
          const oldIdx = prev.findIndex((x) => x._k === activeKey);
          const newIdx = prev.findIndex((x) => x._k === overKey);
          if (oldIdx === -1 || newIdx === -1) return prev;
          return arrayMove(prev, oldIdx, newIdx);
        });
      } else {
        setMenuItems((prev) =>
          editList(prev, activeKey, (siblings) => {
            const oldIdx = siblings.findIndex((x) => x._k === activeKey);
            const newIdx = siblings.findIndex((x) => x._k === overKey);
            if (oldIdx === -1 || newIdx === -1) return siblings;
            return arrayMove(siblings, oldIdx, newIdx);
          })
        );
      }
      return;
    }

    const targetDepth = overPath.length;
    const activeTreeHeight = height(activeNode);

    if ((targetDepth - 1) + activeTreeHeight > MAX_DEPTH) {
      setStatus({
        type: "error",
        text: `Cannot move "${activeNode.title}": tree depth cannot exceed ${MAX_DEPTH} levels.`,
      });
      return;
    }

    const removeKey = (list: MenuItem[]): MenuItem[] =>
      list
        .filter((x) => x._k !== activeKey)
        .map((x) => ({ ...x, children: removeKey(x.children) }));

    const withoutActive = removeKey(menuItems);

    // Clean up node attributes based on new target context
    const isTargetMegaChild = overParentKey !== null && overPath.length === 2 && overPath[0].display_type === "mega";
    const cleanedActiveNode: MenuItem = {
      ...activeNode,
      is_heading: isTargetMegaChild ? Boolean(activeNode.is_heading) : false,
    };

    if (overParentKey === null) {
      const overIdx = withoutActive.findIndex((x) => x._k === overKey);
      if (overIdx === -1) return;
      const next = [...withoutActive];
      next.splice(overIdx, 0, cleanedActiveNode);
      setMenuItems(next);
    } else {
      const next = editList(withoutActive, overKey, (siblings, overIdx) => {
        const copy = [...siblings];
        copy.splice(overIdx, 0, cleanedActiveNode);
        return copy;
      });
      // Ensure target parent has at least 'dropdown' if it was a plain 'link'
      const parentNode = findNode(next, overParentKey);
      if (parentNode && parentNode.display_type === "link") {
        setMenuItems(patchNode(next, overParentKey, { display_type: "dropdown" }));
      } else {
        setMenuItems(next);
      }
    }
  };

  // ── Header buttons ────────────────────────────────────────────────────────
  const addButton = (preset?: Partial<HeaderActionButton>) =>
    setActionButtons((prev) => [...prev, {
      id: `btn_${Date.now()}`, label: preset?.label || "New button", url: preset?.url || "/appointment-plus",
      target: preset?.target || "_self", style: preset?.style || "primary", enabled: preset?.enabled ?? true,
    }]);
  const updateButton = (i: number, p: Partial<HeaderActionButton>) =>
    setActionButtons((prev) => prev.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const removeButton = (i: number) => setActionButtons((prev) => prev.filter((_, j) => j !== i));
  const moveButton = (i: number, dir: -1 | 1) =>
    setActionButtons((prev) => {
      const t = i + dir;
      if (t < 0 || t >= prev.length) return prev;
      const n = [...prev];
      [n[i], n[t]] = [n[t], n[i]];
      return n;
    });

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedMenuId) return;
    if (hasEmptyTitle(menuItems)) {
      setStatus({ type: "error", text: "Every item needs a label. Fill in the empty ones and save again." });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const items = dehydrate(menuItems);
      const find = (k: string) => actionButtons.find((b) => b.id?.includes(k) || b.label.toLowerCase().includes(k));
      const signup = find("sign");
      const login = find("login");
      const alpt = find("alpt");

      const [menuRes, settingsRes] = await Promise.all([
        apiFetch(`/api/v1/cms/menus/${selectedMenuId}/items`, { method: "POST", body: JSON.stringify({ items }) }),
        apiFetch("/api/v1/cms/settings", {
          method: "POST",
          body: JSON.stringify({
            group: "header_buttons",
            settings: {
              header_action_buttons: actionButtons,
              header_signup_enabled: signup?.enabled ? "1" : "0",
              header_signup_text: signup?.label || "Sign Up",
              header_signup_url: signup?.url || "/signup",
              header_login_enabled: login?.enabled ? "1" : "0",
              header_login_text: login?.label || "Login",
              header_login_url: login?.url || "/signin",
              header_alpt_enabled: alpt?.enabled ? "1" : "0",
              header_alpt_text: alpt?.label || "ALPT Login",
              header_alpt_url: alpt?.url || "https://alpt.arabacademy.com",
              header_alpt_target: alpt?.target || "_blank",
              alpt_login_url: alpt?.url || "https://alpt.arabacademy.com",
            },
          }),
        }),
      ]);
      const menuJson = await menuRes.json();
      const settingsJson = await settingsRes.json();

      if (menuJson.success && settingsJson.success) {
        try { localStorage.removeItem("aa_public_header_menu"); } catch { /* ignore */ }
        // Next.js cache revalidation is triggered server-side by Laravel's RevalidateFrontend job
        // (MenuController::saveItems → RevalidationService::revalidateTag) — no client-side call needed.

        await init(selectedMenuId);
        setStatus({ type: "success", text: "Published. The website navigation now uses this menu." });
      } else {
        setStatus({ type: "error", text: menuJson.message || settingsJson.message || "Couldn't save. Check the fields and try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Couldn't reach the server. Check that the Laravel API is running." });
    } finally {
      setSaving(false);
    }
  };

  // ── Create menu ───────────────────────────────────────────────────────────
  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newLocation) return;
    setCreateError(null);
    try {
      const res = await apiFetch("/api/v1/cms/menus", {
        method: "POST",
        body: JSON.stringify({ name: newName, location: newLocation.toLowerCase().replace(/\s+/g, "_"), is_active: true }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setShowCreate(false);
        setNewName("");
        setNewLocation("");
        await init(json.data.id);
        setStatus({ type: "success", text: `Menu "${json.data.name}" created.` });
      } else {
        setCreateError(json.message || "Couldn't create the menu. The location may already be in use.");
      }
    } catch {
      setCreateError("Couldn't create the menu. Check your connection and try again.");
    }
  };

  // ── Tree rows ─────────────────────────────────────────────────────────────
  function SortableTreeRow({
    item,
    level,
    isSel,
    open,
    hasKids,
    onToggleOpen,
    onSelect,
    children,
  }: {
    item: MenuItem;
    level: number;
    isSel: boolean;
    open: boolean;
    hasKids: boolean;
    onToggleOpen: () => void;
    onSelect: () => void;
    children?: ReactNode;
  }) {
    const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({ id: item._k });

    const style = {
      transform: CSS.Translate.toString(transform),
      transition,
      paddingInlineStart: level * 16 + 4,
    };

    const kind =
      level === 0
        ? item.display_type === "courses_mega"
          ? "Courses"
          : item.display_type === "mega"
          ? "Mega"
          : item.display_type === "dropdown"
          ? "Dropdown"
          : null
        : item.is_heading
        ? "Column"
        : null;

    return (
      <li ref={setNodeRef} className={isDragging ? "opacity-30 z-10" : ""}>
        <div
          style={style}
          className={`group flex items-center gap-1 border-s-2 pe-2 transition-colors ${
            isSel
              ? "border-brand-600 bg-brand-50/70 dark:bg-brand-500/10"
              : "border-transparent hover:bg-gray-50 dark:hover:bg-white/5"
          }`}
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="Drag to reorder"
            aria-label={`Drag to reorder ${item.title}`}
            className="inline-flex h-6 w-5 cursor-grab active:cursor-grabbing items-center justify-center rounded text-gray-300 transition-colors hover:text-gray-600 group-hover:text-gray-400 dark:text-gray-600 dark:hover:text-gray-300 dark:group-hover:text-gray-500"
          >
            <Ico name="grip" className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            tabIndex={hasKids ? 0 : -1}
            aria-label={open ? "Collapse" : "Expand"}
            aria-expanded={hasKids ? open : undefined}
            onClick={onToggleOpen}
            className={`${iconBtn} h-6 w-6 ${hasKids ? "" : "invisible"}`}
          >
            <Ico
              name="chevron"
              className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={onSelect}
            aria-current={isSel}
            className="flex min-w-0 flex-1 items-center gap-2 py-2 text-start text-sm focus-visible:outline-none"
          >
            <span
              className={`truncate ${
                item.is_heading ? "font-semibold" : "font-medium"
              } ${
                item.is_active === false
                  ? "text-gray-400 line-through"
                  : "text-gray-800 dark:text-gray-100"
              }`}
            >
              {item.title || "Untitled"}
            </span>
            {kind && (
              <span
                className={`shrink-0 rounded px-1.5 text-[11px] leading-5 ${
                  kind === "Courses"
                    ? "bg-purple-100 font-semibold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300"
                    : kind === "Mega"
                    ? "bg-brand-100 font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {kind}
              </span>
            )}
            {item.is_broken && (
              <span
                title="Linked resource is missing or unpublished"
                className="shrink-0 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
              >
                ⚠️ Broken
              </span>
            )}
            {item.is_active === false && (
              <Ico name="eyeOff" className="h-3.5 w-3.5 text-gray-400" />
            )}
          </button>
        </div>
        {children}
      </li>
    );
  }

  const renderRows = (items: MenuItem[], level: number): ReactNode =>
    items.map((it) => {
      const hasKids = it.children.length > 0;
      const open = !collapsed[it._k];
      const isSel = it._k === selected;
      return (
        <SortableTreeRow
          key={it._k}
          item={it}
          level={level}
          isSel={isSel}
          open={open}
          hasKids={hasKids}
          onToggleOpen={() => setCollapsed((c) => ({ ...c, [it._k]: open }))}
          onSelect={() => setSelected(it._k)}
        >
          {hasKids && open && <ul>{renderRows(it.children, level + 1)}</ul>}
        </SortableTreeRow>
      );
    });

  // ═══════════════════════════════════════════════════════════════════════════
  // 403 — user lacks menus.view permission
  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl py-24 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-50 text-red-500">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Access Denied</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          You don&apos;t have permission to manage menus.<br />
          Ask your administrator to grant you the <code className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-xs">menus.view</code> role.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-16">
      <datalist id="menu-destinations">
        {linkTargets.map((t) => (
          <option key={`${t.type}:${t.id ?? t.url}`} value={t.url} label={`${t.title} (${t.group ?? t.type})`} />
        ))}
        {DESTINATIONS.map((d) => (<option key={d.url} value={d.url} label={d.label} />))}
      </datalist>

      {/* Sticky action bar */}
      <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90 sm:-mx-0 sm:rounded-b-xl sm:px-4">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Navigation</h1>
        {menus.length > 0 && (
          <select
            aria-label="Menu to edit" value={selectedMenuId ?? ""} onChange={(e) => handleSelectMenu(Number(e.target.value))}
            className={`${fieldSm} w-auto max-w-[240px]`}
          >
            {menus.map((m) => (<option key={m.id} value={m.id}>{m.name} ({m.location})</option>))}
          </select>
        )}
        <button type="button" onClick={() => setShowCreate(true)} className={btnSecondary}><Ico name="plus" /> New menu</button>
        {selectedMenuId != null && (
          <button type="button" onClick={() => { setShowEmbed(true); setEmbedCopied(false); }} className={btnSecondary}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
            </svg>
            Embed code
          </button>
        )}

        <div className="ms-auto flex items-center gap-3">
          {dirty && (
            <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Unsaved changes
            </span>
          )}
          <button type="button" disabled={!dirty || saving} onClick={() => confirmDiscard() && init(selectedMenuId)} className={btnSecondary}>Discard</button>
          <button type="button" onClick={handleSave} disabled={!dirty || saving || loading} className={btnPrimary}>
            {saving ? (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving…</>) : (<><Ico name="save" /> Save and publish</>)}
          </button>
        </div>
      </div>

      {status && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${status.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300"
            }`}
        >
          <span className="flex items-center gap-2"><Ico name={status.type === "success" ? "check" : "alert"} /> {status.text}</span>
          <button type="button" onClick={() => setStatus(null)} aria-label="Dismiss" className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"><Ico name="x" /></button>
        </div>
      )}

      <HeaderPreview items={menuItems} buttons={actionButtons} rootKey={rootKey} selectedKey={selected} onSelect={setSelected} />

      {/* Tabs */}
      <div role="tablist" aria-label="Editor sections" className="flex gap-6 border-b border-gray-200 dark:border-gray-800">
        {([{ id: "links", label: "Menu items" }, { id: "buttons", label: "Header buttons" }] as const).map((t) => (
          <button
            key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors focus-visible:outline-none ${tab === t.id ? "border-brand-600 text-brand-700 dark:border-brand-400 dark:text-brand-300" : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Menu items ─────────────────────────────────────────────────── */}
      {tab === "links" && (
        <div role="tabpanel" className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className={`${panel} self-start`}>
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-3 dark:border-gray-800">
              <h2 className="me-auto text-sm font-semibold text-gray-900 dark:text-white">Structure</h2>
              <select
                aria-label="Add an existing page" value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  if (val.includes(":")) {
                    const [t, idStr] = val.split(":");
                    const target = linkTargets.find((x) => x.type === t && x.id === Number(idStr));
                    if (target) {
                      addTop(target.title, target.url, { type: target.type, linkable_id: target.id });
                    }
                  } else {
                    const d = DESTINATIONS.find((x) => x.url === val);
                    if (d) addTop(d.label, d.url);
                  }
                }}
                className={`${fieldSm} w-auto max-w-[150px]`}
              >
                <option value="">Quick add…</option>
                {linkTargets.length > 0 && (
                  <>
                    <optgroup label="📄 Published Pages">
                      {linkTargets.filter((x) => x.type === "page").map((x) => (
                        <option key={`p:${x.id}`} value={`page:${x.id}`}>
                          {x.title}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="🎓 Published Courses">
                      {linkTargets.filter((x) => x.type === "course").map((x) => (
                        <option key={`c:${x.id}`} value={`course:${x.id}`}>
                          {x.title}
                        </option>
                      ))}
                    </optgroup>
                  </>
                )}
                <optgroup label="Standard Links">
                  {DESTINATIONS.map((d) => (<option key={d.url} value={d.url}>{d.label}</option>))}
                </optgroup>
              </select>
              <button type="button" onClick={() => addTop()} className={btnSoft}><Ico name="plus" /> Add item</button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 py-14 text-sm text-gray-400">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-brand-600" /> Loading…
              </div>
            ) : menuItems.length === 0 ? (
              <p className="px-4 py-12 text-center text-sm text-gray-500">This menu is empty. Add an item or pick a page to start.</p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <SortableContext items={visibleKeys} strategy={verticalListSortingStrategy}>
                  <ul className="py-1">{renderRows(menuItems, 0)}</ul>
                </SortableContext>
                <DragOverlay>
                  {activeDragNode ? (
                    <div className="flex items-center gap-2 rounded-lg border border-brand-300 bg-white px-3 py-2 shadow-xl dark:border-brand-600 dark:bg-gray-800">
                      <Ico name="grip" className="h-4 w-4 text-brand-600" />
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {activeDragNode.title || "Untitled"}
                      </span>
                      {activeDragNode.children.length > 0 && (
                        <span className="rounded bg-brand-100 px-1.5 text-[11px] font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                          +{countAll(activeDragNode)}
                        </span>
                      )}
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            )}
          </aside>

          <div>
            {node ? (
              <Inspector
                node={node} depth={depth} crumbs={path!.map((x) => x.title || "Untitled").join(" / ")}
                parentIsMega={parent?.display_type === "mega"}
                isFirst={idx <= 0} isLast={idx === siblings.length - 1}
                canIndent={idx > 0 && depth + height(node) <= MAX_DEPTH}
                linkTargets={linkTargets}
                onPatch={patch} onMove={move} onIndent={indent} onOutdent={outdent}
                onDuplicate={duplicate} onDelete={remove} onAddChild={addChild}
              />
            ) : (
              <div className="rounded-xl border-2 border-dashed border-gray-200 px-6 py-16 text-center text-sm text-gray-500 dark:border-gray-800">
                Select an item on the left to edit its label, style and mega panel.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Header buttons ─────────────────────────────────────────────── */}
      {tab === "buttons" && (
        <div role="tabpanel" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="me-auto max-w-xl text-sm text-gray-500 dark:text-gray-400">
              Buttons at the right of the header, in this order. To send visitors to booking, point a button at{" "}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs dark:bg-gray-800">/appointment-plus?service=free-lesson</code>.
            </p>
            <select
              aria-label="Add a preset button" value=""
              onChange={(e) => { const pr = BUTTON_PRESETS.find((x) => x.title === e.target.value); if (pr) addButton(pr.button); }}
              className={`${fieldSm} w-auto`}
            >
              <option value="">Add preset…</option>
              {BUTTON_PRESETS.map((pr) => (<option key={pr.title} value={pr.title}>{pr.title}</option>))}
            </select>
            <button type="button" onClick={() => addButton()} className={btnSoft}><Ico name="plus" /> Custom button</button>
          </div>

          {actionButtons.length === 0 ? (
            <p className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center text-sm text-gray-500 dark:border-gray-800">
              No buttons yet. Add a preset or a custom button.
            </p>
          ) : (
            <ul className={`${panel} divide-y divide-gray-100 dark:divide-gray-800`}>
              {actionButtons.map((btn, i) => (
                <li key={btn.id || i} className="p-4">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => moveButton(i, -1)} disabled={i === 0} aria-label="Move earlier" title="Move earlier" className={iconBtn}><Ico name="up" /></button>
                    <button type="button" onClick={() => moveButton(i, 1)} disabled={i === actionButtons.length - 1} aria-label="Move later" title="Move later" className={iconBtn}><Ico name="down" /></button>
                    <span className={`rounded-md px-3 py-1.5 text-xs font-bold ${getActionButtonClass(btn.style)} ${btn.enabled ? "" : "opacity-40"}`}>{btn.label || "Untitled"}</span>
                    <div className="ms-auto flex items-center gap-3">
                      <span className="hidden text-xs text-gray-500 sm:inline">{btn.enabled ? "Visible" : "Hidden"}</span>
                      <Toggle checked={Boolean(btn.enabled)} onChange={(v) => updateButton(i, { enabled: v })} label={btn.enabled ? "Hide button" : "Show button"} />
                      <button type="button" onClick={() => removeButton(i)} aria-label="Delete button" title="Delete button" className={iconBtnDanger}><Ico name="trash" /></button>
                    </div>
                  </div>
                  <div className={`mt-3 grid gap-3 md:grid-cols-12 ${btn.enabled ? "" : "opacity-60"}`}>
                    <Field label="Label" className="md:col-span-3"><Input value={btn.label} onChange={(v) => updateButton(i, { label: v })} className="font-medium" /></Field>
                    <Field label="Destination" className="md:col-span-4"><Input value={btn.url} list="menu-destinations" onChange={(v) => updateButton(i, { url: v })} className="font-mono text-[13px]" /></Field>
                    <Field label="Style" className="md:col-span-3">
                      <select value={btn.style || "primary"} onChange={(e) => updateButton(i, { style: e.target.value })} className={field}>
                        {STYLE_OPTIONS.map((s) => (<option key={s.value} value={s.value}>{s.label}</option>))}
                      </select>
                    </Field>
                    <Field label="Opens in" className="md:col-span-2">
                      <select value={btn.target || "_self"} onChange={(e) => updateButton(i, { target: e.target.value })} className={field}>
                        <option value="_self">Same tab</option>
                        <option value="_blank">New tab</option>
                      </select>
                    </Field>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Create menu dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreate(false)}>
          <div
            role="dialog" aria-modal="true" aria-labelledby="create-menu-title" onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900"
          >
            <h3 id="create-menu-title" className="text-lg font-semibold text-gray-900 dark:text-white">Create menu</h3>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Add another navigation area, such as a footer menu.</p>
            <form onSubmit={handleCreateMenu} className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-gray-500">Presets:</span>
                <button
                  type="button"
                  onClick={() => { setNewName("Footer Navigation"); setNewLocation("footer_main"); }}
                  className="rounded bg-gray-100 px-2 py-1 font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Footer Navigation
                </button>
                <button
                  type="button"
                  onClick={() => { setNewName("Mobile Navigation"); setNewLocation("mobile_main"); }}
                  className="rounded bg-gray-100 px-2 py-1 font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Mobile Menu
                </button>
              </div>
              <Field label="Menu name"><Input value={newName} onChange={setNewName} required autoFocus placeholder="e.g. Footer links" /></Field>
              <Field label="Location identifier" hint="Lowercase letters and underscores. Spaces are converted for you.">
                <Input value={newLocation} onChange={setNewLocation} required placeholder="footer_links" className="font-mono text-[13px]" />
              </Field>
              {createError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{createError}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowCreate(false)} className={btnSecondary}>Cancel</button>
                <button type="submit" className={btnPrimary}>Create menu</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Embed Code Modal ─────────────────────────────────────────────── */}
      {showEmbed && (() => {
        const currentMenu = menus.find((m) => m.id === selectedMenuId);
        const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
        const siteUrl = typeof window !== "undefined" ? window.location.origin : "";
        const embedCode = currentMenu
          ? `<!-- Arab Academy Menu Embed — "${currentMenu.name}" -->\n<div data-aa-menu\n     data-api="${apiUrl}"\n     data-site="${siteUrl}"\n     data-location="${currentMenu.location}"\n     data-dir="ltr"\n     data-accent="#9C2444"></div>\n<script src="${siteUrl}/embed/aa-menu.js" defer><\/script>`
          : "";
        const htmlSnapshotUrl = currentMenu
          ? `${apiUrl}/api/v1/public/menus/${currentMenu.location}/html`
          : "";

        const handleCopy = () => {
          navigator.clipboard.writeText(embedCode).then(() => {
            setEmbedCopied(true);
            setTimeout(() => setEmbedCopied(false), 2500);
          });
        };

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShowEmbed(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Embed code"
          >
            <div
              className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-gray-900"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                    Embed &ldquo;{currentMenu?.name}&rdquo;
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    Paste these two lines into any HTML page, WordPress, or Wix site — the menu updates automatically.
                  </p>
                </div>
                <button type="button" onClick={() => setShowEmbed(false)} className={iconBtn} aria-label="Close">
                  <Ico name="x" />
                </button>
              </div>

              {/* Body */}
              <div className="space-y-5 p-6">
                {/* Method A — Live Embed */}
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      ⭐ Method A — Live Embed
                    </span>
                    <span className="text-xs text-gray-500">Updates automatically when you edit in this panel</span>
                  </div>
                  <div className="relative">
                    <pre
                      dir="ltr"
                      className="overflow-x-auto rounded-xl bg-gray-950 p-4 text-xs leading-relaxed text-green-300"
                    >
                      {embedCode}
                    </pre>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="absolute right-2.5 top-2.5 flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
                    >
                      {embedCopied ? <><Ico name="check" className="text-emerald-400" /> Copied!</> : <><Ico name="copy" /> Copy</>}
                    </button>
                  </div>
                </div>

                {/* Method B — Static HTML */}
                {currentMenu && (
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                        Method B — Static HTML snapshot
                      </span>
                      <span className="text-xs text-gray-500">For emails or no-JS pages (copy after each edit)</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                      <code dir="ltr" className="flex-1 truncate font-mono text-xs text-gray-700 dark:text-gray-300">
                        {htmlSnapshotUrl}
                      </code>
                      <a
                        href={htmlSnapshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${btnSecondary} shrink-0 !py-1 text-xs`}
                      >
                        Open ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(htmlSnapshotUrl)}
                        className={`${btnSecondary} shrink-0 !py-1 text-xs`}
                      >
                        <Ico name="copy" /> URL
                      </button>
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/10">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Notes</p>
                  <ul className="mt-1 space-y-1 text-xs text-amber-700 dark:text-amber-400">
                    <li>• The API must be reachable from the external site (public domain, not localhost).</li>
                    <li>• Add the external domain to <code className="font-mono">EMBED_ALLOWED_ORIGINS</code> in your backend <code className="font-mono">.env</code>.</li>
                    <li>• If the host site has a strict CSP, it must allow <code className="font-mono">script-src</code> and <code className="font-mono">connect-src</code> for this domain.</li>
                    <li>• Changes appear within ~60 seconds (browser cache TTL).</li>
                  </ul>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end border-t border-gray-200 px-6 py-3 dark:border-gray-800">
                <button type="button" onClick={() => setShowEmbed(false)} className={btnSecondary}>
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}