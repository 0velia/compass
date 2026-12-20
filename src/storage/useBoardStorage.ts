import { useCallback, useEffect, useRef, useState } from "react";
import type { BinaryFileData, ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import {
  getBoard, getFiles, loadOrCreateProject, requestPersistentStorage, saveBoard, saveFiles,
} from "./db";
import type { BoardRecord, ProjectRecord } from "./db";

export type SaveState = "saved" | "saving" | "unsaved" | "error";

const SAVE_DELAY_MS = 600;

/** A cheap fingerprint of the board, so scrolling or selecting doesn't count as an edit. */
function fingerprint(api: ExcalidrawImperativeAPI) {
  const els = api.getSceneElementsIncludingDeleted();
  let versions = 0;
  for (const e of els) versions += e.version;
  const s = api.getAppState();
  return `${els.length}:${versions}:${Math.round(s.scrollX)}:${Math.round(s.scrollY)}:${s.zoom.value}:${s.viewBackgroundColor}`;
}

/**
 * Loads the current board from IndexedDB, then saves it shortly after every
 * change, and right away when the tab is hidden or closed.
 */
export function useBoardStorage() {
  const [loadError, setLoadError] = useState<string | null>(null);
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [initialData, setInitialData] = useState<ExcalidrawInitialDataState | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");

  const board = useRef<BoardRecord | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const lastSaved = useRef<string>("");

  // ---- load once ----
  // (The guard matters in development, where React runs effects twice; without
  // it a first visit could create two projects.)
  const loadStarted = useRef(false);
  useEffect(() => {
    if (loadStarted.current) return;
    loadStarted.current = true;
    (async () => {
      try {
        void requestPersistentStorage();
        const p = await loadOrCreateProject();
        const b = await getBoard(p.currentBoardId);
        if (!b) throw new Error("The saved board could not be found.");
        const fileIds = (b.elements as { type?: string; fileId?: string | null }[])
          .filter((e) => e.type === "image" && e.fileId)
          .map((e) => e.fileId as string);
        const files = await getFiles(fileIds);
        board.current = b;
        setProject(p);
        setInitialData({
          elements: b.elements as ExcalidrawInitialDataState["elements"],
          appState: {
            scrollX: b.view.scrollX,
            scrollY: b.view.scrollY,
            zoom: { value: b.view.zoom as never },
            viewBackgroundColor: b.view.viewBackgroundColor,
          },
          files: Object.fromEntries(files.map((f) => [f.id, f])) as ExcalidrawInitialDataState["files"],
        });
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, []);

  // ---- save ----
  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const api = apiRef.current;
    const b = board.current;
    if (!api || !b) return;
    const fp = fingerprint(api);
    if (fp === lastSaved.current) {
      setSaveState("saved");
      return;
    }
    setSaveState("saving");
    try {
      const s = api.getAppState();
      const next: BoardRecord = {
        ...b,
        elements: [...api.getSceneElements()],
        view: { scrollX: s.scrollX, scrollY: s.scrollY, zoom: s.zoom.value, viewBackgroundColor: s.viewBackgroundColor },
        updatedAt: Date.now(),
      };
      await saveFiles(Object.values(api.getFiles()) as BinaryFileData[]);
      await saveBoard(next);
      board.current = next;
      lastSaved.current = fp;
      // Something may have changed while we were writing.
      setSaveState(fingerprint(api) === fp ? "saved" : "unsaved");
    } catch (err) {
      console.error("Compass: save failed", err);
      setSaveState("error");
    }
  }, []);

  /** Call on every canvas change; saves once things settle. */
  const scheduleSave = useCallback(() => {
    const api = apiRef.current;
    if (!api || !board.current) return;
    if (fingerprint(api) === lastSaved.current) return;
    setSaveState("unsaved");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [flush]);

  // Save immediately when the tab is hidden or closed.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onUnload = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onUnload);
    };
  }, [flush]);

  const attachApi = useCallback((api: ExcalidrawImperativeAPI) => { apiRef.current = api; }, []);

  return { loadError, project, initialData, saveState, attachApi, scheduleSave, saveNow: flush };
}
