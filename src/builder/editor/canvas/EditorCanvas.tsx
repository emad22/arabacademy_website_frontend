"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEditorStore } from "../store/editorStore";
import type { BuilderNode } from "../../core/types";
import { findNode, isAncestorOf } from "../../core/tree";
import { generateNodeId } from "../../core/ids";
import { widgetRegistry } from "../../registry/index";
import { compileCss } from "../../style/compile";
import { PageRenderer } from "../../render/PageRenderer";

// ─── Live CSS Injector ────────────────────────────────────────────────────────
// Watches the editor tree and injects compiled CSS into a <style> tag so that
// style-panel changes (color, font-size, etc.) are visible on the canvas immediately.

function CanvasStyleInjector() {
  const root = useEditorStore((s) => s.root);
  const customCss = useEditorStore((s) => s.settings?.customCss ?? "");
  const css = useMemo(() => {
    const treeCss = compileCss(root, "container");
    return customCss ? `${treeCss}\n/* Page Custom CSS */\n${customCss}` : treeCss;
  }, [root, customCss]);

  useEffect(() => {
    const id = "builder-canvas-styles";
    let el = document.getElementById(id) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = css;
    return () => {
      // keep tag alive between re-renders; only remove on unmount of Shell
    };
  }, [css]);

  return null;
}

// ─── Drop Indicator ───────────────────────────────────────────────────────────

function DropIndicator({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="builder-drop-indicator" style={{
      height: "3px",
      background: "#6366f1",
      borderRadius: "2px",
      margin: "2px 0",
      boxShadow: "0 0 0 2px rgba(99,102,241,0.3)",
      pointerEvents: "none",
    }} />
  );
}

// ─── Drag Overlay ─────────────────────────────────────────────────────────────

function NodeDragOverlay({ node }: { node: BuilderNode | null }) {
  if (!node) return null;
  const widget = widgetRegistry.get(node.type);
  return (
    <div style={{
      background: "white",
      border: "2px solid #6366f1",
      borderRadius: "8px",
      padding: "8px 14px",
      fontSize: "13px",
      fontWeight: 600,
      color: "#4f46e5",
      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      pointerEvents: "none",
    }}>
      {widget?.icon && <span style={{ marginRight: "6px" }}>⠿</span>}
      {widget?.label ?? node.type}
    </div>
  );
}

// ─── Sortable Node Shell ───────────────────────────────────────────────────────

interface EditorNodeShellProps {
  node: BuilderNode;
  depth?: number;
  children: React.ReactNode;
  parentIsRow?: boolean;
}

export function EditorNodeShell({ node, depth = 0, children, parentIsRow = false }: EditorNodeShellProps) {
  const selectedId = useEditorStore((s) => s.selectedId);
  const hoveredId = useEditorStore((s) => s.hoveredId);
  const selectNode = useEditorStore((s) => s.selectNode);
  const hoverNode = useEditorStore((s) => s.hoverNode);
  const duplicateNode = useEditorStore((s) => s.duplicateNode);
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const addNode = useEditorStore((s) => s.addNode);
  const addNodeAdjacent = useEditorStore((s) => s.addNodeAdjacent);
  const isPreview = useEditorStore((s) => s.previewMode);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: node.id });

  const isSelected = selectedId === node.id;
  const isHovered = hoveredId === node.id;
  const widget = widgetRegistry.get(node.type);

  if (isPreview) {
    return <>{children}</>;
  }

  const isColumn = node.type === "column";
  const span = typeof node.props?.span === "number" ? node.props.span : 1;
  const widthMode = node.props?.widthMode;
  const fitsContent = isColumn && widthMode === "auto";
  const blockFlow = isColumn && widthMode === "block";
  const classWidth = (node.style?.desktop?.normal as Record<string, string> | undefined)?.width;
  const fixedPxWidth = typeof classWidth === "string" && /^\d+(?:\.\d+)?px$/.test(classWidth);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    position: "relative",
    ...(parentIsRow
      ? isColumn
        ? {
            flex: fitsContent ? (fixedPxWidth ? "0 0 auto" : "0 1 auto") : blockFlow ? "0 0 auto" : `${span} 1 0%`,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
          }
        : { width: "auto", flex: "0 1 auto" }
      : isColumn
        ? {
            flex: fitsContent || blockFlow ? "0 0 auto" : `${span} 1 0%`,
            minWidth: fitsContent ? undefined : "160px",
            display: "flex",
            flexDirection: "column",
            width: fitsContent ? "auto" : "100%",
          }
        : { width: "100%" }),
  };

  const outlineColor = isSelected ? "#6366f1" : isHovered ? "#a5b4fc" : "transparent";
  const outlineWidth = isSelected ? "2px" : "1px";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`builder-node-shell ${isSelected ? "is-selected" : ""} ${isHovered ? "is-hovered" : ""}`}
      onClick={(e) => { e.stopPropagation(); selectNode(node.id); }}
      onMouseEnter={(e) => { e.stopPropagation(); hoverNode(node.id); }}
      onMouseLeave={() => hoverNode(null)}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const widgetType = e.dataTransfer.getData("builder/widget-type");
        if (widgetType) {
          const { createWidgetNode } = require("../../registry/index");
          const newNode = createWidgetNode(widgetType);
          if (node.type === "section" || node.type === "column") {
            addNode(newNode, node.id);
          } else {
            addNodeAdjacent(newNode, node.id, "after");
          }
        }
      }}
    >
      {/* Selection outline */}
      <div style={{
        position: "absolute",
        inset: 0,
        outline: `${outlineWidth} solid ${outlineColor}`,
        outlineOffset: "-1px",
        borderRadius: "2px",
        pointerEvents: "none",
        zIndex: 10,
      }} />

      {/* Node label chip + actions (shown on hover/select) */}
      {(isSelected || isHovered) && (
        <div style={{
          position: "absolute",
          top: depth === 0 ? "4px" : "-24px",
          insetInlineStart: depth === 0 ? "8px" : 0,
          display: "flex",
          alignItems: "center",
          gap: "2px",
          zIndex: 20,
          pointerEvents: "auto",
        }}>
          {/* Drag handle */}
          <button
            {...attributes}
            {...listeners}
            title="Drag to reorder"
            onClick={(e) => e.stopPropagation()}
            style={{
              cursor: "grab",
              background: isSelected ? "#6366f1" : "#64748b",
              color: "white",
              border: "none",
              borderRadius: "4px 0 0 4px",
              padding: "2px 6px",
              fontSize: "11px",
              lineHeight: "18px",
              display: "flex",
              alignItems: "center",
            }}
          >
            ⠿
          </button>
          {/* Widget label */}
          <span style={{
            background: isSelected ? "#6366f1" : "#64748b",
            color: "white",
            fontSize: "11px",
            padding: "2px 6px",
            lineHeight: "18px",
            fontWeight: 600,
            maxWidth: "120px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}>
            {node.name || widget?.label || node.type}
          </span>
          {/* Structure split button for Section */}
          {node.type === "section" && (
            <button
              onClick={(e) => { e.stopPropagation(); selectNode(node.id); }}
              title="Change Column Structure"
              style={{ background: "#4338ca", color: "white", border: "none", padding: "2px 6px", fontSize: "11px", lineHeight: "18px", cursor: "pointer", fontWeight: 600 }}
            >
              ⊞ Split
            </button>
          )}
          {/* Add sibling column button for Column */}
          {node.type === "column" && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                const { generateNodeId } = require("../../core/ids");
                const newCol: BuilderNode = {
                  id: generateNodeId(),
                  type: "column",
                  props: { span: 6, htmlTag: "div", padding: "16px" },
                  style: {},
                  children: [],
                };
                addNodeAdjacent(newCol, node.id, "after");
              }}
              title="Add New Column"
              style={{ background: "#059669", color: "white", border: "none", padding: "2px 6px", fontSize: "11px", lineHeight: "18px", cursor: "pointer", fontWeight: 600 }}
            >
              + Col
            </button>
          )}
          {/* Duplicate */}
          <button
            onClick={(e) => { e.stopPropagation(); duplicateNode(node.id); }}
            title="Duplicate"
            style={{ background: "#475569", color: "white", border: "none", padding: "2px 5px", fontSize: "11px", lineHeight: "18px", cursor: "pointer" }}
          >⧉</button>
          {/* Delete */}
          <button
            onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }}
            title="Delete"
            style={{ background: "#ef4444", color: "white", border: "none", borderRadius: "0 4px 4px 0", padding: "2px 5px", fontSize: "11px", lineHeight: "18px", cursor: "pointer" }}
          >✕</button>
        </div>
      )}

      {children}
    </div>
  );
}

// ─── Sortable Canvas Nodes List ────────────────────────────────────────────────

interface CanvasNodeListProps {
  nodes: BuilderNode[];
  parentId: string | null;
  depth?: number;
}

export function CanvasNodeList({ nodes, parentId, depth = 0 }: CanvasNodeListProps) {
  const addNode = useEditorStore((s) => s.addNode);
  const root = useEditorStore((s) => s.root);
  const { findNode } = require("../../core/tree");
  const parentNode = parentId ? findNode(root, parentId) : null;
  const parentIsRow = parentNode?.type === "column" && parentNode?.props?.direction === "row";
  const { widgetRegistry } = require("../../registry/index");
  const { NodeRenderer } = require("../../render/NodeRenderer");

  if (nodes.length === 0) {
    return (
      <div
        className="canvas-empty-container"
        onClick={(e) => e.stopPropagation()}
        style={{
          minHeight: "70px",
          border: "2px dashed #cbd5e1",
          borderRadius: "8px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#94a3b8",
          fontSize: "12px",
          margin: "8px",
          padding: "16px",
          background: "rgba(248, 250, 252, 0.7)",
          cursor: "pointer",
          transition: "all 150ms ease",
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.style.borderColor = "#6366f1";
          e.currentTarget.style.background = "#eef2ff";
        }}
        onDragLeave={(e) => {
          e.currentTarget.style.borderColor = "#cbd5e1";
          e.currentTarget.style.background = "rgba(248, 250, 252, 0.7)";
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.style.borderColor = "#cbd5e1";
          e.currentTarget.style.background = "rgba(248, 250, 252, 0.7)";
          const widgetType = e.dataTransfer.getData("builder/widget-type");
          if (widgetType) {
            const { createWidgetNode } = require("../../registry/index");
            const newNode = createWidgetNode(widgetType);
            addNode(newNode, parentId);
          }
        }}
      >
        <span style={{ fontSize: "16px", color: "#6366f1", marginBottom: "2px" }}>+</span>
        <span>Drop widgets here</span>
      </div>
    );
  }

  return (
    <SortableContext items={nodes.map((n) => n.id)} strategy={verticalListSortingStrategy}>
      {nodes.map((node) => (
        <EditorNodeShell key={node.id} node={node} depth={depth} parentIsRow={parentIsRow}>
          <NodeRenderer
            node={node}
            isEditor={true}
            renderChildren={(children: BuilderNode[]) => (
              <CanvasNodeList nodes={children} parentId={node.id} depth={depth + 1} />
            )}
          />
        </EditorNodeShell>
      ))}

      {parentId === null && (
        <div
          className="canvas-bottom-dropzone"
          style={{
            margin: "32px 16px 48px",
            padding: "24px",
            border: "2px dashed #cbd5e1",
            borderRadius: "12px",
            textAlign: "center",
            color: "#64748b",
            background: "#f8fafc",
            cursor: "pointer",
            transition: "all 150ms ease",
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.style.borderColor = "#6366f1";
            e.currentTarget.style.background = "#eef2ff";
          }}
          onDragLeave={(e) => {
            e.currentTarget.style.borderColor = "#cbd5e1";
            e.currentTarget.style.background = "#f8fafc";
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.style.borderColor = "#cbd5e1";
            e.currentTarget.style.background = "#f8fafc";
            const widgetType = e.dataTransfer.getData("builder/widget-type");
            if (widgetType) {
              const { createWidgetNode } = require("../../registry/index");
              const newNode = createWidgetNode(widgetType);
              addNode(newNode, null);
            }
          }}
        >
          <div style={{ fontSize: "20px", marginBottom: "4px", color: "#6366f1" }}>+</div>
          <div style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>
            Drag and drop widgets here
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "2px" }}>
            Or click any widget in the left dock to insert below
          </div>
        </div>
      )}
    </SortableContext>
  );
}

// ─── Main Editor Canvas ────────────────────────────────────────────────────────

export function EditorCanvas() {
  const root = useEditorStore((s) => s.root);
  const settings = useEditorStore((s) => s.settings);
  const resolvedData = useEditorStore((s) => s.resolvedData);
  const device = useEditorStore((s) => s.device);
  const previewMode = useEditorStore((s) => s.previewMode);
  const selectNode = useEditorStore((s) => s.selectNode);
  const addNodeAction = useEditorStore((s) => s.addNode);
  const moveNodeAction = useEditorStore((s) => s.moveNode);

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [wrapperWidth, setWrapperWidth] = useState<number>(0);
  const [frameHeight, setFrameHeight] = useState<number>(0);
  const [fitToScreen, setFitToScreen] = useState<boolean>(true);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWrapperWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setFrameHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const DESKTOP_DESIGN_WIDTH = 1440;
  const shouldScaleDesktop =
    device === "desktop" &&
    !previewMode &&
    fitToScreen &&
    wrapperWidth > 0 &&
    wrapperWidth < DESKTOP_DESIGN_WIDTH;
  const scale = shouldScaleDesktop ? Math.max(0.35, (wrapperWidth - 24) / DESKTOP_DESIGN_WIDTH) : 1;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const deviceWidths: Record<string, string> = {
    desktop: "100%",
    tablet: "820px",
    mobile: "390px",
  };

  const canvasWidth = deviceWidths[device] || "100%";

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const nodeId = String(active.id);
    const overId = String(over.id);

    // Determine drop position
    const overIndex = root.findIndex((n) => n.id === overId);
    if (overIndex !== -1) {
      moveNodeAction(nodeId, null, overIndex);
    } else {
      moveNodeAction(nodeId, overId);
    }
  }

  const activeDragNode = activeDragId ? findNode(root, activeDragId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {/* Live CSS injection – keeps canvas styles in sync with the inspector */}
      <CanvasStyleInjector />

      {/* Canvas Container */}
      <div
        ref={wrapperRef}
        className="editor-canvas-wrapper"
        style={{
          flex: 1,
          overflow: "auto",
          background: "#f1f5f9",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
          position: "relative",
          padding: device === "desktop" ? (shouldScaleDesktop ? "20px 12px 60px" : "32px 0 60px 0") : "24px",
        }}
        onClick={() => selectNode(null)}
      >
        {/* Scaled outer box so scroll height matches visual height */}
        <div
          style={{
            width: shouldScaleDesktop ? `${Math.round(DESKTOP_DESIGN_WIDTH * scale)}px` : canvasWidth,
            maxWidth: shouldScaleDesktop ? undefined : "100%",
            height: shouldScaleDesktop && frameHeight > 0 ? `${Math.round(frameHeight * scale)}px` : undefined,
            position: "relative",
            flexShrink: 0,
          }}
        >
        {/* Device preview frame */}
        <div
          ref={frameRef}
          className="editor-canvas-frame"
          dir={settings?.dir || "ltr"}
          lang={settings?.lang || "en"}
          style={{
            width: shouldScaleDesktop ? `${DESKTOP_DESIGN_WIDTH}px` : "100%",
            transform: shouldScaleDesktop ? `scale(${scale})` : undefined,
            transformOrigin: "top left",
            transition: shouldScaleDesktop ? "none" : "width 300ms ease",
            background: "white",
            minHeight: "calc(100vh - 56px - 32px)",
            boxShadow: device !== "desktop" || shouldScaleDesktop ? "0 4px 24px rgba(0,0,0,0.08)" : "none",
            borderRadius: device !== "desktop" || shouldScaleDesktop ? "12px" : "0",
            paddingTop: "0",
            paddingBottom: "60px",
            fontFamily: settings?.fontFamily || undefined,
            // Container queries for editor responsive preview
            containerType: "inline-size",
            containerName: "editor-canvas",
            position: "relative",
          }}
          onClick={(e) => e.stopPropagation()}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            if (previewMode) return;
            e.preventDefault();
            const widgetType = e.dataTransfer.getData("builder/widget-type");
            if (widgetType) {
              const { createWidgetNode } = require("../../registry/index");
              const newNode = createWidgetNode(widgetType);
              addNodeAction(newNode, null);
            }
          }}
        >
          {previewMode ? (
            <PageRenderer
              document={{ schemaVersion: 4, root, settings }}
              data={resolvedData}
            />
          ) : (
            <CanvasNodeList nodes={root} parentId={null} />
          )}
        </div>
        </div>

        {/* Zoom Fit / 100% toggle for Desktop mode */}
        {device === "desktop" && !previewMode && wrapperWidth > 0 && wrapperWidth < DESKTOP_DESIGN_WIDTH && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFitToScreen((v) => !v);
            }}
            title="Toggle Fit-to-Screen vs 100% Native Width"
            style={{
              position: "fixed",
              bottom: "16px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 60,
              padding: "5px 12px",
              borderRadius: "999px",
              background: "rgba(30, 27, 75, 0.9)",
              color: "white",
              border: "1px solid rgba(255,255,255,0.2)",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            }}
          >
            {fitToScreen ? `🔍 Fit (${Math.round(scale * 100)}%) — Click for 100%` : "🔍 100% — Click to Fit"}
          </button>
        )}
      </div>

      <DragOverlay>
        <NodeDragOverlay node={activeDragNode} />
      </DragOverlay>
    </DndContext>
  );
}
