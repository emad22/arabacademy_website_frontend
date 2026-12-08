"use client";

import { useEffect, useRef, useState } from "react";
import HeroSection from "./sections/HeroSection";
import CoursesSection from "./sections/CoursesSection";
import FeaturesSection from "./sections/FeaturesSection";
import TestimonialsSection from "./sections/TestimonialsSection";
import CtaSection from "./sections/CtaSection";
import HtmlPageRenderer from "./HtmlPageRenderer";
import {
  FaqSection,
  StatsSection,
  VideoSection,
  RichTextSection,
  ContactSection,
  TeamSection,
  GallerySection,
  PartnersSection,
  PricingSection,
} from "./sections/AdditionalSections";
import FreeLessonBookingWidget from "./FreeLessonBookingWidget";

export interface PageSectionData {
  id?: number;
  section_type: string;
  title?: string;
  order: number;
  is_active: boolean;
  content: any;
  settings?: any;
}

import { sanitizeHtml } from "@/lib/sanitize";

interface DynamicPageRendererProps {
  slug: string;
  initialSections?: PageSectionData[];
  initialBuilderProject?: Record<string, unknown> | null;
  initialBuilderHtml?: string | null;
  initialBuilderCss?: string | null;
}

export default function DynamicPageRenderer({
  slug,
  initialSections,
  initialBuilderProject,
  initialBuilderHtml,
  initialBuilderCss,
}: DynamicPageRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [builderProject, setBuilderProject] = useState<Record<string, unknown> | null>(initialBuilderProject ?? null);
  const [sections, setSections] = useState<PageSectionData[]>(initialSections || []);
  const [builderHtml, setBuilderHtml] = useState<string | null>(initialBuilderHtml ?? null);
  const [builderCss, setBuilderCss] = useState(initialBuilderCss ?? "");
  // Show spinner only when the server passed no usable content at all.
  const hasServerContent =
    initialBuilderProject != null ||
    (initialBuilderHtml != null && initialBuilderHtml !== "") ||
    (initialSections != null && (initialSections as any[]).length > 0);
  const [loading, setLoading] = useState(!hasServerContent);


  // Automatic AJAX submission handling for any GrapesJS form
  useEffect(() => {
    if (!containerRef.current) return;
    const forms = containerRef.current.querySelectorAll("form");
    if (!forms.length) return;

    const handleSubmit = async (e: Event) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]') as HTMLButtonElement | null;
      const originalBtnText = submitBtn?.innerText || submitBtn?.getAttribute("value") || "Submit";

      const formData = new FormData(form);
      const payload: Record<string, any> = {};
      formData.forEach((value, key) => {
        payload[key] = value;
      });

      if (!payload.form_type) {
        payload.form_type = form.getAttribute("data-form-type") || "contact_us";
      }
      payload.page_slug = slug;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "Sending...";
      }

      let statusMsg = form.querySelector(".form-status-message") as HTMLElement | null;
      if (!statusMsg) {
        statusMsg = document.createElement("div");
        statusMsg.className = "form-status-message";
        statusMsg.style.cssText = "margin-top: 16px; padding: 12px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; text-align: center;";
        form.appendChild(statusMsg);
      }

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${apiUrl}/api/v1/public/forms/submit`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (data.success) {
          statusMsg.style.backgroundColor = "#ecfdf5";
          statusMsg.style.color = "#065f46";
          statusMsg.style.border = "1px solid #a7f3d0";
          statusMsg.innerText = data.message || "Thank you! Your message has been sent successfully.";
          form.reset();
        } else {
          statusMsg.style.backgroundColor = "#fef2f2";
          statusMsg.style.color = "#991b1b";
          statusMsg.style.border = "1px solid #fecaca";
          statusMsg.innerText = data.message || "Something went wrong. Please try again.";
        }
      } catch (err) {
        statusMsg.style.backgroundColor = "#fef2f2";
        statusMsg.style.color = "#991b1b";
        statusMsg.style.border = "1px solid #fecaca";
        statusMsg.innerText = "Network error. Please try again.";
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = originalBtnText;
        }
      }
    };

    forms.forEach((form) => form.addEventListener("submit", handleSubmit));
    return () => {
      forms.forEach((form) => form.removeEventListener("submit", handleSubmit));
    };
  }, [builderHtml, slug]);

  useEffect(() => {
    // Skip client-side fetch when the server already delivered full content via SSR props.
    // This prevents a redundant request and eliminates the NEXT_PUBLIC_API_URL requirement
    // on the browser side (the backend is only reachable server-to-server).
    if (hasServerContent) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    const fetchPage = async () => {
      try {
        // Use a Next.js Route Handler as a proxy so the browser never needs to know
        // the backend URL. Falls back to the direct API URL only as a last resort.
        const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (!res.ok) {
          return;
        }
        const json = await res.json();
        if (json.success && json.data && isMounted) {
          const data = json.data;
          if (data.builder_project != null) {
            setBuilderProject(data.builder_project);
          }
          if (data.builder_html != null) {
            setBuilderHtml(data.builder_html);
          }
          if (data.builder_css != null) {
            setBuilderCss(data.builder_css);
          }
          if (Array.isArray(data.sections) && data.sections.length > 0) {
            setSections(data.sections);
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic page:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchPage();
    return () => { isMounted = false; };
  }, [slug, hasServerContent]);

  // Default fallback for home (shown only when zero CMS content exists)
  const defaultSections: PageSectionData[] = [
    { section_type: "hero", order: 1, is_active: true, content: {
      headline: "Start Your Journey to Fluency with Arab Academy",
      subheadline: "Online Arabic courses for kids, teens, and adults — 24/7 with certified native speakers.",
      primary_btn_text: "START LEARNING TODAY", primary_btn_url: "/courses",
      secondary_btn_text: "FREE LESSON", secondary_btn_url: "/courses",
      badge_text: "Trusted by 150,000+ Students",
    }},
    { section_type: "courses",      order: 2, is_active: true, content: {} },
    { section_type: "stats",        order: 3, is_active: true, content: {
      title: "Arab Academy by the Numbers",
      items: [
        { value: "150,000+", label: "Students" },
        { value: "25+", label: "Years" },
        { value: "50+", label: "Teachers" },
        { value: "95%", label: "Satisfaction" },
      ],
    }},
    { section_type: "features",     order: 4, is_active: true, content: {} },
    { section_type: "testimonials", order: 5, is_active: true, content: {} },
    { section_type: "cta",          order: 6, is_active: true, content: {
      title: "Start Your Arabic Learning Journey Today",
      subtitle: "Book a free trial lesson with one of our expert Cairo educators.",
      button_text: "Get Started Free", button_url: "/courses",
    }},
  ];

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-brand-500 border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Loading page...</p>
        </div>
      </main>
    );
  }

  const hasCustomHtml = Boolean(
    typeof builderHtml === "string" && builderHtml.trim().length > 0
  );
  const customCssFiles = (builderProject?.cssFiles as any[]) || [];

  const activeSections = (sections || []).filter((s) => s.is_active);
  const hasSections = activeSections.length > 0;

  return (
    <main ref={containerRef} className="min-h-screen">
      {/* 1. Page Content (HTML / Rich Text) */}
      {hasCustomHtml ? (
        <HtmlPageRenderer
          html={sanitizeHtml(builderHtml!)}
          css={builderCss}
        />
      ) : hasSections ? (
        activeSections.map((sec, index) => {
          const key = sec.id || `${sec.section_type}-${index}`;
          switch (sec.section_type) {
            case "hero":         return <HeroSection         key={key} content={sec.content} />;
            case "courses":      return <CoursesSection      key={key} content={sec.content} />;
            case "features":     return <FeaturesSection     key={key} content={sec.content} />;
            case "testimonials": return <TestimonialsSection key={key} content={sec.content} />;
            case "cta":          return <CtaSection          key={key} content={sec.content} />;
            case "faq":          return <FaqSection          key={key} content={sec.content} />;
            case "stats":        return <StatsSection        key={key} content={sec.content} />;
            case "video":        return <VideoSection        key={key} content={sec.content} />;
            case "rich_text":    return <RichTextSection     key={key} content={sec.content} />;
            case "contact":      return <ContactSection      key={key} content={sec.content} />;
            case "team":         return <TeamSection         key={key} content={sec.content} />;
            case "gallery":      return <GallerySection      key={key} content={sec.content} />;
            case "partners":     return <PartnersSection     key={key} content={sec.content} />;
            case "pricing":      return <PricingSection      key={key} content={sec.content} />;
            case "booking_widget": return (
              <div key={key} className="py-12 px-4 bg-slate-50">
                <FreeLessonBookingWidget content={sec.content} />
              </div>
            );
            default:
              return null;
          }
        })
      ) : /* 5. Default Fallback for Home */
      slug === "home" ? (
        defaultSections.map((sec, index) => {
          const key = `default-${sec.section_type}-${index}`;
          switch (sec.section_type) {
            case "hero":         return <HeroSection         key={key} content={sec.content} />;
            case "courses":      return <CoursesSection      key={key} content={sec.content} />;
            case "features":     return <FeaturesSection     key={key} content={sec.content} />;
            case "testimonials": return <TestimonialsSection key={key} content={sec.content} />;
            case "cta":          return <CtaSection          key={key} content={sec.content} />;
            case "stats":        return <StatsSection        key={key} content={sec.content} />;
            default:             return null;
          }
        })
      ) : null}
    </main>
  );
}
