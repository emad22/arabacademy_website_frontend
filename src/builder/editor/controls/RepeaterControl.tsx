"use client";

import React, { useState } from "react";
import type { ControlDef } from "../../core/schema";
import { ControlDispatcher } from "./ControlDispatcher";

interface RepeaterControlProps {
  control: ControlDef;
  value: Record<string, unknown>[];
  onChange: (val: Record<string, unknown>[]) => void;
}

export function RepeaterControl({ control, value, onChange }: RepeaterControlProps) {
  const items = Array.isArray(value) ? value : [];
  const [openIndex, setOpenIndex] = useState<number | null>(items.length > 0 ? 0 : null);

  const subFields = control.fields || [];

  const handleAddItem = () => {
    const newItem: Record<string, unknown> = {};
    for (const field of subFields) {
      if (field.type === "number") {
        newItem[field.key] = 0;
      } else if (field.type === "switch") {
        newItem[field.key] = false;
      } else if (field.type === "repeater") {
        newItem[field.key] = [];
      } else {
        newItem[field.key] = "";
      }
    }
    const next = [...items, newItem];
    onChange(next);
    setOpenIndex(next.length - 1);
  };

  const handleRemoveItem = (index: number) => {
    const next = items.filter((_, i) => i !== index);
    onChange(next);
    if (openIndex === index) {
      setOpenIndex(null);
    } else if (openIndex !== null && openIndex > index) {
      setOpenIndex(openIndex - 1);
    }
  };

  const handleDuplicateItem = (index: number) => {
    const clone = JSON.parse(JSON.stringify(items[index]));
    const next = [...items];
    next.splice(index + 1, 0, clone);
    onChange(next);
    setOpenIndex(index + 1);
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const next = [...items];
    const temp = next[index - 1];
    next[index - 1] = next[index];
    next[index] = temp;
    onChange(next);
    setOpenIndex(index - 1);
  };

  const handleMoveDown = (index: number) => {
    if (index >= items.length - 1) return;
    const next = [...items];
    const temp = next[index + 1];
    next[index + 1] = next[index];
    next[index] = temp;
    onChange(next);
    setOpenIndex(index + 1);
  };

  const handleUpdateItemField = (itemIndex: number, fieldKey: string, fieldValue: unknown) => {
    const next = [...items];
    next[itemIndex] = {
      ...next[itemIndex],
      [fieldKey]: fieldValue,
    };
    onChange(next);
  };

  const getItemLabel = (item: Record<string, unknown>, index: number) => {
    const possibleName = item.title || item.label || item.name || item.text || item.heading;
    if (typeof possibleName === "string" && possibleName.trim()) {
      return possibleName.length > 24 ? possibleName.substring(0, 24) + "…" : possibleName;
    }
    return `Item #${index + 1}`;
  };

  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <label style={{ fontSize: "11px", fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          {control.label} ({items.length})
        </label>
        <button
          type="button"
          onClick={handleAddItem}
          style={{
            fontSize: "11px",
            fontWeight: 600,
            color: "#4f46e5",
            background: "#eef2ff",
            border: "1px solid #c7d2fe",
            borderRadius: "5px",
            padding: "3px 8px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
          }}
        >
          <span>+</span> Add
        </button>
      </div>

      {items.length === 0 ? (
        <div style={{ padding: "16px", textAlign: "center", background: "#f8fafc", border: "1px dashed #cbd5e1", borderRadius: "8px", color: "#94a3b8", fontSize: "12px" }}>
          No items yet. Click &quot;Add&quot; to create one.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                style={{
                  border: "1px solid",
                  borderColor: isOpen ? "#818cf8" : "#e2e8f0",
                  borderRadius: "6px",
                  background: "white",
                  overflow: "hidden",
                }}
              >
                {/* Header bar */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "6px 8px",
                    background: isOpen ? "#f5f3ff" : "#f8fafc",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                >
                  <span style={{ fontSize: "11px", marginRight: "6px", color: "#6366f1" }}>
                    {isOpen ? "▼" : "▶"}
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "#1e293b", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {getItemLabel(item, index)}
                  </span>

                  {/* Actions: up, down, duplicate, delete */}
                  <div style={{ display: "flex", gap: "2px" }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveUp(index)}
                      title="Move up"
                      style={{
                        padding: "2px 5px",
                        fontSize: "11px",
                        border: "none",
                        background: "transparent",
                        cursor: index === 0 ? "default" : "pointer",
                        opacity: index === 0 ? 0.3 : 0.8,
                        color: "#475569",
                      }}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => handleMoveDown(index)}
                      title="Move down"
                      style={{
                        padding: "2px 5px",
                        fontSize: "11px",
                        border: "none",
                        background: "transparent",
                        cursor: index === items.length - 1 ? "default" : "pointer",
                        opacity: index === items.length - 1 ? 0.3 : 0.8,
                        color: "#475569",
                      }}
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateItem(index)}
                      title="Duplicate"
                      style={{
                        padding: "2px 5px",
                        fontSize: "11px",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#475569",
                      }}
                    >
                      ❐
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      title="Delete"
                      style={{
                        padding: "2px 5px",
                        fontSize: "11px",
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#ef4444",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Subfields body */}
                {isOpen && (
                  <div style={{ padding: "10px", background: "white", borderTop: "1px solid #e2e8f0" }}>
                    {subFields.map((field) => (
                      <ControlDispatcher
                        key={field.key}
                        control={field}
                        value={item[field.key]}
                        allProps={item}
                        onChange={(newVal) => handleUpdateItemField(index, field.key, newVal)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
