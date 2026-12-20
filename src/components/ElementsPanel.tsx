import { CONNECTION_KINDS, ELEMENT_GROUPS } from "../model/catalog";

// Palette only for now; drag-to-canvas comes in the next V1 step.
export default function ElementsPanel() {
  return (
    <aside className="side-panel left">
      <h2 className="panel-title">Elements</h2>

      {ELEMENT_GROUPS.map((group) => (
        <section key={group.name} className="palette-group">
          <h3>{group.name}</h3>
          {group.items.map((item) => (
            <div key={item.id} className="palette-item" title={item.id}>
              <span className="swatch" style={{ background: item.color }} />
              {item.label}
            </div>
          ))}
        </section>
      ))}

      <section className="palette-group">
        <h3>Arrows</h3>
        {CONNECTION_KINDS.map((kind) => (
          <div key={kind.id} className="palette-item" title={kind.id}>
            <span className="arrow-swatch" style={{ color: kind.color }}>→</span>
            {kind.label}
          </div>
        ))}
      </section>
    </aside>
  );
}
