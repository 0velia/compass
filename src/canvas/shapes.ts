import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ConnectionKind, ElementType } from "../model/catalog";

// Every Compass element keeps its real type in customData, so the export
// never has to guess from shape or colour (agreed in planning step 4).
export interface CompassData {
  compassType?: ElementType;
  compassKind?: ConnectionKind;
}

type Skeleton = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

const DEFAULT_LABEL: Record<ElementType, string> = {
  screen: "Screen", panel: "Panel", group: "Group",
  button: "Button", input: "Input", text: "Text", list: "List", image: "Image",
  component: "Component", data: "Data", event: "Event", note: "Note",
};

const newId = () => `cmp-${crypto.randomUUID()}`;

/** Builds the skeleton for one element type, centred on (cx, cy). */
function skeletonFor(type: ElementType, cx: number, cy: number, id: string): Skeleton {
  const label = DEFAULT_LABEL[type];
  const box = (w: number, h: number) => ({ id, x: cx - w / 2, y: cy - h / 2, width: w, height: h });
  const text = (size = 16) => ({ text: label, fontSize: size });

  switch (type) {
    case "screen":
      return { type: "frame", children: [], name: label, ...box(480, 320) } as Skeleton;
    case "panel":
      return { type: "rectangle", ...box(220, 140), strokeColor: "#868e96", backgroundColor: "#f1f3f5",
        fillStyle: "solid", label: text() } as Skeleton;
    case "group":
      return { type: "rectangle", ...box(260, 180), strokeColor: "#868e96", backgroundColor: "transparent",
        strokeStyle: "dashed", label: { ...text(14), verticalAlign: "top" } } as Skeleton;
    case "button":
      return { type: "rectangle", ...box(140, 44), strokeColor: "#1971c2", backgroundColor: "#a5d8ff",
        fillStyle: "solid", roundness: { type: 3 }, label: text() } as Skeleton;
    case "input":
      return { type: "rectangle", ...box(200, 40), strokeColor: "#1971c2", backgroundColor: "transparent",
        strokeWidth: 1, label: { ...text(14), textAlign: "left" } } as Skeleton;
    case "text":
      return { type: "text", id, x: cx - 30, y: cy - 12, text: label, fontSize: 20, strokeColor: "#212529" } as Skeleton;
    case "list":
      return { type: "rectangle", ...box(200, 160), strokeColor: "#1971c2", backgroundColor: "#d0ebff",
        fillStyle: "hachure", label: text() } as Skeleton;
    case "image":
      return { type: "rectangle", ...box(180, 130), strokeColor: "#0c8599", backgroundColor: "#99e9f2",
        fillStyle: "cross-hatch", label: text() } as Skeleton;
    case "component":
      return { type: "diamond", ...box(180, 120), strokeColor: "#7048e8", backgroundColor: "#d0bfff",
        fillStyle: "solid", label: text() } as Skeleton;
    case "data":
      return { type: "ellipse", ...box(160, 90), strokeColor: "#2f9e44", backgroundColor: "#b2f2bb",
        fillStyle: "solid", label: text() } as Skeleton;
    case "event":
      return { type: "diamond", ...box(110, 80), strokeColor: "#f08c00", backgroundColor: "#ffec99",
        fillStyle: "solid", label: text(14) } as Skeleton;
    case "note":
      return { type: "rectangle", ...box(170, 170), strokeColor: "#f08c00", backgroundColor: "#ffec99",
        fillStyle: "solid", label: { ...text(), verticalAlign: "top", textAlign: "left" } } as Skeleton;
  }
}

/** Creates ready-to-add Excalidraw elements for a Compass element type. */
export function createElementOfType(type: ElementType, cx: number, cy: number) {
  const id = newId();
  const elements = convertToExcalidrawElements([skeletonFor(type, cx, cy, id)]);
  // Tag the main shape (not its bound label text) with the Compass type.
  return elements.map((el) =>
    el.id === id ? { ...el, customData: { ...el.customData, compassType: type } } : el,
  );
}
