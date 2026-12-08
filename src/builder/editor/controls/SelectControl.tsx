"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";

interface SelectControlProps {
  control: ControlDef;
  value: string;
  onChange: (val: string) => void;
}

export function SelectControl({ control, value, onChange }: SelectControlProps) {
  return (
    <div style={{ marginBottom: "12px" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
        {control.label}
      </label>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          padding: "6px 8px",
          fontSize: "12px",
          border: "1px solid #cbd5e1",
          borderRadius: "6px",
          outline: "none",
          background: "white",
          color: "#1e293b",
          boxSizing: "border-box",
          cursor: "pointer",
        }}
      >
        {control.options?.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
