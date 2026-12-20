import { useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import "./App.css";
import TopBar from "./components/TopBar";
import ElementsPanel from "./components/ElementsPanel";
import DetailsPanel from "./components/DetailsPanel";

export default function App() {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  return (
    <div className="app">
      <TopBar
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
      />
      <div className="workspace">
        {leftOpen && <ElementsPanel />}
        <main className="canvas">
          <Excalidraw />
        </main>
        {rightOpen && <DetailsPanel />}
      </div>
    </div>
  );
}
