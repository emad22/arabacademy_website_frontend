"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";

interface SwitchControlProps {
  control: ControlDef;
  value: boolean;
  onChange: (val: boolean) => void;
}

export function SwitchControl({ control, value, onChange }: SwitchControlProps) {
  const isChecked = Boolean(value);

  return (
    <div style={{ marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <label style={{ fontSize: "11px", fontWeight: 600, color: "#475569", cursor: "pointer" }}>
        {control.label}
      </label>
      <button
        type="button"
        role="switch"
        aria-checked={isChecked}
        onClick={() => onChange(!isChecked)}
        style={{
          width: "36px",
          height: "20px",
          borderRadius: "10px",
          background: isChecked ? "#4f46e5" : "#cbd5e1",
          border: "none",
          cursor: "pointer",
          position: "relative",
          transition: "background-color 150ms ease",
          padding: 0,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: "2px",
            left: isChecked ? "18px" : "2px",
            width: "16px",
            height: "16px",
            borderRadius: "50%",
            background: "white",
            transition: "left 150ms ease",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
          }}
        />
      </button>
    </div>
  );
}
