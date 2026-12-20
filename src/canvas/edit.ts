import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ConnectionKind, ElementType } from "../model/catalog";
import { ARROW_STYLE } from "./arrows";

export type SceneElement = ReturnType<ExcalidrawImperativeAPI["getSceneElementsIncludingDeleted"]>[number];
type SceneElements = ReturnType<ExcalidrawImperativeAPI["getSceneElementsIncludingDeleted"]>;
type Skeleton = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

// Loose view of an element, so we can read type-specific fields without casts everywhere.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEl = SceneElement & Record<string, any>;

export interface CompassFields {
  compassType?: ElementType;
  compassKind?: ConnectionKind;
  compassNotes?: string;
  // Focus markers only
  focusTarget?: string;
  focusMessage?: string;
  focusPriority?: "high" | "normal";
}

export const compassOf = (el: SceneElement): CompassFields => (el.customData ?? {}) as CompassFields;

const LABEL_CONTAINERS = new Set(["rectangle", "ellipse", "diamond"]);

/** Can the Details panel edit this element's label? */
export function labelSupport(el: SceneElement): "edit" | "canvas-only" | "none" {
  if (LABEL_CONTAINERS.has(el.type) || el.type === "frame" || el.type === "text") return "edit";
  if (el.type === "arrow") return "canvas-only";
  return "none";
}

/** Reads the visible label of an element. */
export function readLabel(api: ExcalidrawImperativeAPI, el: SceneElement): string {
  const e = el as AnyEl;
  if (e.type === "frame") return e.name ?? "";
  if (e.type === "text") return e.originalText ?? e.text ?? "";
  const textId = e.boundElements?.find((b: { type: string }) => b.type === "text")?.id;
  if (!textId) return "";
  const t = api.getSceneElements().find((x) => x.id === textId) as AnyEl | undefined;
  return t?.originalText ?? t?.text ?? "";
}

function commit(api: ExcalidrawImperativeAPI, elements: SceneElement[]) {
  api.updateScene({ elements: elements as SceneElements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
}

const bump = <T extends SceneElement>(el: T): T => ({ ...el, version: el.version + 1 });

/** Merges Compass fields into an element's customData. */
export function updateCompass(api: ExcalidrawImperativeAPI, id: string, patch: Partial<CompassFields>) {
  commit(
    api,
    api.getSceneElementsIncludingDeleted().map((el) =>
      el.id === id ? bump({ ...el, customData: { ...el.customData, ...patch } }) : el,
    ),
  );
}

/** Sets an arrow's kind and restyles it to match. */
export function setArrowKind(api: ExcalidrawImperativeAPI, id: string, kind: ConnectionKind | undefined) {
  commit(
    api,
    api.getSceneElementsIncludingDeleted().map((el) => {
      if (el.id !== id) return el;
      const customData = { ...el.customData, compassKind: kind };
      return kind ? bump({ ...el, ...ARROW_STYLE[kind], customData }) : bump({ ...el, customData });
    }),
  );
}

/**
 * Changes the visible label. Shapes get their bound text rebuilt through
 * Excalidraw's own converter, so the text is measured and centred properly,
 * while the shape keeps its id, style, Compass data and attached arrows.
 */
export function setLabel(api: ExcalidrawImperativeAPI, id: string, text: string) {
  const all = api.getSceneElementsIncludingDeleted() as AnyEl[];
  const el = all.find((e) => e.id === id);
  if (!el) return;

  if (el.type === "frame") {
    commit(api, all.map((e) => (e.id === id ? bump({ ...e, name: text || null }) : e)));
    return;
  }

  if (el.type === "text") {
    if (!text.trim()) return; // a text element can't be empty
    const [fresh] = convertToExcalidrawElements([
      { type: "text", id, x: el.x, y: el.y, text, fontSize: el.fontSize, fontFamily: el.fontFamily,
        strokeColor: el.strokeColor, textAlign: el.textAlign, opacity: el.opacity } as Skeleton,
    ]) as AnyEl[];
    const updated = { ...fresh, customData: el.customData, groupIds: el.groupIds, frameId: el.frameId,
      angle: el.angle, index: el.index, version: el.version + 1 };
    commit(api, all.map((e) => (e.id === id ? updated : e)));
    return;
  }

  if (!LABEL_CONTAINERS.has(el.type)) return;

  const oldTextId: string | undefined = el.boundElements?.find((b: { type: string }) => b.type === "text")?.id;
  const oldText = all.find((e) => e.id === oldTextId);

  const [container, newText] = convertToExcalidrawElements([
    {
      type: el.type, id, x: el.x, y: el.y, width: el.width, height: el.height,
      strokeColor: el.strokeColor, backgroundColor: el.backgroundColor, fillStyle: el.fillStyle,
      strokeStyle: el.strokeStyle, strokeWidth: el.strokeWidth, roughness: el.roughness,
      roundness: el.roundness, opacity: el.opacity,
      label: text.trim()
        ? { text, fontSize: oldText?.fontSize ?? 16, textAlign: oldText?.textAlign ?? "center",
            verticalAlign: oldText?.verticalAlign ?? "middle" }
        : undefined,
    } as Skeleton,
  ]) as AnyEl[];

  const keptBindings = (el.boundElements ?? []).filter((b: { type: string }) => b.type !== "text");
  const updatedContainer = {
    ...container,
    customData: el.customData, groupIds: el.groupIds, frameId: el.frameId, angle: el.angle,
    locked: el.locked, link: el.link, index: el.index, version: el.version + 1,
    boundElements: [...keptBindings, ...(container.boundElements ?? [])],
  };

  const result: AnyEl[] = [];
  for (const e of all) {
    if (e.id === id) {
      result.push(updatedContainer);
      // index: null lets Excalidraw give the new text a valid position right after its shape.
      if (newText) {
        result.push({ ...newText, groupIds: el.groupIds, frameId: el.frameId, index: null } as unknown as AnyEl);
      }
    } else if (e.id === oldTextId) {
      result.push({ ...e, isDeleted: true, version: e.version + 1 });
    } else {
      result.push(e);
    }
  }
  commit(api, result);
}
