import { C } from "../theme.js";

const ROWS = [
  ["/", "Focus the search input"],
  ["n", "New flow (opens the modal with current capture type)"],
  ["r", "Start a new screen recording"],
  ["d", "Switch to Dashboard"],
  ["b", "Switch to Board"],
  ["l", "Switch to List"],
  ["?", "Show / hide this help"],
  ["Esc", "Close panel, modal, or this dialog"],
];

const kbd = {
  display: "inline-block",
  padding: "2px 7px",
  border: `1px solid ${C.border}`,
  borderRadius: 4,
  background: C.surfaceEl,
  fontFamily: "ui-monospace, monospace",
  fontSize: 11,
  color: C.text,
  minWidth: 20,
  textAlign: "center",
};

export function KeyboardHelp({ onClose }) {
  return (
    <div data-no-record
      style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 70, padding: 20 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, width: "100%", maxWidth: 380, animation: "fadeUp .2s" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Keyboard shortcuts</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>Disabled while typing in a field.</div>
          </div>
          <button onClick={onClose}
            style={{ background: "none", border: "none", color: C.dim, fontSize: 20, cursor: "pointer", lineHeight: 1 }}>×</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {ROWS.map(([key, desc]) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 4px", borderBottom: `1px solid ${C.border}` }}>
              <span style={kbd}>{key}</span>
              <span style={{ fontSize: 12, color: C.text }}>{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
