"use client";

import React, { useState } from "react";
import { z } from "zod";
import { registerWidget } from "../index";
import type { BuilderNode } from "../../core/types";
import type { WidgetDefinition } from "../../core/schema";
import { getNodeClasses } from "../../style/compile";

// ─── Video Widget ─────────────────────────────────────────────────────────────

const VideoPropsSchema = z.object({
  url: z.string().default("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
  aspectRatio: z.enum(["16:9", "4:3", "1:1"]).default("16:9"),
});

type VideoProps = z.infer<typeof VideoPropsSchema>;

function toEmbedUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    if (url.hostname.includes("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
      if (url.pathname.startsWith("/embed/")) return rawUrl;
    }
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.slice(1);
      if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
    }
    if (url.hostname.includes("vimeo.com")) {
      const id = url.pathname.replace(/^\//, "");
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    // Return empty if invalid
  }
  return rawUrl;
}

function VideoRender({ node, props }: { node: BuilderNode; props: VideoProps }) {
  const embedUrl = toEmbedUrl(props.url || "");
  const aspectPadding = props.aspectRatio === "4:3" ? "75%" : props.aspectRatio === "1:1" ? "100%" : "56.25%";

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-video")}
      style={{ position: "relative", width: "100%", paddingTop: aspectPadding, background: "#000", borderRadius: "12px", overflow: "hidden" }}
    >
      <iframe
        src={embedUrl}
        title="Video embed"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          border: "none",
        }}
      />
    </div>
  );
}

registerWidget({
  type: "video",
  label: "Video",
  icon: "Video",
  category: "media",
  propsSchema: VideoPropsSchema,
  defaults: () => ({ url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", aspectRatio: "16:9" }),
  controls: [
    { key: "url", label: "YouTube or Vimeo URL", type: "text", placeholder: "https://www.youtube.com/watch?v=..." },
    {
      key: "aspectRatio",
      label: "Aspect Ratio",
      type: "select",
      options: [
        { label: "16:9 (Widescreen)", value: "16:9" },
        { label: "4:3 (Standard)", value: "4:3" },
        { label: "1:1 (Square)", value: "1:1" },
      ],
    },
  ],
  Render: VideoRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Google Map Widget ────────────────────────────────────────────────────────

const MapPropsSchema = z.object({
  embedUrl: z.string().default("https://maps.google.com/maps?q=Cairo,%20Egypt&t=&z=13&ie=UTF8&iwloc=&output=embed"),
  height: z.string().default("350px"),
});

type MapProps = z.infer<typeof MapPropsSchema>;

function MapRender({ node, props }: { node: BuilderNode; props: MapProps }) {
  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-map")}
      style={{ width: "100%", height: props.height || "350px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0" }}
    >
      <iframe
        src={props.embedUrl}
        title="Google Map"
        loading="lazy"
        style={{ width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}

registerWidget({
  type: "map",
  label: "Google Map",
  icon: "MapPin",
  category: "media",
  propsSchema: MapPropsSchema,
  defaults: () => ({
    embedUrl: "https://maps.google.com/maps?q=Cairo,%20Egypt&t=&z=13&ie=UTF8&iwloc=&output=embed",
    height: "350px",
  }),
  controls: [
    { key: "embedUrl", label: "Map Embed URL", type: "text" },
    { key: "height", label: "Height", type: "text", placeholder: "350px" },
  ],
  Render: MapRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Gallery Widget ───────────────────────────────────────────────────────────

const GalleryImageSchema = z.object({
  src: z.string().default("https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800"),
  alt: z.string().default("Gallery photo"),
  caption: z.string().optional(),
});

const GalleryPropsSchema = z.object({
  images: z.array(GalleryImageSchema).default([
    { src: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800", alt: "Study room", caption: "Interactive classrooms" },
    { src: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800", alt: "Students", caption: "Cultural events" },
    { src: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800", alt: "Library", caption: "Arabic library" },
  ]),
  columns: z.number().int().min(1).max(6).default(3),
  gap: z.string().default("16px"),
});

type GalleryProps = z.infer<typeof GalleryPropsSchema>;

function GalleryRender({ node, props }: { node: BuilderNode; props: GalleryProps }) {
  const images = Array.isArray(props?.images) ? props.images : [];

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-gallery")}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${props.columns || 3}, 1fr)`,
        gap: props.gap || "16px",
      }}
    >
      {images.map((img, idx) => (
        <div key={idx} style={{ borderRadius: "8px", overflow: "hidden", position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.src}
            alt={img.alt || ""}
            style={{ width: "100%", height: "200px", objectFit: "cover", display: "block" }}
          />
          {img.caption && (
            <div style={{ padding: "6px 10px", fontSize: "11px", color: "#475569", background: "#f8fafc" }}>
              {img.caption}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

registerWidget({
  type: "gallery",
  label: "Image Gallery",
  icon: "Image",
  category: "media",
  propsSchema: GalleryPropsSchema,
  defaults: () => ({
    images: [
      { src: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=800", alt: "Learning Arabic", caption: "Classrooms" },
      { src: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800", alt: "Students", caption: "Graduation" },
    ],
    columns: 2,
    gap: "16px",
  }),
  controls: [
    { key: "columns", label: "Columns", type: "number", min: 1, max: 6 },
    { key: "gap", label: "Grid Gap", type: "text", placeholder: "16px" },
    {
      key: "images",
      label: "Images",
      type: "repeater",
      fields: [
        { key: "src", label: "Image URL", type: "image" },
        { key: "alt", label: "Alt Text", type: "text" },
        { key: "caption", label: "Caption", type: "text" },
      ],
    },
  ],
  Render: GalleryRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});

// ─── Slider / Carousel Widget ─────────────────────────────────────────────────

const SlideItemSchema = z.object({
  title: z.string().default("Slide Title"),
  desc: z.string().default("Slide description text."),
  image: z.string().default("https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=1200"),
  btnText: z.string().default("Learn More"),
  btnUrl: z.string().default("#"),
});

const SliderPropsSchema = z.object({
  slides: z.array(SlideItemSchema).default([
    { title: "Master Arabic Online", desc: "Native speaking instructors, flexible times, proven methodology.", image: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=1200", btnText: "Explore Courses", btnUrl: "#" },
    { title: "Join 25,000+ Students Worldwide", desc: "From beginners to diplomatic advanced training.", image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1200", btnText: "Start Free Trial", btnUrl: "#" },
  ]),
});

type SliderProps = z.infer<typeof SliderPropsSchema>;

function SliderRender({ node, props, isEditor }: { node: BuilderNode; props: SliderProps; isEditor?: boolean }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = Array.isArray(props?.slides) ? props.slides : [];
  const active = slides[currentSlide] || slides[0];

  if (!active) return null;

  return (
    <div
      id={node.anchorId || undefined}
      className={getNodeClasses(node, "builder-slider")}
      style={{
        position: "relative",
        borderRadius: "16px",
        overflow: "hidden",
        minHeight: "380px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.6)), url(${active.image}) center/cover no-repeat`,
        color: "white",
        textAlign: "center",
        padding: "40px 24px",
      }}
    >
      <div style={{ maxWidth: "600px" }}>
        <h2 style={{ fontSize: "28px", fontWeight: 800, margin: "0 0 12px", color: "white" }}>{active.title}</h2>
        <p style={{ fontSize: "15px", margin: "0 0 24px", opacity: 0.9, lineHeight: 1.6 }}>{active.desc}</p>
        {active.btnText && (
          <a
            href={isEditor ? "#" : active.btnUrl}
            onClick={(e) => isEditor && e.preventDefault()}
            style={{
              display: "inline-block",
              background: "#4f46e5",
              color: "white",
              padding: "10px 24px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
            }}
          >
            {active.btnText}
          </a>
        )}
      </div>

      {/* Prev / Next controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setCurrentSlide((currentSlide - 1 + slides.length) % slides.length)}
            style={{ position: "absolute", left: "16px", background: "rgba(255,255,255,0.2)", border: "none", color: "white", width: "36px", height: "36px", borderRadius: "50%", cursor: "pointer", fontSize: "16px" }}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((currentSlide + 1) % slides.length)}
            style={{ position: "absolute", right: "16px", background: "rgba(255,255,255,0.2)", border: "none", color: "white", width: "36px", height: "36px", borderRadius: "50%", cursor: "pointer", fontSize: "16px" }}
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}

registerWidget({
  type: "slider",
  label: "Hero Slider",
  icon: "Sliders",
  category: "media",
  propsSchema: SliderPropsSchema,
  defaults: () => ({
    slides: [
      { title: "Learn Arabic With Confidence", desc: "Top-rated accredited curriculum designed by language scholars.", image: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=1200", btnText: "Get Started", btnUrl: "#" },
    ],
  }),
  controls: [
    {
      key: "slides",
      label: "Slides",
      type: "repeater",
      fields: [
        { key: "title", label: "Slide Heading", type: "text" },
        { key: "desc", label: "Slide Subtext", type: "textarea" },
        { key: "image", label: "Background Image", type: "image" },
        { key: "btnText", label: "Button Label", type: "text" },
        { key: "btnUrl", label: "Button URL", type: "link" },
      ],
    },
  ],
  Render: SliderRender as unknown as WidgetDefinition<Record<string, unknown>>["Render"],
});
