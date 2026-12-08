"use client";

import React, { useEffect, useRef } from "react";
import type { ControlDef } from "../../core/schema";

interface RichTextControlProps {
  control: ControlDef;
  value: string;
  onChange: (val: string) => void;
}

/**
 * WYSIWYG editor for HTML-valued controls: the user edits formatted text, while
 * the underlying HTML (inline styles included) is kept behind the scenes.
 */
export function RichTextControl({ control, value, onChange }: RichTextControlProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    if (el.innerHTML !== (value ?? "")) el.innerHTML = value ?? "";
  }, [value]);

  return (
    <div style={{ marginBottom: "12px" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
        {control.label}
      </label>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        style={{
          minHeight: "72px",
          maxHeight: "260px",
          overflowY: "auto",
          padding: "8px 10px",
          fontSize: "13px",
          lineHeight: 1.5,
          border: "1px solid #cbd5e1",
          borderRadius: "6px",
          background: "white",
          color: "#1e293b",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}
