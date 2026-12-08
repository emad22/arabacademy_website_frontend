"use client";

import { create, useStore } from "zustand";
import { immer } from "zustand/middleware/immer";
import { temporal, type TemporalState } from "zundo";
import type { BuilderNode, PageDocument, PageSettings, ResolvedData } from "../../core/types";
import type { Breakpoint } from "../../style/compile";
import {
  findNode,
  updateNode,
  removeNode,
  insertAdjacent,
  insertIntoParent,
  moveNode,
  cloneNodeWithNewIds,
  validateTreeLimits,
} from "../../core/tree";
import { generateNodeId } from "../../core/ids";

export type DeviceMode = Breakpoint;
export type PanelView = "widgets" | "layers" | "history" | "settings";

// ─── State shape ──────────────────────────────────────────────────────────────

export interface EditorState {
  // Document (tracked by history)
  root: BuilderNode[];
  settings: PageSettings;

  // Page metadata (not history-tracked)
  pageId: number | null;
  version: number;
  schemaVersion: 4;

  // Selection / hover
  selectedId: string | null;
  hoveredId: string | null;

  // Device preview
  device: DeviceMode;

  // Panel
  panel: PanelView;

  // Save state
  dirty: boolean;
  saving: boolean;
  saveStatus: "idle" | "saving" | "saved" | "conflict" | "error";
  lastSavedVersion: number;

  // Preview mode
  previewMode: boolean;

  // Shortcode data for editor preview
  resolvedData: ResolvedData;
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export interface EditorActions {
  // Initialization
  loadDocument: (doc: PageDocument, pageId: number, version: number) => void;

  // Selection
  selectNode: (id: string | null) => void;
  hoverNode: (id: string | null) => void;

  // Device
  setDevice: (device: DeviceMode) => void;

  // Panel
  setPanel: (panel: PanelView) => void;

  // Preview
  setPreviewMode: (on: boolean) => void;

  // Node mutations
  addNode: (node: BuilderNode, parentId: string | null, atIndex?: number) => boolean;
  addNodeAdjacent: (node: BuilderNode, siblingId: string, position: "before" | "after") => void;
  updateNodeProps: (id: string, props: Partial<Record<string, unknown>>) => void;
  updateNodeStyle: (
    id: string,
    device: DeviceMode,
    state: "normal" | "hover",
    styles: Record<string, string>
  ) => void;
  updateNodeMotion: (id: string, motion: Partial<BuilderNode["motion"]>) => void;
  updateNodeMeta: (id: string, meta: Partial<Pick<BuilderNode, "name" | "anchorId" | "className" | "customCss" | "hidden">>) => void;
  moveNode: (nodeId: string, targetParentId: string | null, atIndex?: number) => void;
  duplicateNode: (id: string) => void;
  deleteNode: (id: string) => void;
  /** Swap a node for a list of nodes at the exact same position (used by HTML conversion). */
  replaceNodeWithNodes: (id: string, nodes: BuilderNode[]) => boolean;
  updateSettings: (settings: Partial<PageSettings>) => void;

  // Save state
  markDirty: () => void;
  markSaving: () => void;
  markSaved: (newVersion: number) => void;
  markConflict: () => void;
  markError: () => void;

  // Resolved shortcode data
  setResolvedData: (data: ResolvedData) => void;

  // Snapshot for saving
  getDocumentSnapshot: () => PageDocument;
}

// ─── Store ────────────────────────────────────────────────────────────────────

type EditorStore = EditorState & EditorActions;

const INITIAL_SETTINGS: PageSettings = { dir: "ltr", lang: "en" };

export const useEditorStore = create<EditorStore>()(
  temporal(
    immer((set, get) => ({
      // Initial state
      root: [],
      settings: INITIAL_SETTINGS,
      pageId: null,
      version: 1,
      schemaVersion: 4,
      selectedId: null,
      hoveredId: null,
      device: "desktop",
      panel: "widgets",
      dirty: false,
      saving: false,
      saveStatus: "idle",
      lastSavedVersion: 1,
      previewMode: false,
      resolvedData: {},

      // ─── Initialization ───────────────────────────────────────────────
      loadDocument: (doc, pageId, version) =>
        set((state) => {
          state.root = doc.root;
          state.settings = doc.settings;
          state.pageId = pageId;
          state.version = version;
          state.lastSavedVersion = version;
          state.dirty = false;
          state.selectedId = null;
        }),

      // ─── Selection ───────────────────────────────────────────────────
      selectNode: (id) => set((state) => { state.selectedId = id; }),
      hoverNode: (id) => set((state) => { state.hoveredId = id; }),

      // ─── Device / Panel / Preview ────────────────────────────────────
      setDevice: (device) => set((state) => { state.device = device; }),
      setPanel: (panel) => set((state) => { state.panel = panel; }),
      setPreviewMode: (on) => set((state) => { state.previewMode = on; }),

      // ─── Node Mutations ───────────────────────────────────────────────
      addNode: (node, parentId, atIndex) => {
        let added = false;
        set((state) => {
          const validation = validateTreeLimits(state.root);
          if (!validation.valid) return; // rejected; caller decides what to do

          if (parentId === null) {
            const idx = atIndex ?? state.root.length;
            state.root.splice(idx, 0, node);
          } else {
            const result = insertIntoParent(state.root, parentId, node, atIndex);
            if (result) state.root = result;
          }
          state.selectedId = node.id;
          state.dirty = true;
          added = true;
        });
        return added;
      },

      addNodeAdjacent: (node, siblingId, position) =>
        set((state) => {
          const result = insertAdjacent(state.root, siblingId, node, position);
          if (result) {
            state.root = result;
            state.selectedId = node.id;
            state.dirty = true;
          }
        }),

      updateNodeProps: (id, props) =>
        set((state) => {
          state.root = updateNode(state.root, id, (n) => {
            const nextNode = {
              ...n,
              props: { ...n.props, ...props },
            };

            // If updating section layout preset, sync child columns dynamically
            if (n.type === "section" && props.layout && props.layout !== n.props?.layout) {
              const layoutConfigs: Record<string, number[]> = {
                "1": [12],
                "2-equal": [6, 6],
                "2-1-3": [3, 9],
                "2-3-1": [9, 3],
                "2-1-2": [4, 8],
                "2-2-1": [8, 4],
                "3-equal": [4, 4, 4],
                "3-1-2-1": [3, 6, 3],
                "3-2-1-1": [6, 3, 3],
                "3-1-1-2": [3, 3, 6],
                "4-equal": [3, 3, 3, 3],
              };

              const spans = layoutConfigs[props.layout as string] || [12];
              const targetCount = spans.length;
              const currentChildren = n.children || [];
              const result: BuilderNode[] = [];

              for (let i = 0; i < targetCount; i++) {
                const existing = currentChildren[i];
                if (existing && existing.type === "column") {
                  result.push({
                    ...existing,
                    props: { ...existing.props, span: spans[i] },
                  });
                } else {
                  result.push({
                    id: generateNodeId(),
                    type: "column",
                    props: { span: spans[i], htmlTag: "div", padding: "16px" },
                    style: {},
                    children: existing ? [existing] : [],
                  });
                }
              }

              // Preserve any overflow children into the last column
              if (currentChildren.length > targetCount) {
                const lastCol = result[result.length - 1];
                const overflowChildren = currentChildren.slice(targetCount).flatMap((c) => c.children || []);
                if (overflowChildren.length > 0) {
                  lastCol.children = [...(lastCol.children || []), ...overflowChildren];
                }
              }

              nextNode.children = result;
              nextNode.props.columns = targetCount;
            }

            return nextNode;
          });
          state.dirty = true;
        }),

      updateNodeStyle: (id, device, stateKey, styles) =>
        set((s) => {
          s.root = updateNode(s.root, id, (n) => {
            const existing = n.style?.[device]?.[stateKey] ?? {};
            return {
              ...n,
              style: {
                ...n.style,
                [device]: {
                  ...n.style?.[device],
                  [stateKey]: { ...existing, ...styles },
                },
              },
            };
          });
          s.dirty = true;
        }),

      updateNodeMotion: (id, motion) =>
        set((state) => {
          state.root = updateNode(state.root, id, (n) => ({
            ...n,
            motion: { ...n.motion, ...motion },
          }));
          state.dirty = true;
        }),

      updateNodeMeta: (id, meta) =>
        set((state) => {
          state.root = updateNode(state.root, id, (n) => ({ ...n, ...meta }));
          state.dirty = true;
        }),

      moveNode: (nodeId, targetParentId, atIndex) =>
        set((state) => {
          const result = moveNode(state.root, nodeId, targetParentId, atIndex);
          if (result) {
            state.root = result;
            state.dirty = true;
          }
        }),

      duplicateNode: (id) =>
        set((state) => {
          const node = findNode(state.root, id);
          if (!node) return;
          const clone = cloneNodeWithNewIds(node);
          const result = insertAdjacent(state.root, id, clone, "after");
          if (result) {
            state.root = result;
            state.dirty = true;
            state.selectedId = clone.id;
          }
        }),

      deleteNode: (id) =>
        set((state) => {
          const [newRoot, removed] = removeNode(state.root, id);
          if (removed) {
            state.root = newRoot;
            if (state.selectedId === id) state.selectedId = null;
            state.dirty = true;
          }
        }),

      replaceNodeWithNodes: (id, nodes) => {
        let replaced = false;
        set((state) => {
          if (nodes.length === 0) return;

          const firstResult = insertAdjacent(state.root, id, nodes[0], "before");
          if (!firstResult) return;
          let nextRoot = firstResult;
          for (let i = 1; i < nodes.length; i++) {
            const result = insertAdjacent(nextRoot, nodes[i - 1].id, nodes[i], "after");
            if (!result) return;
            nextRoot = result;
          }

          const [finalRoot, removed] = removeNode(nextRoot, id);
          if (!removed) return;
          // Net change is +0 sections, but keep the same structural limits.
          if (!validateTreeLimits(finalRoot).valid) return;

          state.root = finalRoot;
          state.selectedId = nodes[0].id;
          state.dirty = true;
          replaced = true;
        });
        return replaced;
      },

      updateSettings: (settings) =>
        set((state) => {
          state.settings = { ...state.settings, ...settings };
          state.dirty = true;
        }),

      // ─── Save state ──────────────────────────────────────────────────
      markDirty: () => set((state) => { state.dirty = true; }),
      markSaving: () => set((state) => { state.saving = true; state.saveStatus = "saving"; }),
      markSaved: (newVersion) =>
        set((state) => {
          state.saving = false;
          state.saveStatus = "saved";
          state.version = newVersion;
          state.lastSavedVersion = newVersion;
          // Only clear dirty if no new edits arrived during the save
          if (!state.dirty || state.lastSavedVersion === newVersion) {
            state.dirty = false;
          }
        }),
      markConflict: () =>
        set((state) => { state.saving = false; state.saveStatus = "conflict"; }),
      markError: () =>
        set((state) => { state.saving = false; state.saveStatus = "error"; }),

      setResolvedData: (data) => set((state) => { state.resolvedData = data; }),

      getDocumentSnapshot: () => {
        const { root, settings, schemaVersion } = get();
        return { schemaVersion, root, settings };
      },
    })),
    {
      // Only track root and settings in history (100 steps max)
      limit: 100,
      partialize: (state) => ({ root: state.root, settings: state.settings }),
    }
  )
);

// Convenience hooks
export const useTemporal = <T>(
  selector: (state: TemporalState<Pick<EditorState, "root" | "settings">>) => T
): T => useStore(useEditorStore.temporal, selector);

export const useSelectedNode = () => {
  const selectedId = useEditorStore((s) => s.selectedId);
  const root = useEditorStore((s) => s.root);
  if (!selectedId) return null;
  return findNode(root, selectedId);
};
