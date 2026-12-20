import type { ConnectionKind } from "../model/catalog";

type Arrowhead = "arrow" | "bar" | "circle" | "triangle" | null;

export interface ArrowStyle {
  strokeColor: string;
  strokeStyle: "solid" | "dashed" | "dotted";
  strokeWidth: number;
  startArrowhead: Arrowhead;
  endArrowhead: Arrowhead;
}

// Arrow styles agreed in planning step 4.
export const ARROW_STYLE: Record<ConnectionKind, ArrowStyle> = {
  navigates: { strokeColor: "#495057", strokeStyle: "solid", strokeWidth: 2, startArrowhead: null, endArrowhead: "arrow" },
  triggers:  { strokeColor: "#495057", strokeStyle: "solid", strokeWidth: 4, startArrowhead: null, endArrowhead: "triangle" },
  sends:     { strokeColor: "#495057", strokeStyle: "dashed", strokeWidth: 2, startArrowhead: null, endArrowhead: "arrow" },
  reads:     { strokeColor: "#2f9e44", strokeStyle: "dotted", strokeWidth: 2, startArrowhead: null, endArrowhead: "arrow" },
  writes:    { strokeColor: "#2f9e44", strokeStyle: "dotted", strokeWidth: 2, startArrowhead: null, endArrowhead: "arrow" },
  depends:   { strokeColor: "#495057", strokeStyle: "solid", strokeWidth: 2, startArrowhead: null, endArrowhead: "bar" },
  contains:  { strokeColor: "#868e96", strokeStyle: "solid", strokeWidth: 1, startArrowhead: null, endArrowhead: "circle" },
  relates:   { strokeColor: "#868e96", strokeStyle: "dashed", strokeWidth: 1, startArrowhead: null, endArrowhead: null },
  focus:     { strokeColor: "#e8590c", strokeStyle: "solid", strokeWidth: 4, startArrowhead: null, endArrowhead: "triangle" },
};

// Excalidraw's own defaults, restored after an arrow kind has been drawn.
export const DEFAULT_ARROW_STYLE: ArrowStyle = {
  strokeColor: "#1e1e1e", strokeStyle: "solid", strokeWidth: 2, startArrowhead: null, endArrowhead: "arrow",
};

/** Turns an ArrowStyle into the appState keys Excalidraw uses for new items. */
export function toCurrentItemState(s: ArrowStyle) {
  return {
    currentItemStrokeColor: s.strokeColor,
    currentItemStrokeStyle: s.strokeStyle,
    currentItemStrokeWidth: s.strokeWidth,
    currentItemStartArrowhead: s.startArrowhead,
    currentItemEndArrowhead: s.endArrowhead,
  };
}
