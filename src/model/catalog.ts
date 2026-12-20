// The element types and arrow kinds agreed in planning (steps 2-4).

export type ElementType =
  | "screen" | "panel" | "group"
  | "button" | "input" | "text" | "list" | "image"
  | "component" | "data" | "event"
  | "note";

export type ConnectionKind =
  | "contains" | "navigates" | "triggers" | "sends"
  | "reads" | "writes" | "depends" | "relates" | "focus";

export interface CatalogItem<T extends string> {
  id: T;
  label: string;
  color: string;
}

export interface CatalogGroup<T extends string> {
  name: string;
  items: CatalogItem<T>[];
}

export const ELEMENT_GROUPS: CatalogGroup<ElementType>[] = [
  {
    name: "Structure",
    items: [
      { id: "screen", label: "Screen", color: "#868e96" },
      { id: "panel", label: "Panel", color: "#adb5bd" },
      { id: "group", label: "Group", color: "#868e96" },
    ],
  },
  {
    name: "UI",
    items: [
      { id: "button", label: "Button", color: "#1971c2" },
      { id: "input", label: "Input", color: "#1971c2" },
      { id: "text", label: "Text", color: "#212529" },
      { id: "list", label: "List", color: "#1971c2" },
      { id: "image", label: "Image", color: "#0c8599" },
    ],
  },
  {
    name: "Logic",
    items: [
      { id: "component", label: "Component", color: "#7048e8" },
      { id: "data", label: "Data", color: "#2f9e44" },
      { id: "event", label: "Event", color: "#f08c00" },
    ],
  },
  {
    name: "Thinking",
    items: [{ id: "note", label: "Note", color: "#fab005" }],
  },
];

export const CONNECTION_KINDS: CatalogItem<ConnectionKind>[] = [
  { id: "navigates", label: "Navigates", color: "#495057" },
  { id: "triggers", label: "Triggers", color: "#495057" },
  { id: "sends", label: "Sends", color: "#495057" },
  { id: "reads", label: "Reads", color: "#2f9e44" },
  { id: "writes", label: "Writes", color: "#2f9e44" },
  { id: "depends", label: "Depends", color: "#495057" },
  { id: "contains", label: "Contains", color: "#868e96" },
  { id: "relates", label: "Relates", color: "#868e96" },
  { id: "focus", label: "Focus", color: "#e8590c" },
];
