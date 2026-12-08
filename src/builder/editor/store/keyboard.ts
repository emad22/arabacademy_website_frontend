"use client";

import { useEffect } from "react";
import { useEditorStore } from "./editorStore";

/**
 * useKeyboardShortcuts — registers editor keyboard shortcuts.
 * Ctrl/Cmd+Z: undo, Ctrl/Cmd+Shift+Z (or Y): redo,
 * Delete/Backspace: delete selected node,
 * D: duplicate selected node,
 * Escape: deselect
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Skip if focused on an input, textarea, contenteditable, etc.
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().includes("MAC");
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        useEditorStore.temporal.getState().undo();
      } else if ((modifier && e.key === "z" && e.shiftKey) || (modifier && e.key === "y")) {
        e.preventDefault();
        useEditorStore.temporal.getState().redo();
      } else if (e.key === "Escape") {
        e.preventDefault();
        useEditorStore.getState().selectNode(null);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        const selectedId = useEditorStore.getState().selectedId;
        if (selectedId) {
          e.preventDefault();
          useEditorStore.getState().deleteNode(selectedId);
        }
      } else if (e.key === "d" && !modifier) {
        const selectedId = useEditorStore.getState().selectedId;
        if (selectedId) {
          e.preventDefault();
          useEditorStore.getState().duplicateNode(selectedId);
        }
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}
