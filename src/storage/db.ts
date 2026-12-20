import { openDB } from "idb";
import type { DBSchema, IDBPDatabase } from "idb";
import type { BinaryFileData } from "@excalidraw/excalidraw/types";

// Everything Compass keeps lives in the browser's IndexedDB, in three stores.
// Projects and boards are separate from the start so multiple boards (next
// V1 step) and the .zip export can build on this without a rewrite.

export type BoardKind = "design" | "moodboard";

export interface ProjectRecord {
  id: string;
  name: string;
  boardIds: string[];      // in display order
  currentBoardId: string;
  updatedAt: number;
}

export interface BoardRecord {
  id: string;
  projectId: string;
  name: string;
  kind: BoardKind;
  elements: unknown[];     // Excalidraw elements, Compass data in customData
  view: BoardView;
  updatedAt: number;
}

/** The bits of the canvas view worth restoring. */
export interface BoardView {
  scrollX: number;
  scrollY: number;
  zoom: number;
  viewBackgroundColor: string;
}

interface CompassDB extends DBSchema {
  projects: { key: string; value: ProjectRecord };
  boards: { key: string; value: BoardRecord; indexes: { byProject: string } };
  files: { key: string; value: BinaryFileData };
}

let dbPromise: Promise<IDBPDatabase<CompassDB>> | null = null;

function db() {
  dbPromise ??= openDB<CompassDB>("compass", 1, {
    upgrade(d) {
      d.createObjectStore("projects", { keyPath: "id" });
      const boards = d.createObjectStore("boards", { keyPath: "id" });
      boards.createIndex("byProject", "projectId");
      d.createObjectStore("files", { keyPath: "id" });
    },
  });
  return dbPromise;
}

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

export const DEFAULT_VIEW: BoardView = { scrollX: 0, scrollY: 0, zoom: 1, viewBackgroundColor: "#ffffff" };

/** The project to open: the most recently updated one, or a fresh one. */
export async function loadOrCreateProject(): Promise<ProjectRecord> {
  const d = await db();
  const all = await d.getAll("projects");
  if (all.length) return all.sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const projectId = newId("prj");
  const board: BoardRecord = {
    id: newId("brd"), projectId, name: "Main board", kind: "design",
    elements: [], view: DEFAULT_VIEW, updatedAt: Date.now(),
  };
  const project: ProjectRecord = {
    id: projectId, name: "Untitled project", boardIds: [board.id],
    currentBoardId: board.id, updatedAt: Date.now(),
  };
  const tx = d.transaction(["projects", "boards"], "readwrite");
  await Promise.all([tx.objectStore("projects").put(project), tx.objectStore("boards").put(board), tx.done]);
  return project;
}

export async function getBoard(id: string) {
  return (await db()).get("boards", id);
}

export async function saveBoard(board: BoardRecord) {
  const d = await db();
  const tx = d.transaction(["boards", "projects"], "readwrite");
  await tx.objectStore("boards").put(board);
  const project = await tx.objectStore("projects").get(board.projectId);
  if (project) await tx.objectStore("projects").put({ ...project, updatedAt: board.updatedAt });
  await tx.done;
}

/** Loads the images a board's elements refer to. */
export async function getFiles(ids: string[]): Promise<BinaryFileData[]> {
  const d = await db();
  const found = await Promise.all(ids.map((id) => d.get("files", id)));
  return found.filter((f): f is BinaryFileData => !!f);
}

/** Stores images; existing ones are left alone (image data never changes). */
export async function saveFiles(files: BinaryFileData[]) {
  if (!files.length) return;
  const d = await db();
  const tx = d.transaction("files", "readwrite");
  for (const f of files) {
    if (!(await tx.store.getKey(f.id))) await tx.store.put(f);
  }
  await tx.done;
}

/** Asks the browser not to clear Compass's storage when disk space runs low. */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* not supported: storage still works, just not guaranteed */
  }
}
