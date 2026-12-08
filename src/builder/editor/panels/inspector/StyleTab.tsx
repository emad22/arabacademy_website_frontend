"use client";

import React, { useState } from "react";
import type { BuilderNode } from "../../../core/types";
import type { Breakpoint, StateKey } from "../../../style/compile";
import { useEditorStore } from "../../store/editorStore";

interface StyleTabProps {
  node: BuilderNode;
}

type StyleSection = "layout" | "spacing" | "typography" | "background" | "border" | "customCss";

export function StyleTab({ node }: StyleTabProps) {
  const updateNodeStyle = useEditorStore((s) => s.updateNodeStyle);
  const activeDevice = useEditorStore((s) => s.device);

  const [device, setDevice] = useState<Breakpoint>(activeDevice);
  const [stateKey, setStateKey] = useState<StateKey>("normal");
  const [openSection, setOpenSection] = useState<StyleSection | null>("spacing");

  const currentStyles = (node.style?.[device]?.[stateKey] as Record<string, string>) || {};

  const handleStyleChange = (prop: string, value: string) => {
    updateNodeStyle(node.id, device, stateKey, { [prop]: value });
  };

  const handleResetOverride = () => {
    if (device === "desktop" && stateKey === "normal") return;
    // Clear styles for current device/stateKey
    updateNodeStyle(node.id, device, stateKey, {});
  };

  const hasOverride = device !== "desktop" || stateKey !== "normal";
  const overrideCount = Object.keys(currentStyles).length;

  const toggleSection = (section: StyleSection) => {
    setOpenSection(openSection === section ? null : section);
  };

  return (
    <div style={{ padding: "12px 16px" }}>
      {/* Device & State Switcher Bar */}
      <div style={{ background: "#f1f5f9", borderRadius: "8px", padding: "6px", marginBottom: "12px" }}>
        <div style={{ display: "flex", gap: "4px", marginBottom: "6px" }}>
          {(["desktop", "tablet", "mobile"] as Breakpoint[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDevice(d)}
              style={{
                flex: 1,
                padding: "4px",
                fontSize: "11px",
                fontWeight: 600,
                borderRadius: "5px",
                border: "none",
                background: device === d ? "#ffffff" : "transparent",
                color: device === d ? "#4f46e5" : "#64748b",
                boxShadow: device === d ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {d === "desktop" ? "🖥 Desktop" : d === "tablet" ? "📱 Tablet" : "📲 Mobile"}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "4px" }}>
          {(["normal", "hover"] as StateKey[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStateKey(st)}
              style={{
                flex: 1,
                padding: "3px",
                fontSize: "10px",
                fontWeight: 600,
                borderRadius: "4px",
                border: "none",
                background: stateKey === st ? "#4f46e5" : "transparent",
                color: stateKey === st ? "white" : "#64748b",
                cursor: "pointer",
                textTransform: "uppercase",
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {hasOverride && overrideCount > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", padding: "4px 8px", background: "#fef3c7", borderRadius: "6px" }}>
          <span style={{ fontSize: "11px", color: "#92400e" }}>
            Overriding {device} ({stateKey})
          </span>
          <button
            type="button"
            onClick={handleResetOverride}
            style={{ fontSize: "10px", color: "#b45309", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
          >
            Reset
          </button>
        </div>
      )}

      {/* Sections Accordion */}
      {/* 1. Spacing & Dimensions */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("spacing")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Size & Spacing</span>
          <span>{openSection === "spacing" ? "−" : "+"}</span>
        </button>
        {openSection === "spacing" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <StyleInput label="Width" prop="width" value={currentStyles.width} onChange={handleStyleChange} placeholder="e.g. 100%, 400px" />
            <StyleInput label="Max Width" prop="maxWidth" value={currentStyles.maxWidth} onChange={handleStyleChange} placeholder="e.g. 1200px" />
            <StyleInput label="Min Height" prop="minHeight" value={currentStyles.minHeight} onChange={handleStyleChange} placeholder="e.g. 200px" />
            <StyleInput label="Padding" prop="padding" value={currentStyles.padding} onChange={handleStyleChange} placeholder="e.g. 16px 24px" />
            <StyleInput label="Margin" prop="margin" value={currentStyles.margin} onChange={handleStyleChange} placeholder="e.g. 0 auto" />
          </div>
        )}
      </div>

      {/* 2. Layout */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("layout")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Layout (Flex / Grid)</span>
          <span>{openSection === "layout" ? "−" : "+"}</span>
        </button>
        {openSection === "layout" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <StyleSelect
              label="Display"
              prop="display"
              value={currentStyles.display}
              onChange={handleStyleChange}
              options={["", "block", "flex", "grid", "inline-block", "none"]}
            />
            <StyleSelect
              label="Flex Direction"
              prop="flexDirection"
              value={currentStyles.flexDirection}
              onChange={handleStyleChange}
              options={["", "row", "column", "row-reverse", "column-reverse"]}
            />
            <StyleSelect
              label="Align Items"
              prop="alignItems"
              value={currentStyles.alignItems}
              onChange={handleStyleChange}
              options={["", "flex-start", "center", "flex-end", "stretch"]}
            />
            <StyleSelect
              label="Justify Content"
              prop="justifyContent"
              value={currentStyles.justifyContent}
              onChange={handleStyleChange}
              options={["", "flex-start", "center", "flex-end", "space-between", "space-around"]}
            />
            <StyleInput label="Gap" prop="gap" value={currentStyles.gap} onChange={handleStyleChange} placeholder="e.g. 16px" />
          </div>
        )}
      </div>

      {/* 3. Typography */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("typography")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Typography</span>
          <span>{openSection === "typography" ? "−" : "+"}</span>
        </button>
        {openSection === "typography" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <StyleInput label="Font Size" prop="fontSize" value={currentStyles.fontSize} onChange={handleStyleChange} placeholder="e.g. 16px, 1.25rem" />
            <StyleSelect
              label="Font Weight"
              prop="fontWeight"
              value={currentStyles.fontWeight}
              onChange={handleStyleChange}
              options={["", "300", "400", "500", "600", "700", "800", "900"]}
            />
            <StyleInput label="Line Height" prop="lineHeight" value={currentStyles.lineHeight} onChange={handleStyleChange} placeholder="e.g. 1.5, 24px" />
            <StyleSelect
              label="Text Align"
              prop="textAlign"
              value={currentStyles.textAlign}
              onChange={handleStyleChange}
              options={["", "left", "center", "right", "justify"]}
            />
            <StyleInput label="Color" prop="color" value={currentStyles.color} onChange={handleStyleChange} placeholder="#hex or rgb" />
          </div>
        )}
      </div>

      {/* 4. Background */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("background")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Background</span>
          <span>{openSection === "background" ? "−" : "+"}</span>
        </button>
        {openSection === "background" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <StyleInput label="Background Color" prop="backgroundColor" value={currentStyles.backgroundColor} onChange={handleStyleChange} placeholder="#hex, rgb, or transparent" />
            <StyleInput label="Background Image" prop="backgroundImage" value={currentStyles.backgroundImage} onChange={handleStyleChange} placeholder="url('...')" />
            <StyleSelect
              label="Background Size"
              prop="backgroundSize"
              value={currentStyles.backgroundSize}
              onChange={handleStyleChange}
              options={["", "cover", "contain", "auto"]}
            />
            <StyleInput label="Opacity" prop="opacity" value={currentStyles.opacity} onChange={handleStyleChange} placeholder="0 to 1" />
          </div>
        )}
      </div>

      {/* 5. Border & Shadow */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("border")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Border & Shadow</span>
          <span>{openSection === "border" ? "−" : "+"}</span>
        </button>
        {openSection === "border" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <StyleInput label="Border Radius" prop="borderRadius" value={currentStyles.borderRadius} onChange={handleStyleChange} placeholder="e.g. 8px, 9999px" />
            <StyleInput label="Border Width" prop="borderWidth" value={currentStyles.borderWidth} onChange={handleStyleChange} placeholder="e.g. 1px" />
            <StyleSelect
              label="Border Style"
              prop="borderStyle"
              value={currentStyles.borderStyle}
              onChange={handleStyleChange}
              options={["", "none", "solid", "dashed", "dotted"]}
            />
            <StyleInput label="Border Color" prop="borderColor" value={currentStyles.borderColor} onChange={handleStyleChange} placeholder="#hex or rgb" />
            <StyleInput label="Box Shadow" prop="boxShadow" value={currentStyles.boxShadow} onChange={handleStyleChange} placeholder="e.g. 0 4px 6px -1px rgba(0,0,0,0.1)" />
          </div>
        )}
      </div>

      {/* 6. Custom CSS */}
      <div style={{ border: "1px solid #e2e8f0", borderRadius: "6px", marginBottom: "8px", overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => toggleSection("customCss")}
          style={{ width: "100%", padding: "8px 12px", background: "#f8fafc", border: "none", textAlign: "left", fontSize: "12px", fontWeight: 600, color: "#334155", display: "flex", justifyContent: "space-between", cursor: "pointer" }}
        >
          <span>Custom CSS</span>
          <span>{openSection === "customCss" ? "−" : "+"}</span>
        </button>
        {openSection === "customCss" && (
          <div style={{ padding: "10px 12px", background: "white" }}>
            <textarea
              rows={4}
              value={node.customCss || ""}
              placeholder={"color: red;\ntransform: rotate(2deg);"}
              onChange={(e) => {
                useEditorStore.getState().updateNodeMeta(node.id, { customCss: e.target.value });
              }}
              style={{
                width: "100%",
                padding: "6px 8px",
                fontSize: "11px",
                fontFamily: "monospace",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
            <span style={{ fontSize: "10px", color: "#94a3b8", display: "block", marginTop: "4px" }}>
              Raw CSS declarations applied directly to this node.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function StyleInput({
  label,
  prop,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  prop: string;
  value?: string;
  onChange: (prop: string, val: string) => void;
  placeholder?: string;
}) {
  return (
    <div style={{ marginBottom: "8px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <label style={{ fontSize: "11px", color: "#475569", width: "90px", flexShrink: 0 }}>
        {label}
      </label>
      <input
        type="text"
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(prop, e.target.value)}
        style={{
          flex: 1,
          padding: "4px 8px",
          fontSize: "11px",
          border: "1px solid #cbd5e1",
          borderRadius: "5px",
          outline: "none",
        }}
      />
    </div>
  );
}

function StyleSelect({
  label,
  prop,
  value,
  onChange,
  options,
}: {
  label: string;
  prop: string;
  value?: string;
  onChange: (prop: string, val: string) => void;
  options: string[];
}) {
  return (
    <div style={{ marginBottom: "8px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <label style={{ fontSize: "11px", color: "#475569", width: "90px", flexShrink: 0 }}>
        {label}
      </label>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(prop, e.target.value)}
        style={{
          flex: 1,
          padding: "4px 8px",
          fontSize: "11px",
          border: "1px solid #cbd5e1",
          borderRadius: "5px",
          outline: "none",
          background: "white",
        }}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt === "" ? "(default)" : opt}
          </option>
        ))}
      </select>
    </div>
  );
}
