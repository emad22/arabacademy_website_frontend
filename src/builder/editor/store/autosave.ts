"use client";

import { useEffect, useRef, useCallback } from "react";
import { useEditorStore } from "./editorStore";
import type { PageDocument } from "../../core/types";

const AUTOSAVE_DEBOUNCE_MS = 1500;

interface AutosaveOptions {
  onSave: (doc: PageDocument, version: number, saveType?: "autosave" | "manual") => Promise<{ version: number } | { conflict: true; serverVersion: number; serverDoc?: PageDocument }>;
  onConflict?: (serverVersion: number) => void;
}

/**
 * useAutosave — debounced autosave hook.
 * Watches the dirty flag and fires the save callback after 1500ms of inactivity.
 * Handles optimistic version conflicts (409).
 * Exposes triggerManualSave for explicit saves (Save button / Ctrl+S).
 */
export function useAutosave({ onSave, onConflict }: AutosaveOptions) {
  const store               = useEditorStore;
  const timerRef            = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef         = useRef(false);
  const pendingAfterSaveRef = useRef(false);

  const triggerSave = useCallback(async (saveType: "autosave" | "manual" = "autosave") => {
    if (inFlightRef.current) {
      pendingAfterSaveRef.current = true;
      return;
    }

    const state = store.getState();
    if (!state.dirty || state.saving) return;

    inFlightRef.current = true;
    store.getState().markSaving();

    const snapshot = store.getState().getDocumentSnapshot();
    const version  = store.getState().version;

    try {
      const result = await onSave(snapshot, version, saveType);

      if ("conflict" in result) {
        store.getState().markConflict();
        onConflict?.(result.serverVersion);
      } else {
        store.getState().markSaved(result.version);
      }
    } catch {
      store.getState().markError();
    } finally {
      inFlightRef.current = false;
      if (pendingAfterSaveRef.current) {
        pendingAfterSaveRef.current = false;
        scheduleAutosave();
      }
    }
  }, [onSave, onConflict]); // eslint-disable-line react-hooks/exhaustive-deps

  const scheduleAutosave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => triggerSave("autosave"), AUTOSAVE_DEBOUNCE_MS);
  }, [triggerSave]);

  useEffect(() => {
    const unsubscribe = useEditorStore.subscribe((state, prev) => {
      if (state.dirty && state.dirty !== prev.dirty) {
        scheduleAutosave();
      } else if (state.dirty && state.root !== prev.root) {
        scheduleAutosave();
      }
    });

    return () => {
      unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [scheduleAutosave]);

  // Warn before unload when dirty
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (useEditorStore.getState().dirty) {
        e.preventDefault();
        e.returnValue = "You have unsaved changes. Leave anyway?";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // Ctrl/Cmd+S → manual save (creates a revision)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (timerRef.current) clearTimeout(timerRef.current);
        triggerSave("manual");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [triggerSave]);

  return { triggerManualSave: () => triggerSave("manual") };
}
