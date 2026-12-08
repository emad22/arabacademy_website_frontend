"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";

interface ColorControlProps {
  control: ControlDef;
  value: string;
  onChange: (val: string) => void;
}

const PRESET_COLORS = [
  "transparent",
  "#ffffff",
  "#f8fafc",
  "#f1f5f9",
  "#e2e8f0",
  "#94a3b8",
  "#64748b",
  "#1e293b",
  "#0f172a",
  "#000000",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
];

export function ColorControl({ control, value, onChange }: ColorControlProps) {
  const hexValue = value && value.startsWith("#") ? value : "#000000";

  return (
    <div style={{ marginBottom: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
        <label style={{ fontSize: "11px", fontWeight: 600, color: "#475569" }}>
          {control.label}
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            style={{ fontSize: "10px", color: "#94a3b8", background: "none", border: "none", cursor: "pointer" }}
            title="Clear color"
          >
            Clear
          </button>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <input
          type="color"
          value={hexValue}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: "30px",
            height: "30px",
            padding: 0,
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            cursor: "pointer",
            background: "none",
          }}
        />
        <input
          type="text"
          value={value ?? ""}
          placeholder="#hex, rgb or transparent"
          onChange={(e) => onChange(e.target.value)}
          style={{
            flex: 1,
            padding: "6px 8px",
            fontSize: "12px",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            outline: "none",
            background: "white",
            color: "#1e293b",
            fontFamily: "monospace",
          }}
        />
      </div>

      {/* Preset dots */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "6px" }}>
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            title={color}
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "4px",
              background: color === "transparent" ? "repeating-conic-gradient(#cbd5e1 0% 25%, white 0% 50%) 50% / 8px 8px" : color,
              border: value === color ? "2px solid #4f46e5" : "1px solid #cbd5e1",
              cursor: "pointer",
              padding: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}
