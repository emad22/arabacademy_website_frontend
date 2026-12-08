"use client";

import React from "react";
import type { BuilderNode } from "../../../core/types";
import { useEditorStore } from "../../store/editorStore";

interface MotionTabProps {
  node: BuilderNode;
}

const ENTRANCE_OPTIONS = [
  { label: "None", value: "none" },
  { label: "Fade In", value: "fade" },
  { label: "Fade In Up", value: "fade-up" },
  { label: "Fade In Down", value: "fade-down" },
  { label: "Fade In Left", value: "fade-left" },
  { label: "Fade In Right", value: "fade-right" },
  { label: "Zoom In", value: "zoom-in" },
  { label: "Zoom Out", value: "zoom-out" },
  { label: "Bounce In", value: "bounce-in" },
];

const HOVER_OPTIONS = [
  { label: "None", value: "none" },
  { label: "Grow", value: "grow" },
  { label: "Shrink", value: "shrink" },
  { label: "Pulse", value: "pulse" },
  { label: "Float", value: "float" },
  { label: "Glow", value: "glow" },
];

const LOOP_OPTIONS = [
  { label: "None", value: "none" },
  { label: "Pulse", value: "pulse" },
  { label: "Float", value: "float" },
  { label: "Spin", value: "spin" },
];

export function MotionTab({ node }: MotionTabProps) {
  const updateNodeMotion = useEditorStore((s) => s.updateNodeMotion);
  const motion = node.motion || {};

  const handleChange = (key: string, value: unknown) => {
    updateNodeMotion(node.id, {
      ...motion,
      [key]: value,
    });
  };

  return (
    <div style={{ padding: "12px 16px" }}>
      {/* Entrance Animation */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Entrance Animation
        </label>
        <select
          value={motion.entrance || "none"}
          onChange={(e) => handleChange("entrance", e.target.value)}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px", background: "white" }}
        >
          {ENTRANCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span style={{ fontSize: "10px", color: "#94a3b8", display: "block", marginTop: "2px" }}>
          Plays once when the element scrolls into view.
        </span>
      </div>

      {/* Hover Animation */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Hover Animation
        </label>
        <select
          value={motion.hover || "none"}
          onChange={(e) => handleChange("hover", e.target.value)}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px", background: "white" }}
        >
          {HOVER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Loop Animation */}
      <div style={{ marginBottom: "14px" }}>
        <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#475569", marginBottom: "4px" }}>
          Loop / Continuous Animation
        </label>
        <select
          value={motion.loop || "none"}
          onChange={(e) => handleChange("loop", e.target.value)}
          style={{ width: "100%", padding: "6px 8px", fontSize: "12px", border: "1px solid #cbd5e1", borderRadius: "6px", background: "white" }}
        >
          {LOOP_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Duration Slider */}
      <div style={{ marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
          <label style={{ fontSize: "11px", fontWeight: 600, color: "#475569" }}>
            Duration (ms)
          </label>
          <span style={{ fontSize: "11px", color: "#64748b" }}>{motion.duration ?? 600}ms</span>
        </div>
        <input
          type="range"
          min={100}
          max={3000}
          step={50}
          value={motion.duration ?? 600}
          onChange={(e) => handleChange("duration", Number(e.target.value))}
          style={{ width: "100%" }}
        />
      </div>

      {/* Delay Slider */}
      <div style={{ marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
          <label style={{ fontSize: "11px", fontWeight: 600, color: "#475569" }}>
            Delay (ms)
          </label>
          <span style={{ fontSize: "11px", color: "#64748b" }}>{motion.delay ?? 0}ms</span>
        </div>
        <input
          type="range"
          min={0}
          max={2000}
          step={50}
          value={motion.delay ?? 0}
          onChange={(e) => handleChange("delay", Number(e.target.value))}
          style={{ width: "100%" }}
        />
      </div>
    </div>
  );
}
