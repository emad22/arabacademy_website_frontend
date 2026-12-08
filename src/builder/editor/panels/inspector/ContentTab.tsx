"use client";

import React from "react";
import type { BuilderNode } from "../../../core/types";
import { widgetRegistry } from "../../../registry";
import { useEditorStore } from "../../store/editorStore";
import { ControlDispatcher } from "../../controls/ControlDispatcher";
import { CustomHtmlInspector } from "./CustomHtmlInspector";

interface ContentTabProps {
  node: BuilderNode;
}

export function ContentTab({ node }: ContentTabProps) {
  const updateNodeProps = useEditorStore((s) => s.updateNodeProps);

  if (node.type === "custom-html") {
    return <CustomHtmlInspector node={node} />;
  }

  const widget = widgetRegistry.get(node.type);

  if (!widget || !widget.controls || widget.controls.length === 0) {
    return (
      <div style={{ color: "#94a3b8", fontSize: "12px", textAlign: "center", padding: "24px 0" }}>
        No content settings for this element.
      </div>
    );
  }

  const props = node.props || {};

  return (
    <div style={{ padding: "12px 16px" }}>
      {widget.controls.map((control) => (
        <ControlDispatcher
          key={control.key}
          control={control}
          value={props[control.key]}
          allProps={props}
          onChange={(newVal) => {
            updateNodeProps(node.id, { [control.key]: newVal });
          }}
        />
      ))}
    </div>
  );
}
