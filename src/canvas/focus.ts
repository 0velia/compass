import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { ARROW_STYLE } from "./arrows";
import { compassOf, readLabel } from "./edit";
import type { SceneElement } from "./edit";

// A focus marker is a Focus-kind arrow. Its message and priority live in
// customData; its target is whatever the arrow's head is attached to.

export type FocusPriority = "high" | "normal";

export interface FocusMarker {
  id: string;
  targetId: string | null;
  targetName: string;
  message: string;
  priority: FocusPriority;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEl = SceneElement & Record<string, any>;
type SceneElements = ReturnType<ExcalidrawImperativeAPI["getSceneElementsIncludingDeleted"]>;
type Skeleton = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

export const isFocusArrow = (el: SceneElement) =>
  el.type === "arrow" && !el.isDeleted && compassOf(el).compassKind === "focus";

/** The element a focus arrow points at, if any. */
export function focusTargetId(el: SceneElement): string | null {
  const e = el as AnyEl;
  return e.endBinding?.elementId ?? e.customData?.focusTarget ?? null;
}

/** Describes an element for the list, e.g. `Button "Open AVpos"`. */
function describe(api: ExcalidrawImperativeAPI, el: SceneElement | undefined): string {
  if (!el || el.isDeleted) return "Not attached";
  const type = compassOf(el).compassType ?? el.type;
  const label = readLabel(api, el);
  const pretty = type.charAt(0).toUpperCase() + type.slice(1);
  return label ? `${pretty} "${label}"` : pretty;
}

/** All focus markers in the scene, high priority first. */
export function collectFocus(api: ExcalidrawImperativeAPI, elements: readonly SceneElement[]): FocusMarker[] {
  const byId = new Map(elements.map((e) => [e.id, e]));
  const markers = elements.filter(isFocusArrow).map((el) => {
    const data = el.customData ?? {};
    const targetId = focusTargetId(el);
    return {
      id: el.id,
      targetId,
      targetName: describe(api, targetId ? byId.get(targetId) : undefined),
      message: (data.focusMessage as string) ?? "",
      priority: ((data.focusPriority as FocusPriority) ?? "normal"),
    };
  });
  return markers.sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "high" ? -1 : 1));
}

/** A short string that changes whenever the focus list would look different. */
export function focusSignature(elements: readonly SceneElement[]): string {
  const byId = new Map(elements.map((e) => [e.id, e]));
  return elements
    .filter(isFocusArrow)
    .map((el) => {
      const t = focusTargetId(el);
      return `${el.id}:${el.version}:${t ? byId.get(t)?.version ?? "x" : "-"}`;
    })
    .join("|");
}

/**
 * Adds a focus arrow pointing at the top-left of the target, attached to it
 * so it follows when the target moves. Returns the new marker's id.
 */
export function addFocusMarker(api: ExcalidrawImperativeAPI, targetId: string): string | null {
  const all = api.getSceneElementsIncludingDeleted() as AnyEl[];
  const target = all.find((e) => e.id === targetId);
  if (!target) return null;

  const endX = target.x - 4;
  const endY = target.y - 4;
  const startX = endX - 110;
  const startY = endY - 90;
  const dx = endX - startX;
  const dy = endY - startY;

  const [arrow] = convertToExcalidrawElements([
    {
      type: "arrow", x: startX, y: startY, width: dx, height: dy,
      points: [[0, 0], [dx, dy]],
      ...ARROW_STYLE.focus,
    } as Skeleton,
  ]) as AnyEl[];

  const marker = {
    ...arrow,
    endBinding: { elementId: targetId, focus: 0, gap: 6 },
    customData: { compassKind: "focus", focusTarget: targetId, focusMessage: "", focusPriority: "normal" },
    frameId: target.frameId ?? null,
  };

  const next = all.map((e) =>
    e.id === targetId
      ? { ...e, boundElements: [...(e.boundElements ?? []), { id: marker.id, type: "arrow" }], version: e.version + 1 }
      : e,
  );
  next.push(marker);

  api.updateScene({
    elements: next as unknown as SceneElements,
    appState: { selectedElementIds: { [marker.id]: true } },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return marker.id;
}

/** Removes a marker (the arrow only; its target stays). */
export function removeFocusMarker(api: ExcalidrawImperativeAPI, markerId: string) {
  const next = (api.getSceneElementsIncludingDeleted() as AnyEl[]).map((e) => {
    if (e.id === markerId) return { ...e, isDeleted: true, version: e.version + 1 };
    if (e.boundElements?.some((b: { id: string }) => b.id === markerId)) {
      return {
        ...e,
        boundElements: e.boundElements.filter((b: { id: string }) => b.id !== markerId),
        version: e.version + 1,
      };
    }
    return e;
  });
  api.updateScene({ elements: next as unknown as SceneElements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
}

/** Zooms to the marker and its target, and selects the marker. */
export function jumpToFocus(api: ExcalidrawImperativeAPI, marker: FocusMarker) {
  const scene = api.getSceneElements();
  const items = scene.filter((e) => e.id === marker.id || e.id === marker.targetId);
  if (!items.length) return;
  api.updateScene({ appState: { selectedElementIds: { [marker.id]: true } } });
  api.scrollToContent(items, { fitToViewport: true, viewportZoomFactor: 0.6, animate: true });
}
