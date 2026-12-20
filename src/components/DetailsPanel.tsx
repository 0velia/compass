import { useEffect, useRef, useState } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { CONNECTION_KINDS, ELEMENT_GROUPS } from "../model/catalog";
import type { ConnectionKind, ElementType } from "../model/catalog";
import {
  compassOf, labelSupport, readLabel, setArrowKind, setLabel, updateCompass,
} from "../canvas/edit";
import type { SceneElement } from "../canvas/edit";

interface DetailsPanelProps {
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
}

export default function DetailsPanel({ api, selectedIds }: DetailsPanelProps) {
  const selected =
    api && selectedIds.length === 1
      ? api.getSceneElements().find((el) => el.id === selectedIds[0])
      : undefined;

  return (
    <aside className="side-panel right">
      <section className="details">
        <h2 className="panel-title">Details</h2>
        {!api || selectedIds.length === 0 ? (
          <p className="empty-hint">Select an element on the canvas to see and edit its type, label and notes.</p>
        ) : selectedIds.length > 1 ? (
          <p className="empty-hint">{selectedIds.length} elements selected. Select a single one to edit it.</p>
        ) : selected ? (
          // Remount when the element changes elsewhere (e.g. label edited on the canvas).
          <ElementEditor key={`${selected.id}:${selected.version}`} api={api} el={selected} />
        ) : null}
      </section>

      <section className="focus-list">
        <h2 className="panel-title">Focus <span className="count">0</span></h2>
        <p className="empty-hint">Focus markers you add will appear here. Click one to jump to it.</p>
      </section>
    </aside>
  );
}

function ElementEditor({ api, el }: { api: ExcalidrawImperativeAPI; el: SceneElement }) {
  const data = compassOf(el);
  const isArrow = el.type === "arrow";
  const support = labelSupport(el);
  const savedLabel = readLabel(api, el);
  const savedNotes = data.compassNotes ?? "";

  const [label, setLabelDraft] = useState(savedLabel);
  const [notes, setNotes] = useState(savedNotes);

  // Latest drafts and what was last saved, so we can also save when the editor
  // closes (e.g. you click straight onto another shape while typing).
  const draft = useRef({ label: savedLabel, notes: savedNotes });
  const saved = useRef({ label: savedLabel, notes: savedNotes });

  const commitLabel = () => {
    const v = draft.current.label;
    if (support === "edit" && v !== saved.current.label) {
      saved.current.label = v;
      setLabel(api, el.id, v);
    }
  };
  const commitNotes = () => {
    const v = draft.current.notes;
    if (v !== saved.current.notes) {
      saved.current.notes = v;
      updateCompass(api, el.id, { compassNotes: v });
    }
  };

  // Save anything unsaved when this editor goes away.
  useEffect(() => () => { commitNotes(); commitLabel(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="editor">
      {isArrow ? (
        <label className="field">
          <span>Kind</span>
          <select
            value={data.compassKind ?? ""}
            onChange={(e) => setArrowKind(api, el.id, (e.target.value || undefined) as ConnectionKind | undefined)}
          >
            <option value="">— No Compass kind —</option>
            {CONNECTION_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </label>
      ) : (
        <label className="field">
          <span>Type</span>
          <select
            value={data.compassType ?? ""}
            onChange={(e) =>
              updateCompass(api, el.id, { compassType: (e.target.value || undefined) as ElementType | undefined })
            }
          >
            <option value="">— No Compass type —</option>
            {ELEMENT_GROUPS.map((g) => (
              <optgroup key={g.name} label={g.name}>
                {g.items.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      <label className="field">
        <span>Label</span>
        {support === "edit" ? (
          <input
            value={label}
            onChange={(e) => { setLabelDraft(e.target.value); draft.current.label = e.target.value; }}
            onBlur={commitLabel}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            placeholder="Text shown on the shape"
          />
        ) : (
          <div className="readonly">
            {savedLabel || <em>None</em>}
            <small>
              {support === "canvas-only"
                ? "Double-click the arrow on the canvas to edit its label."
                : "This shape can't hold a label."}
            </small>
          </div>
        )}
      </label>

      <label className="field">
        <span>Notes</span>
        <textarea
          value={notes}
          onChange={(e) => { setNotes(e.target.value); draft.current.notes = e.target.value; }}
          onBlur={commitNotes}
          rows={8}
          placeholder="What is this for? How should it behave?"
        />
      </label>
    </div>
  );
}
