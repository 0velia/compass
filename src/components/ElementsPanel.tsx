import { CONNECTION_KINDS, ELEMENT_GROUPS } from "../model/catalog";
import type { ConnectionKind, ElementType } from "../model/catalog";

export const DRAG_MIME = "application/x-compass-element";

interface ElementsPanelProps {
  armedKind: ConnectionKind | null;
  onPlace: (type: ElementType) => void;
  onArmArrow: (kind: ConnectionKind) => void;
}

export default function ElementsPanel({ armedKind, onPlace, onArmArrow }: ElementsPanelProps) {
  return (
    <aside className="side-panel left">
      <h2 className="panel-title">Elements</h2>
      <p className="palette-hint">Click to add, or drag onto the canvas.</p>

      {ELEMENT_GROUPS.map((group) => (
        <section key={group.name} className="palette-group">
          <h3>{group.name}</h3>
          {group.items.map((item) => (
            <div
              key={item.id}
              className="palette-item"
              title={`Add ${item.label}`}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(DRAG_MIME, item.id);
                e.dataTransfer.effectAllowed = "copy";
              }}
              onClick={() => onPlace(item.id)}
            >
              <span className="swatch" style={{ background: item.color }} />
              {item.label}
            </div>
          ))}
        </section>
      ))}

      <section className="palette-group">
        <h3>Arrows</h3>
        <p className="palette-hint">Pick a kind, then draw the arrow between two shapes.</p>
        {CONNECTION_KINDS.map((kind) => (
          <div
            key={kind.id}
            className={`palette-item${armedKind === kind.id ? " armed" : ""}`}
            title={`Draw a ${kind.label} arrow`}
            onClick={() => onArmArrow(kind.id)}
          >
            <span className="arrow-swatch" style={{ color: kind.color }}>→</span>
            {kind.label}
          </div>
        ))}
      </section>
    </aside>
  );
}
