"use client";

import React, { useState } from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode, ResolvedData } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Tabs Widget ───────────────────────────────────────────────────────────────

const CardItemSchema = z.object({
  title: z.string().default("Card Title"),
  desc: z.string().optional(),
  img: z.string().optional(),
  price: z.string().optional(),
  btn: z.string().default("Show Details"),
  url: z.string().default("#"),
});

const TabItemSchema = z.object({
  label: z.string().default("Tab"),
  shortcode: z.string().optional(),
  cards: z.array(CardItemSchema).default([]),
});

const TabsPropsSchema = z.object({
  tabs: z.array(TabItemSchema).default([
    {
      label: "All Courses",
      cards: [
        { title: "Modern Standard Arabic", desc: "Foundational course for all levels.", price: "$99", btn: "Enroll Now", url: "#" },
        { title: "Egyptian Colloquial", desc: "Speak Egyptian dialect fluently.", price: "$89", btn: "Enroll Now", url: "#" },
      ],
    },
    {
      label: "Quranic Arabic",
      cards: [
        { title: "Quran Reading & Tajweed", desc: "Learn correct recitation rules.", price: "$120", btn: "Enroll Now", url: "#" },
      ],
    },
  ]),
  variant: z.enum(["pills", "underline", "boxed"]).default("pills"),
  // "custom" keeps the original design (e.g. a Figma export) through inline styles
  // captured by the HTML converter; "preset" uses the fixed variant styles below.
  styleMode: z.enum(["preset", "custom"]).default("preset"),
  initialActive: z.number().default(0),
  barStyle: z.record(z.string(), z.string()).optional(),
  tabStyle: z.record(z.string(), z.string()).optional(),
  activeTabStyle: z.record(z.string(), z.string()).optional(),
});

type TabsProps = z.infer<typeof TabsPropsSchema>;

function TabsRender({
  node,
  props,
  data,
  isEditor,
}: {
  node: BuilderNode;
  props: TabsProps;
  data?: ResolvedData;
  isEditor?: boolean;
}) {
  const [activeTab, setActiveTab] = useState(Number(props?.initialActive) || 0);
  const tabs = Array.isArray(props?.tabs) ? props.tabs : [];
  const currentTab = tabs[activeTab] || tabs[0];

  if (props?.styleMode === "custom") {
    const barStyle = (props.barStyle || {}) as React.CSSProperties;
    const tabStyle = (props.tabStyle || {}) as React.CSSProperties;
    const activeTabStyle = (props.activeTabStyle || {}) as React.CSSProperties;
    return (
      <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-tabs")}>
        <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: "8px", ...barStyle }}>
          {tabs.map((tab, idx) => {
            const isActive = activeTab === idx;
            return (
              <button
                key={idx}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(idx)}
                style={{
                  border: "none",
                  cursor: "pointer",
                  font: "inherit",
                  backgroundColor: "transparent",
                  ...tabStyle,
                  ...(isActive ? activeTabStyle : {}),
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // If the current tab has a shortcode, try to get cards from data
  let cards = Array.isArray(currentTab?.cards) ? currentTab.cards : [];
  if (currentTab?.shortcode && data && data[currentTab.shortcode]) {
    const scItems = data[currentTab.shortcode]?.items;
    if (Array.isArray(scItems)) {
      cards = scItems as unknown as typeof cards;
    }
  }

  const variantStyles: Record<string, { tab: React.CSSProperties; active: React.CSSProperties }> = {
    pills: {
      tab: { padding: "8px 16px", borderRadius: "9999px", background: "#f1f5f9", color: "#475569", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "13px" },
      active: { background: "#4f46e5", color: "white" },
    },
    underline: {
      tab: { padding: "8px 16px", background: "transparent", color: "#64748b", border: "none", borderBottom: "2px solid transparent", cursor: "pointer", fontWeight: 600, fontSize: "13px" },
      active: { color: "#4f46e5", borderBottom: "2px solid #4f46e5" },
    },
    boxed: {
      tab: { padding: "8px 16px", borderRadius: "6px", background: "#f8fafc", border: "1px solid #e2e8f0", color: "#475569", cursor: "pointer", fontWeight: 600, fontSize: "13px" },
      active: { background: "white", borderColor: "#4f46e5", color: "#4f46e5" },
    },
  };

  const vStyle = variantStyles[props.variant || "pills"];

  return (
    <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-tabs")}>
      {/* Tab Nav */}
      <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
        {tabs.map((tab, idx) => {
          const isActive = activeTab === idx;
          return (
            <button
              key={idx}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveTab(idx)}
              style={{
                ...vStyle.tab,
                ...(isActive ? vStyle.active : {}),
                transition: "all 150ms ease",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
        {cards.map((card, cIdx) => (
          <div
            key={cIdx}
            style={{
              background: "white",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            {card.img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.img}
                alt={card.title}
                style={{ width: "100%", height: "160px", objectFit: "cover", display: "block" }}
              />
            ) : null}
            <div style={{ padding: "16px", display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#1e293b" }}>{card.title}</h4>
                {card.price ? (
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#4f46e5" }}>{card.price}</span>
                ) : null}
              </div>
              {card.desc ? (
                <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748b", lineHeight: 1.5, flex: 1 }}>
                  {card.desc}
                </p>
              ) : null}
              <a
                href={isEditor ? "#" : card.url || "#"}
                onClick={(e) => isEditor && e.preventDefault()}
                style={{
                  display: "inline-block",
                  textAlign: "center",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  background: "#4f46e5",
                  color: "white",
                  textDecoration: "none",
                  fontSize: "12px",
                  fontWeight: 600,
                  marginTop: "auto",
                }}
              >
                {card.btn || "Show Details"}
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

registerWidget({
  type: "tabs",
  label: "Tabs & Grid",
  icon: "Tabs",
  category: "content",
  propsSchema: TabsPropsSchema,
  defaults: () => ({
    tabs: [
      {
        label: "Modern Standard",
        cards: [
          { title: "Arabic for Beginners", desc: "Start learning the Arabic alphabet and basic sentences.", price: "$79", btn: "View Course", url: "#" },
          { title: "Intermediate Grammar", desc: "Master Nahw and Sarf fundamentals.", price: "$99", btn: "View Course", url: "#" },
        ],
      },
      {
        label: "Colloquial",
        cards: [
          { title: "Egyptian Dialect", desc: "Speak like a native Egyptian in Cairo.", price: "$89", btn: "View Course", url: "#" },
        ],
      },
    ],
    variant: "pills",
  }),
  controls: [
    {
      key: "variant",
      label: "Style Variant",
      type: "select",
      options: [
        { label: "Pills", value: "pills" },
        { label: "Underline", value: "underline" },
        { label: "Boxed", value: "boxed" },
      ],
    },
    {
      key: "tabs",
      label: "Tabs",
      type: "repeater",
      fields: [
        { key: "label", label: "Tab Label", type: "text" },
        { key: "shortcode", label: "Shortcode (optional)", type: "text", placeholder: '[courses category="MSA"]' },
        {
          key: "cards",
          label: "Cards",
          type: "repeater",
          fields: [
            { key: "title", label: "Card Title", type: "text" },
            { key: "desc", label: "Description", type: "textarea" },
            { key: "img", label: "Image URL", type: "image" },
            { key: "price", label: "Price Tag", type: "text" },
            { key: "btn", label: "Button Label", type: "text" },
            { key: "url", label: "Link URL", type: "link" },
          ],
        },
      ],
    },
  ],
  Render: TabsRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Accordion / FAQ Widget ────────────────────────────────────────────────────

const AccordionItemSchema = z.object({
  title: z.string().default("Question / Item Title"),
  content: z.string().default("Answer or content goes here."),
});

const AccordionPropsSchema = z.object({
  items: z.array(AccordionItemSchema).default([
    { title: "How do I enroll in a course?", content: "You can click on any course, choose your preferred schedule, and complete the enrollment online." },
    { title: "Are classes one-on-one or group?", content: "We offer both private 1-on-1 sessions and small interactive group classes." },
    { title: "What is the refund policy?", content: "We offer a 100% satisfaction guarantee with full refund within the first 7 days." },
  ]),
});

type AccordionProps = z.infer<typeof AccordionPropsSchema>;

function AccordionRender({ node, props }: { node: BuilderNode; props: AccordionProps }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const items = Array.isArray(props?.items) ? props.items : [];

  return (
    <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-accordion")}>
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={idx}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              marginBottom: "8px",
              overflow: "hidden",
              background: "white",
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              style={{
                width: "100%",
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: isOpen ? "#f8fafc" : "white",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontSize: "14px",
                fontWeight: 600,
                color: "#1e293b",
              }}
            >
              <span>{item.title}</span>
              <span style={{ fontSize: "16px", color: "#6366f1", transition: "transform 200ms ease", transform: isOpen ? "rotate(180deg)" : "none" }}>
                ▼
              </span>
            </button>
            {isOpen && (
              <div style={{ padding: "14px 18px", fontSize: "13px", color: "#475569", lineHeight: 1.6, borderTop: "1px solid #f1f5f9" }}>
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

registerWidget({
  type: "accordion",
  label: "Accordion / FAQ",
  icon: "HelpCircle",
  category: "content",
  propsSchema: AccordionPropsSchema,
  defaults: () => ({
    items: [
      { title: "How do lessons work?", content: "Lessons take place online via our interactive classroom with native Arabic teachers." },
      { title: "Can I choose my lesson time?", content: "Yes! Our flexible scheduling allows you to choose dates and times that suit you." },
    ],
  }),
  controls: [
    {
      key: "items",
      label: "Accordion Items",
      type: "repeater",
      fields: [
        { key: "title", label: "Title / Question", type: "text" },
        { key: "content", label: "Content / Answer", type: "textarea" },
      ],
    },
  ],
  Render: AccordionRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Icon Box Widget ───────────────────────────────────────────────────────────

const IconBoxPropsSchema = z.object({
  icon: z.string().default("✨"),
  title: z.string().default("Feature Highlight"),
  desc: z.string().default("Brief description highlighting your key benefits and value proposition."),
  link: z.string().optional(),
});

type IconBoxProps = z.infer<typeof IconBoxPropsSchema>;

function IconBoxRender({ node, props }: { node: BuilderNode; props: IconBoxProps }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-icon-box")}
      style={{
        padding: "24px",
        borderRadius: "12px",
        background: "white",
        border: "1px solid #e2e8f0",
      }}
    >
      <div style={{ fontSize: "32px", marginBottom: "12px" }}>{props.icon}</div>
      <h3 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: 700, color: "#1e293b" }}>{props.title}</h3>
      <p style={{ margin: 0, fontSize: "13px", color: "#64748b", lineHeight: 1.6 }}>{props.desc}</p>
    </div>
  );
}

registerWidget({
  type: "icon_box",
  label: "Icon Box",
  icon: "Box",
  category: "content",
  propsSchema: IconBoxPropsSchema,
  defaults: () => ({
    icon: "🎓",
    title: "Expert Tutors",
    desc: "Learn with certified native Arabic speakers dedicated to your success.",
    link: "",
  }),
  controls: [
    { key: "icon", label: "Icon / Emoji", type: "text" },
    { key: "title", label: "Title", type: "text" },
    { key: "desc", label: "Description", type: "textarea" },
    { key: "link", label: "Link URL", type: "link" },
  ],
  Render: IconBoxRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Testimonials Widget ───────────────────────────────────────────────────────

const TestimonialItemSchema = z.object({
  quote: z.string().default("Arab Academy transformed my Arabic speaking skills in just 3 months!"),
  author: z.string().default("Sarah Jenkins"),
  role: z.string().default("Student, MSA Level 3"),
  rating: z.number().default(5),
});

const TestimonialsPropsSchema = z.object({
  items: z.array(TestimonialItemSchema).default([
    { quote: "The teachers are so supportive and the interactive lessons make learning effortless.", author: "David Miller", role: "Diplomat", rating: 5 },
    { quote: "Best Arabic program on the internet. Hands down.", author: "Amina Al-Mansoor", role: "University Student", rating: 5 },
  ]),
});

type TestimonialsProps = z.infer<typeof TestimonialsPropsSchema>;

function TestimonialsRender({ node, props }: { node: BuilderNode; props: TestimonialsProps }) {
  const items = Array.isArray(props?.items) ? props.items : [];
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-testimonials")}
      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}
    >
      {items.map((item, idx) => (
        <div
          key={idx}
          style={{
            background: "white",
            padding: "24px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ color: "#f59e0b", fontSize: "14px", marginBottom: "10px" }}>
            {"★".repeat(item.rating || 5)}
          </div>
          <p style={{ margin: "0 0 16px", fontSize: "14px", fontStyle: "italic", color: "#334155", lineHeight: 1.6, flex: 1 }}>
            &ldquo;{item.quote}&rdquo;
          </p>
          <div>
            <div style={{ fontWeight: 700, fontSize: "13px", color: "#1e293b" }}>{item.author}</div>
            <div style={{ fontSize: "11px", color: "#64748b" }}>{item.role}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

registerWidget({
  type: "testimonials",
  label: "Testimonials",
  icon: "MessageSquare",
  category: "content",
  propsSchema: TestimonialsPropsSchema,
  defaults: () => ({
    items: [
      { quote: "Amazing curriculum and phenomenal teachers!", author: "Marcus Vance", role: "Translator", rating: 5 },
    ],
  }),
  controls: [
    {
      key: "items",
      label: "Testimonials",
      type: "repeater",
      fields: [
        { key: "quote", label: "Quote", type: "textarea" },
        { key: "author", label: "Author Name", type: "text" },
        { key: "role", label: "Role / Subtitle", type: "text" },
        { key: "rating", label: "Star Rating (1-5)", type: "number", min: 1, max: 5 },
      ],
    },
  ],
  Render: TestimonialsRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Counters Widget ───────────────────────────────────────────────────────────

const CountersPropsSchema = z.object({
  number: z.number().default(25000),
  prefix: z.string().default(""),
  suffix: z.string().default("+"),
  label: z.string().default("Graduated Students"),
});

type CountersProps = z.infer<typeof CountersPropsSchema>;

function CountersRender({ node, props }: { node: BuilderNode; props: CountersProps }) {
  return (
    <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-counter")} style={{ textAlign: "center", padding: "16px" }}>
      <div style={{ fontSize: "36px", fontWeight: 800, color: "#4f46e5", lineHeight: 1.1, marginBottom: "4px" }}>
        {props.prefix}{props.number.toLocaleString()}{props.suffix}
      </div>
      <div style={{ fontSize: "13px", fontWeight: 600, color: "#64748b" }}>{props.label}</div>
    </div>
  );
}

registerWidget({
  type: "counters",
  label: "Number Counter",
  icon: "TrendingUp",
  category: "content",
  propsSchema: CountersPropsSchema,
  defaults: () => ({ number: 1000, prefix: "", suffix: "+", label: "Active Learners" }),
  controls: [
    { key: "number", label: "Target Number", type: "number" },
    { key: "prefix", label: "Prefix", type: "text" },
    { key: "suffix", label: "Suffix", type: "text" },
    { key: "label", label: "Label", type: "text" },
  ],
  Render: CountersRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Progress Bar Widget ───────────────────────────────────────────────────────

const ProgressPropsSchema = z.object({
  label: z.string().default("Proficiency"),
  percentage: z.number().min(0).max(100).default(85),
  color: z.string().default("#4f46e5"),
});

type ProgressProps = z.infer<typeof ProgressPropsSchema>;

function ProgressRender({ node, props }: { node: BuilderNode; props: ProgressProps }) {
  return (
    <div id={node.anchorId || undefined} className={getNodeClasses(node, "builder-progress")} style={{ marginBottom: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: "6px" }}>
        <span>{props.label}</span>
        <span>{props.percentage}%</span>
      </div>
      <div style={{ height: "8px", background: "#e2e8f0", borderRadius: "9999px", overflow: "hidden" }}>
        <div style={{ width: `${props.percentage}%`, height: "100%", background: props.color || "#4f46e5", borderRadius: "9999px" }} />
      </div>
    </div>
  );
}

registerWidget({
  type: "progress",
  label: "Progress Bar",
  icon: "BarChart",
  category: "content",
  propsSchema: ProgressPropsSchema,
  defaults: () => ({ label: "Speaking Fluency", percentage: 80, color: "#4f46e5" }),
  controls: [
    { key: "label", label: "Label", type: "text" },
    { key: "percentage", label: "Percentage (0-100)", type: "number", min: 0, max: 100 },
    { key: "color", label: "Bar Color", type: "color" },
  ],
  Render: ProgressRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Alert Widget ─────────────────────────────────────────────────────────────

const AlertPropsSchema = z.object({
  type: z.enum(["info", "success", "warning", "error"]).default("info"),
  title: z.string().default("Notice"),
  message: z.string().default("This is an important announcement for all students."),
});

type AlertProps = z.infer<typeof AlertPropsSchema>;

function AlertRender({ node, props }: { node: BuilderNode; props: AlertProps }) {
  const styles: Record<string, { bg: string; border: string; text: string; icon: string }> = {
    info: { bg: "#eff6ff", border: "#bfdbfe", text: "#1e40af", icon: "ℹ️" },
    success: { bg: "#f0fdf4", border: "#bbf7d0", text: "#166534", icon: "✓" },
    warning: { bg: "#fffbeb", border: "#fde68a", text: "#92400e", icon: "⚠" },
    error: { bg: "#fef2f2", border: "#fecaca", text: "#991b1b", icon: "✕" },
  };

  const st = styles[props.type || "info"];

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-alert")}
      style={{
        padding: "14px 18px",
        background: st.bg,
        border: `1px solid ${st.border}`,
        borderRadius: "8px",
        color: st.text,
        display: "flex",
        gap: "10px",
        alignItems: "flex-start",
      }}
    >
      <span style={{ fontSize: "16px" }}>{st.icon}</span>
      <div>
        <div style={{ fontWeight: 700, fontSize: "13px", marginBottom: "2px" }}>{props.title}</div>
        <div style={{ fontSize: "12px", lineHeight: 1.5 }}>{props.message}</div>
      </div>
    </div>
  );
}

registerWidget({
  type: "alert",
  label: "Alert Box",
  icon: "AlertCircle",
  category: "content",
  propsSchema: AlertPropsSchema,
  defaults: () => ({ type: "info", title: "Note", message: "Special promo: Save 20% on all quarterly courses this week!" }),
  controls: [
    {
      key: "type",
      label: "Alert Type",
      type: "select",
      options: [
        { label: "Information", value: "info" },
        { label: "Success", value: "success" },
        { label: "Warning", value: "warning" },
        { label: "Error", value: "error" },
      ],
    },
    { key: "title", label: "Title", type: "text" },
    { key: "message", label: "Message", type: "textarea" },
  ],
  Render: AlertRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
