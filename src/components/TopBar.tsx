import type { SaveState } from "../storage/useBoardStorage";

interface TopBarProps {
  leftOpen: boolean;
  rightOpen: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  projectName: string;
  saveState: SaveState;
  onSave: () => void;
}

const SAVE_LABEL: Record<SaveState, string> = {
  saved: "✓ Saved",
  saving: "Saving…",
  unsaved: "Unsaved changes",
  error: "⚠ Save failed",
};

// Project/board switching and export get wired up in later V1 steps.
export default function TopBar(props: TopBarProps) {
  const { leftOpen, rightOpen, onToggleLeft, onToggleRight, projectName, saveState, onSave } = props;
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleLeft} title="Toggle elements panel">
        {leftOpen ? "◧" : "☰"}
      </button>
      <span className="brand">🧭 Compass</span>

      <select className="tb-select" disabled title="Projects (coming soon)">
        <option>{projectName}</option>
      </select>
      <select className="tb-select" disabled title="Boards (coming soon)">
        <option>Main board</option>
      </select>
      <button className="tb-btn" disabled title="Add board (coming soon)">+ Board</button>

      <div className="spacer" />

      <span className={`save-state ${saveState}`} title="Your work saves automatically in this browser">
        {SAVE_LABEL[saveState]}
      </span>
      <button className="tb-btn" onClick={onSave} title="Save now (Compass also saves automatically)">
        Save
      </button>
      <button className="tb-btn primary" disabled title="Export (coming soon)">Export</button>
      <button className="icon-btn" onClick={onToggleRight} title="Toggle details panel">
        {rightOpen ? "◨" : "☰"}
      </button>
    </header>
  );
}
