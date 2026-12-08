import React from "react";
import type { BuilderNode, ResolvedData } from "../core/types";
import { widgetRegistry } from "../registry/index";

interface NodeRendererProps {
  node: BuilderNode;
  data?: ResolvedData;
  isEditor?: boolean;
  renderChildren?: (children: BuilderNode[], data?: ResolvedData) => React.ReactNode;
}

/**
 * NodeRenderer — dispatches rendering to the registered widget.
 * Server-safe: no editor store imports, no "use client".
 */
export function NodeRenderer({ node, data, isEditor, renderChildren }: NodeRendererProps): React.ReactElement | null {
  const widget = widgetRegistry.get(node.type);

  if (!widget) {
    // Unknown widget — render a placeholder in editor, nothing in public
    if (isEditor) {
      return (
        <div className={`n-${node.id} border-2 border-dashed border-orange-300 bg-orange-50 p-3 rounded text-xs text-orange-600`}>
          Unknown widget type: <code>{node.type}</code>
        </div>
      );
    }
    return null;
  }

  const isContainer = node.type === "section" || node.type === "column" || Array.isArray(node.children);
  const renderedChildren = (isContainer || node.children) && renderChildren
    ? renderChildren(node.children || [], data)
    : null;

  const WidgetRender = widget.Render as React.ComponentType<{
    node: BuilderNode;
    props: Record<string, unknown>;
    data?: ResolvedData;
    isEditor?: boolean;
    children?: React.ReactNode;
  }>;
  const props = node.props;

  return (
    <WidgetRender
      node={node}
      props={props}
      data={data}
      isEditor={isEditor}
    >
      {renderedChildren}
    </WidgetRender>
  );
}
