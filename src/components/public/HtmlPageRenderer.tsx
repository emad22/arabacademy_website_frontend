"use client";

import React from "react";
import { sanitizeCss, sanitizeHtml } from "@/lib/sanitize";

interface HtmlPageRendererProps {
  html: string;
  css?: string;
  className?: string;
}

export default function HtmlPageRenderer({
  html,
  css,
  className = "",
}: HtmlPageRendererProps) {
  if (!html) return null;

  const safeHtml = sanitizeHtml(html);
  const safeCss = css ? sanitizeCss(css) : "";

  return (
    <div className={`cms-page-content w-full ${className}`}>
      {safeCss && <style dangerouslySetInnerHTML={{ __html: safeCss }} />}
      <div
        className="prose max-w-none w-full dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
}
