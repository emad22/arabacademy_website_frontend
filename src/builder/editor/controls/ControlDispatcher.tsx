"use client";

import React from "react";
import type { ControlDef } from "../../core/schema";
import { TextControl } from "./TextControl";
import { TextareaControl } from "./TextareaControl";
import { NumberControl } from "./NumberControl";
import { SelectControl } from "./SelectControl";
import { SwitchControl } from "./SwitchControl";
import { ColorControl } from "./ColorControl";
import { ImagePickerControl } from "./ImagePickerControl";
import { LinkControl } from "./LinkControl";
import { RepeaterControl } from "./RepeaterControl";
import { StructureSelector } from "./StructureSelector";
import { RichTextControl } from "./RichTextControl";

interface ControlDispatcherProps {
  control: ControlDef;
  value: unknown;
  allProps: Record<string, unknown>;
  onChange: (val: unknown) => void;
}

export function ControlDispatcher({ control, value, allProps, onChange }: ControlDispatcherProps) {
  // Condition check: if condition is defined, only show if condition.key matches condition.value
  if (control.condition) {
    const parentVal = allProps[control.condition.key];
    if (parentVal !== control.condition.value) {
      return null;
    }
  }

  switch (control.type) {
    case "text":
    case "shortcode":
      return <TextControl control={control} value={value as string} onChange={onChange} />;

    case "textarea":
      return <TextareaControl control={control} value={value as string} onChange={onChange} />;

    case "richtext":
      return <RichTextControl control={control} value={value as string} onChange={onChange} />;

    case "code":
      return (
        <div>
          {control.label && (
            <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {control.label}
            </label>
          )}
          <textarea
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={(control as { placeholder?: string }).placeholder ?? ""}
            rows={10}
            spellCheck={false}
            style={{
              width: "100%",
              fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', 'Monaco', monospace",
              fontSize: "12px",
              lineHeight: "1.6",
              background: "#0f172a",
              color: "#e2e8f0",
              border: "1px solid #334155",
              borderRadius: "6px",
              padding: "10px 12px",
              resize: "vertical",
              outline: "none",
              boxSizing: "border-box",
            }}
            onFocus={(e) => { e.currentTarget.style.borderColor = "#6366f1"; }}
            onBlur={(e) => { e.currentTarget.style.borderColor = "#334155"; }}
          />
        </div>
      );

    case "number":
      return <NumberControl control={control} value={value as number} onChange={onChange} />;

    case "select":
      return <SelectControl control={control} value={value as string} onChange={onChange} />;

    case "structure":
      return <StructureSelector control={control} value={value as string} onChange={onChange} />;

    case "switch":
      return <SwitchControl control={control} value={value as boolean} onChange={onChange} />;

    case "color":
      return <ColorControl control={control} value={value as string} onChange={onChange} />;

    case "image":
      return <ImagePickerControl control={control} value={value as string} onChange={onChange} />;

    case "link":
      return <LinkControl control={control} value={value as string} onChange={onChange} />;

    case "repeater":
      return (
        <RepeaterControl
          control={control}
          value={(value as Record<string, unknown>[]) || []}
          onChange={onChange}
        />
      );

    default:
      return <TextControl control={control} value={String(value ?? "")} onChange={onChange} />;
  }
}
