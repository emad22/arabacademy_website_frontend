"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Global scroll-reveal observer for `[data-animate]` elements across the site.
 * Elements already in the viewport animate immediately; elements below the fold
 * stay hidden (`data-animate-state="pending"`) until scrolled into view.
 */
export function AnimationObserver(): null {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const applyDelay = (el: HTMLElement) => {
      const delay = el.getAttribute("data-animate-delay");
      if (delay && !el.style.getPropertyValue("--anim-delay")) {
        const normalized = /^\d+$/.test(delay.trim()) ? `${delay.trim()}ms` : delay.trim();
        el.style.setProperty("--anim-delay", normalized);
      }
    };

    const markVisible = (el: HTMLElement) => {
      applyDelay(el);
      el.setAttribute("data-animate-state", "visible");
    };

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      document
        .querySelectorAll<HTMLElement>("[data-animate]")
        .forEach(markVisible);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          markVisible(el);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    const registerElement = (el: HTMLElement) => {
      if (el.getAttribute("data-animate-state") === "visible") return;
      applyDelay(el);

      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < viewportHeight * 0.95 && rect.bottom > 0) {
        markVisible(el);
        return;
      }

      el.setAttribute("data-animate-state", "pending");
      observer.observe(el);
    };

    const scanTree = (root: ParentNode) => {
      if (root instanceof HTMLElement && root.hasAttribute("data-animate")) {
        registerElement(root);
      }
      root.querySelectorAll<HTMLElement>("[data-animate]").forEach(registerElement);
    };

    scanTree(document);

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLElement) {
            scanTree(node);
          }
        }
      }
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return null;
}
