"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";

export interface StructurePreset {
  key: string;
  label: string;
  description: string;
  spans: number[]; // out of 12
  percents: number[];
}

export const STRUCTURE_PRESETS: StructurePreset[] = [
  { key: "1", label: "1 Column", description: "100%", spans: [12], percents: [100] },
  { key: "2-equal", label: "2 Columns", description: "50% : 50% (1:1)", spans: [6, 6], percents: [50, 50] },
  { key: "2-1-3", label: "2 Columns (1:3)", description: "25% : 75%", spans: [3, 9], percents: [25, 75] },
  { key: "2-3-1", label: "2 Columns (3:1)", description: "75% : 25%", spans: [9, 3], percents: [75, 25] },
  { key: "2-1-2", label: "2 Columns (1:2)", description: "33% : 67%", spans: [4, 8], percents: [33, 67] },
  { key: "2-2-1", label: "2 Columns (2:1)", description: "67% : 33%", spans: [8, 4], percents: [67, 33] },
  { key: "3-equal", label: "3 Columns", description: "33% : 33% : 33%", spans: [4, 4, 4], percents: [33, 33, 34] },
  { key: "3-1-2-1", label: "3 Columns (1:2:1)", description: "25% : 50% : 25%", spans: [3, 6, 3], percents: [25, 50, 25] },
  { key: "3-2-1-1", label: "3 Columns (2:1:1)", description: "50% : 25% : 25%", spans: [6, 3, 3], percents: [50, 25, 25] },
  { key: "3-1-1-2", label: "3 Columns (1:1:2)", description: "25% : 25% : 50%", spans: [3, 3, 6], percents: [25, 25, 50] },
  { key: "4-equal", label: "4 Columns", description: "25% : 25% : 25% : 25%", spans: [3, 3, 3, 3], percents: [25, 25, 25, 25] },
];

interface StructureSelectorProps {
  control?: ControlDef;
  value: string;
  onChange: (val: string) => void;
  compact?: boolean;
}

export function StructureSelector({ value, onChange, compact = false }: StructureSelectorProps) {
  const currentKey = value || "1";

  return (
    <div style={{ marginBottom: compact ? "8px" : "16px" }}>
      <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "8px" }}>
        Select Column Structure
      </label>

      <div style={{
        display: "grid",
        gridTemplateColumns: compact ? "repeat(4, 1fr)" : "repeat(2, 1fr)",
        gap: "8px",
      }}>
        {STRUCTURE_PRESETS.map((preset) => {
          const isSelected = currentKey === preset.key;

          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => onChange(preset.key)}
              title={`${preset.label} (${preset.description})`}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: "5px",
                padding: "8px",
                borderRadius: "8px",
                border: isSelected ? "2px solid #4f46e5" : "1px solid #cbd5e1",
                background: isSelected ? "#eef2ff" : "#ffffff",
                cursor: "pointer",
                transition: "all 150ms ease",
                textAlign: "center",
              }}
            >
              {/* Visual Diagram */}
              <div style={{
                display: "flex",
                gap: "3px",
                height: "22px",
                width: "100%",
                background: "#f1f5f9",
                padding: "2px",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}>
                {preset.percents.map((pct, idx) => (
                  <div
                    key={idx}
                    style={{
                      flex: preset.spans[idx],
                      background: isSelected ? "#6366f1" : "#94a3b8",
                      borderRadius: "2px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      fontSize: "9px",
                      fontWeight: 700,
                      opacity: isSelected ? 1 : 0.75,
                      transition: "all 150ms ease",
                    }}
                  >
                    {!compact && `${pct}%`}
                  </div>
                ))}
              </div>

              {/* Label & Description */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px" }}>
                <span style={{ fontWeight: isSelected ? 700 : 600, color: isSelected ? "#4338ca" : "#334155" }}>
                  {preset.label}
                </span>
                <span style={{ color: "#64748b", fontSize: "9px" }}>
                  {preset.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
