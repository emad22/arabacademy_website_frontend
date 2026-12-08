"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";

interface NumberControlProps {
  control: ControlDef;
  value: number;
  onChange: (val: number) => void;
}

export function NumberControl({ control, value, onChange }: NumberControlProps) {
  return (
    <div style={{ marginBottom: "12px" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
        {control.label}
      </label>
      <input
        type="number"
        value={value ?? 0}
        min={control.min}
        max={control.max}
        step={control.step ?? 1}
        onChange={(e) => {
          const val = e.target.value === "" ? 0 : Number(e.target.value);
          onChange(val);
        }}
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
        }}
      />
    </div>
  );
}
