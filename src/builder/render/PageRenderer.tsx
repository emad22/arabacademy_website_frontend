"use client";

import React, { useEffect, useRef } from "react";
import type { BuilderNode, PageDocument, ResolvedData } from "../core/types";
import { compileCss } from "../style/compile";
import type { CompileMode } from "../style/compile";
import { NodeRenderer } from "./NodeRenderer";
import "../registry/bootstrap";

interface PageRendererProps {
  document: PageDocument;
  data?: ResolvedData;
  mode?: CompileMode;
  isEditor?: boolean;
  /** Wrapper applied around each top-level node — used by editor for selection chrome */
  NodeWrapper?: React.ComponentType<{ node: BuilderNode; children: React.ReactNode; depth?: number }>;
}

/**
 * PageRenderer — Universal, server-safe recursive renderer.
 * Used identically by the public site (SSR) and editor canvas.
 * No editor-specific imports here.
 */
export function PageRenderer({
  document,
  data,
  mode = "media",
  isEditor = false,
  NodeWrapper,
}: PageRendererProps): React.ReactElement {
  const css = compileCss(document.root, mode);
  const { dir, lang, customCss } = document.settings;
  const pageRef = useRef<HTMLDivElement>(null);

  // Entrance motions play once when the node scrolls into view.
  useEffect(() => {
    if (isEditor) return;
    const rootEl = pageRef.current;
    if (!rootEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const entrance = Array.from(
      rootEl.querySelectorAll<HTMLElement>('[class*="motion-entrance-"]')
    );
    if (!entrance.length) return;

    const viewportHeight = window.innerHeight || 0;
    const pending: HTMLElement[] = [];
    for (const el of entrance) {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportHeight && rect.bottom > 0) continue;
      el.style.opacity = "0";
      pending.push(el);
    }
    if (!pending.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          // Restart the CSS animation so it always plays when the node appears
          el.style.animation = "none";
          void el.offsetWidth;
          el.style.animation = "";
          el.style.opacity = "";
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    for (const el of pending) observer.observe(el);
    return () => observer.disconnect();
  }, [document, isEditor]);

  function renderNodes(nodes: BuilderNode[], depth = 0): React.ReactNode {
    return nodes.map((node) => {
      const rendered = (
        <NodeRenderer
          key={node.id}
          node={node}
          data={data}
          isEditor={isEditor}
          renderChildren={(children, childData) => renderNodes(children, depth + 1)}
        />
      );

      if (NodeWrapper) {
        return (
          <NodeWrapper key={node.id} node={node} depth={depth}>
            {rendered}
          </NodeWrapper>
        );
      }

      return rendered;
    });
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{ __html: css + (customCss ? `\n/* Page Custom CSS */\n${customCss}` : "") }}
      />
      <div
        ref={pageRef}
        className="builder-page"
        data-dir={dir}
        data-lang={lang}
        dir={dir}
        lang={lang}
      >
        {renderNodes(document.root)}
      </div>
    </>
  );
}
