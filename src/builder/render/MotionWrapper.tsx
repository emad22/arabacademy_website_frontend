"use client";

import React, { useEffect, useRef } from "react";
import type { BuilderNode } from "../core/types";
import { getMotionClasses } from "../style/compile";

interface MotionWrapperProps {
  node: BuilderNode;
  children: React.ReactNode;
}

/**
 * MotionWrapper — Client component that activates entrance animations via IntersectionObserver.
 * Only used on the public site (not in editor). Respects prefers-reduced-motion.
 */
export function MotionWrapper({ node, children }: MotionWrapperProps): React.ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const motionClasses = getMotionClasses(node);
  const hasEntrance = !!(node.motion?.entrance && node.motion.entrance !== "none");

  useEffect(() => {
    if (!hasEntrance || !ref.current) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      if (ref.current) ref.current.style.opacity = "1";
      return;
    }

    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.style.opacity = "";
            el.classList.add(...motionClasses.split(" ").filter(Boolean));
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntrance, motionClasses]);

  if (!hasEntrance && !node.motion?.loop && !node.motion?.hover) {
    return <>{children}</>;
  }

  // Loop and hover classes are always applied; entrance starts hidden and activates on scroll
  const staticClasses = [
    node.motion?.loop && node.motion.loop !== "none" ? `motion-loop-${node.motion.loop}` : "",
    node.motion?.hover && node.motion.hover !== "none" ? `motion-hover-${node.motion.hover}` : "",
  ].filter(Boolean);

  return (
    <div
      ref={ref}
      className={staticClasses.join(" ")}
      style={hasEntrance ? { opacity: 0 } : undefined}
    >
      {children}
    </div>
  );
}
