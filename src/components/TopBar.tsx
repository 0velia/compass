interface TopBarProps {
  leftOpen: boolean;
  rightOpen: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

// Project/board switching, save and export get wired up in later V1 steps.
export default function TopBar({ leftOpen, rightOpen, onToggleLeft, onToggleRight }: TopBarProps) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleLeft} title="Toggle elements panel">
        {leftOpen ? "◧" : "☰"}
      </button>
      <span className="brand">🧭 Compass</span>

      <select className="tb-select" disabled title="Projects (coming soon)">
        <option>Untitled project</option>
      </select>
      <select className="tb-select" disabled title="Boards (coming soon)">
        <option>Main board</option>
      </select>
      <button className="tb-btn" disabled title="Add board (coming soon)">+ Board</button>

      <div className="spacer" />

      <button className="tb-btn" disabled title="Save (coming soon)">Save</button>
      <button className="tb-btn primary" disabled title="Export (coming soon)">Export</button>
      <button className="icon-btn" onClick={onToggleRight} title="Toggle details panel">
        {rightOpen ? "◨" : "☰"}
      </button>
    </header>
  );
}
