import type { WidgetDefinition } from "../core/schema";
import type { BuilderNode } from "../core/types";
import { generateNodeId } from "../core/ids";

// Global widget registry
const registry = new Map<string, WidgetDefinition<Record<string, unknown>>>();

export const widgetRegistry = registry;

export function registerWidget<P extends Record<string, unknown>>(
  widget: WidgetDefinition<P>
): void {
  registry.set(widget.type, widget as WidgetDefinition<Record<string, unknown>>);
}

export function getWidget(type: string): WidgetDefinition<Record<string, unknown>> | undefined {
  return registry.get(type);
}

export function getAllWidgets(): WidgetDefinition<Record<string, unknown>>[] {
  return Array.from(registry.values());
}

export function getWidgetsByCategory(category: WidgetDefinition["category"]): WidgetDefinition<Record<string, unknown>>[] {
  return getAllWidgets().filter((w) => w.category === category);
}

/**
 * Creates a new BuilderNode instance for the given widget type.
 * Initializes default properties and sensible structure (e.g. sections get an initial column).
 */
export function createWidgetNode(type: string): BuilderNode {
  const widget = registry.get(type);
  const baseNode: BuilderNode = {
    id: generateNodeId(),
    type,
    props: widget ? widget.defaults() : {},
    style: {},
  };

  if (type === "section") {
    // When adding a section, give it an initial column with height and padding
    baseNode.children = [
      {
        id: generateNodeId(),
        type: "column",
        props: { span: 12, htmlTag: "div", padding: "16px" },
        style: {
          desktop: {
            normal: {
              padding: "16px",
            },
          },
        },
        children: [],
      },
    ];
    baseNode.style = {
      desktop: {
        normal: {
          padding: "32px 16px",
        },
      },
    };
  } else if (type === "column") {
    baseNode.children = [];
    baseNode.style = {
      desktop: {
        normal: {
          padding: "16px",
        },
      },
    };
  }

  return baseNode;
}
