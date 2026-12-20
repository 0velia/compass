import { useEffect, useRef, useState } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { CONNECTION_KINDS, ELEMENT_GROUPS } from "../model/catalog";
import type { ConnectionKind, ElementType } from "../model/catalog";
import {
  compassOf, labelSupport, readLabel, setArrowKind, setLabel, updateCompass,
} from "../canvas/edit";
import type { SceneElement } from "../canvas/edit";
import { addFocusMarker, jumpToFocus, removeFocusMarker } from "../canvas/focus";
import type { FocusMarker, FocusPriority } from "../canvas/focus";

interface DetailsPanelProps {
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
  focusMarkers: FocusMarker[];
}

export default function DetailsPanel({ api, selectedIds, focusMarkers }: DetailsPanelProps) {
  const selected =
    api && selectedIds.length === 1
      ? api.getSceneElements().find((el) => el.id === selectedIds[0])
      : undefined;
  const selectedMarker = selected ? focusMarkers.find((m) => m.id === selected.id) : undefined;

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
          <ElementEditor
            key={`${selected.id}:${selected.version}`}
            api={api}
            el={selected}
            marker={selectedMarker}
          />
        ) : null}
      </section>

      <FocusList api={api} markers={focusMarkers} selectedId={selected?.id} />
    </aside>
  );
}

function FocusList({ api, markers, selectedId }: {
  api: ExcalidrawImperativeAPI | null;
  markers: FocusMarker[];
  selectedId?: string;
}) {
  return (
    <section className="focus-list">
      <h2 className="panel-title">
        Focus <span className="count">{markers.length}</span>
      </h2>
      {markers.length === 0 ? (
        <p className="empty-hint">
          Select a shape and click “Focus on this”, or draw a Focus arrow at it. Markers appear here.
        </p>
      ) : (
        <ul>
          {markers.map((m) => (
            <li
              key={m.id}
              className={`focus-item ${m.priority}${m.id === selectedId ? " selected" : ""}`}
              onClick={() => api && jumpToFocus(api, m)}
              title="Show on canvas"
            >
              <div className="focus-text">
                <span className="focus-msg">{m.message || <em>No message yet</em>}</span>
                <span className="focus-target">→ {m.targetName}</span>
              </div>
              <button
                className="focus-done"
                title="Done: remove this marker"
                onClick={(e) => {
                  e.stopPropagation();
                  if (api) removeFocusMarker(api, m.id);
                }}
              >
                ✓
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ElementEditor({ api, el, marker }: {
  api: ExcalidrawImperativeAPI;
  el: SceneElement;
  marker?: FocusMarker;
}) {
  const data = compassOf(el);
  const isArrow = el.type === "arrow";
  const support = labelSupport(el);
  const savedLabel = readLabel(api, el);
  const savedNotes = data.compassNotes ?? "";
  const savedMessage = marker?.message ?? "";

  const [label, setLabelDraft] = useState(savedLabel);
  const [notes, setNotes] = useState(savedNotes);
  const [message, setMessage] = useState(savedMessage);

  // Latest drafts and what was last saved, so we can also save when the editor
  // closes (e.g. you click straight onto another shape while typing).
  const draft = useRef({ label: savedLabel, notes: savedNotes, message: savedMessage });
  const saved = useRef({ label: savedLabel, notes: savedNotes, message: savedMessage });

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
  const commitMessage = () => {
    const v = draft.current.message;
    if (marker && v !== saved.current.message) {
      saved.current.message = v;
      updateCompass(api, el.id, { focusMessage: v } as never);
    }
  };

  // Save anything unsaved when this editor goes away.
  useEffect(() => () => { commitMessage(); commitNotes(); commitLabel(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="editor">
      {marker && (
        <div className="focus-editor">
          <div className="focus-badge">🎯 Focus marker → {marker.targetName}</div>
          <label className="field">
            <span>Message</span>
            <textarea
              value={message}
              autoFocus={!savedMessage}
              onChange={(e) => { setMessage(e.target.value); draft.current.message = e.target.value; }}
              onBlur={commitMessage}
              rows={3}
              placeholder="What should Claude look at here?"
            />
          </label>
          <label className="field">
            <span>Priority</span>
            <select
              value={marker.priority}
              onChange={(e) => updateCompass(api, el.id, { focusPriority: e.target.value as FocusPriority } as never)}
            >
              <option value="high">High</option>
              <option value="normal">Normal</option>
            </select>
          </label>
        </div>
      )}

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
        <>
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
          <button className="focus-add" onClick={() => addFocusMarker(api, el.id)}>
            🎯 Focus on this
          </button>
        </>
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

      {!marker && (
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
      )}
    </div>
  );
}
