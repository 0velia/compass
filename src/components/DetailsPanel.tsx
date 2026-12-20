// Shows the selected element's details and the focus list.
// Both are placeholders until selection and focus markers are wired up.
export default function DetailsPanel() {
  return (
    <aside className="side-panel right">
      <section className="details">
        <h2 className="panel-title">Details</h2>
        <p className="empty-hint">Select an element on the canvas to see and edit its type, label and notes.</p>
      </section>

      <section className="focus-list">
        <h2 className="panel-title">Focus <span className="count">0</span></h2>
        <p className="empty-hint">Focus markers you add will appear here. Click one to jump to it.</p>
      </section>
    </aside>
  );
}
