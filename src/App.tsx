import { useCallback, useRef, useState } from "react";
import type React from "react";
import { CaptureUpdateAction, Excalidraw, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import "@excalidraw/excalidraw/index.css";
import "./App.css";
import TopBar from "./components/TopBar";
import ElementsPanel, { DRAG_MIME } from "./components/ElementsPanel";
import DetailsPanel from "./components/DetailsPanel";
import type { ConnectionKind, ElementType } from "./model/catalog";
import { createElementOfType } from "./canvas/shapes";
import { ARROW_STYLE, DEFAULT_ARROW_STYLE, toCurrentItemState } from "./canvas/arrows";

type SceneElements = ReturnType<ExcalidrawImperativeAPI["getSceneElementsIncludingDeleted"]>;
type ChangeAppState = Parameters<NonNullable<React.ComponentProps<typeof Excalidraw>["onChange"]>>[1];

export default function App() {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);

  // Arrow kind waiting to be drawn, plus the arrows that existed before arming.
  const [armedKind, setArmedKind] = useState<ConnectionKind | null>(null);
  const armedRef = useRef<{ kind: ConnectionKind; existing: Set<string> } | null>(null);
  const placeCount = useRef(0);

  /** Adds an element of the given type with its centre at scene point (x, y). */
  const addElement = useCallback(
    (type: ElementType, x: number, y: number) => {
      if (!api) return;
      const created = createElementOfType(type, x, y);
      api.updateScene({
        elements: [...api.getSceneElementsIncludingDeleted(), ...created] as SceneElements,
        appState: { selectedElementIds: { [created[0].id]: true } },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      api.setActiveTool({ type: "selection" });
    },
    [api],
  );

  /** Click in the palette: place in the middle of the visible canvas. */
  const placeAtCenter = useCallback(
    (type: ElementType) => {
      if (!api) return;
      const s = api.getAppState();
      const zoom = s.zoom.value;
      // Small offset each time so repeated clicks don't stack exactly.
      const nudge = (placeCount.current++ % 5) * 24;
      addElement(type, s.width / 2 / zoom - s.scrollX + nudge, s.height / 2 / zoom - s.scrollY + nudge);
    },
    [api, addElement],
  );

  /** Clicking an arrow kind arms it: the next arrow you draw gets that kind and style. */
  const armArrow = useCallback(
    (kind: ConnectionKind) => {
      if (!api) return;
      const existing = new Set(
        api.getSceneElements().filter((el) => el.type === "arrow").map((el) => el.id),
      );
      armedRef.current = { kind, existing };
      setArmedKind(kind);
      api.updateScene({ appState: toCurrentItemState(ARROW_STYLE[kind]) as never });
      api.setActiveTool({ type: "arrow" });
    },
    [api],
  );

  const disarm = useCallback(() => {
    armedRef.current = null;
    setArmedKind(null);
    api?.updateScene({ appState: toCurrentItemState(DEFAULT_ARROW_STYLE) as never });
  }, [api]);

  /** Watches for the armed arrow being finished, then tags it with its kind. */
  const handleChange = useCallback(
    (elements: readonly { id: string; type: string; isDeleted: boolean }[], appState: ChangeAppState) => {
      const armed = armedRef.current;
      if (!armed || !api) return;
      if (appState.newElement || appState.multiElement) return; // still drawing

      const drawn = elements.find((el) => el.type === "arrow" && !el.isDeleted && !armed.existing.has(el.id));
      if (drawn) {
        const kind = armed.kind;
        armedRef.current = null;
        api.updateScene({
          elements: api.getSceneElementsIncludingDeleted().map((el) =>
            el.id === drawn.id ? { ...el, customData: { ...el.customData, compassKind: kind } } : el,
          ) as SceneElements,
        });
        disarm();
      } else if (appState.activeTool.type !== "arrow") {
        disarm(); // switched tool without drawing
      }
    },
    [api, disarm],
  );

  // Drag from palette → drop on canvas. Capture phase so Excalidraw's own
  // file-drop handling never sees our palette drags.
  const onDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes(DRAG_MIME)) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    }
  };
  const onDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData(DRAG_MIME) as ElementType;
    if (!type || !api) return;
    e.preventDefault();
    e.stopPropagation();
    const { x, y } = viewportCoordsToSceneCoords({ clientX: e.clientX, clientY: e.clientY }, api.getAppState());
    addElement(type, x, y);
  };

  return (
    <div className="app">
      <TopBar
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
      />
      <div className="workspace">
        {leftOpen && (
          <ElementsPanel
            armedKind={armedKind}
            onPlace={placeAtCenter}
            onArmArrow={(k) => (armedKind === k ? disarm() : armArrow(k))}
          />
        )}
        <main className="canvas" onDragOverCapture={onDragOver} onDropCapture={onDrop}>
          <Excalidraw excalidrawAPI={setApi} onChange={handleChange} />
        </main>
        {rightOpen && <DetailsPanel />}
      </div>
    </div>
  );
}
