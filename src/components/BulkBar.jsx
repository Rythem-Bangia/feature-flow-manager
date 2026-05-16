import { useMemo, useState } from "react";
import { C, PRIORITY, TYPE_KEYS, FLOW_TYPES, statusKeysFor, statusInfo, defaultStatusFor } from "../theme.js";

// Floating action bar shown when 1+ list rows are selected. Picks the
// status list based on whichever type the selection contains: if all
// selected flows share a type, that type's statuses are offered; if
// they're mixed, we hide status (would silently wipe valid statuses).
export function BulkBar({ selectedFlows, onClear, onBulkUpdate, onBulkDelete }) {
  const [confirmDel, setConfirmDel] = useState(false);

  const types = useMemo(() => new Set(selectedFlows.map((f) => f.type || "feature")), [selectedFlows]);
  const sharedType = types.size === 1 ? [...types][0] : null;
  const statusKeys = sharedType ? statusKeysFor(sharedType) : [];

  if (selectedFlows.length === 0) return null;

  const Btn = ({ children, ...rest }) => (
    <button {...rest} className="gh"
      style={{ padding: "5px 10px", background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 6, color: C.text, fontSize: 11, fontWeight: 600, cursor: "pointer", ...rest.style }}>
      {children}
    </button>
  );

  return (
    <div data-no-record
      style={{ position: "sticky", bottom: 0, alignSelf: "stretch", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: C.surface, border: `1px solid ${C.accent}55`, borderRadius: 10, marginTop: 10, animation: "fadeUp .2s", boxShadow: "0 -8px 24px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, fontFamily: "ui-monospace,monospace", color: C.accent, background: C.accentGlow, border: `1px solid ${C.accent}44`, borderRadius: 4, padding: "2px 8px", fontWeight: 700 }}>
          {selectedFlows.length} selected
        </span>
        <button onClick={onClear} className="gh"
          style={{ background: "none", border: "none", color: C.dim, cursor: "pointer", fontSize: 11 }}>
          clear
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexWrap: "wrap", gap: 6 }}>
        {sharedType ? (
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 10, color: C.dim, fontWeight: 700, letterSpacing: "0.08em" }}>STATUS</span>
            <select onChange={(e) => { if (e.target.value) onBulkUpdate({ status: e.target.value }); e.target.value = ""; }}
              defaultValue=""
              style={{ background: C.surfaceEl, border: `1px solid ${C.border}`, color: C.text, fontSize: 11, padding: "5px 8px", borderRadius: 6 }}>
              <option value="" disabled>set status…</option>
              {statusKeys.map((k) => (
                <option key={k} value={k}>{statusInfo(k, sharedType).label}</option>
              ))}
            </select>
          </label>
        ) : (
          <span style={{ fontSize: 10, color: C.dim, fontStyle: "italic", padding: "5px 0" }}>
            mixed types — change type below to align statuses
          </span>
        )}

        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, color: C.dim, fontWeight: 700, letterSpacing: "0.08em" }}>TYPE</span>
          <select onChange={(e) => {
              if (!e.target.value) return;
              const t = e.target.value;
              // When the type changes, statuses might no longer apply — also
              // pre-set each flow's status to that type's default so we never
              // leave the row in an "unknown" state.
              onBulkUpdate({ type: t, status: defaultStatusFor(t) });
              e.target.value = "";
            }}
            defaultValue=""
            style={{ background: C.surfaceEl, border: `1px solid ${C.border}`, color: C.text, fontSize: 11, padding: "5px 8px", borderRadius: 6 }}>
            <option value="" disabled>set type…</option>
            {TYPE_KEYS.map((k) => (
              <option key={k} value={k}>{FLOW_TYPES[k].label}</option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, color: C.dim, fontWeight: 700, letterSpacing: "0.08em" }}>PRIORITY</span>
          <select onChange={(e) => { if (e.target.value) onBulkUpdate({ priority: e.target.value }); e.target.value = ""; }}
            defaultValue=""
            style={{ background: C.surfaceEl, border: `1px solid ${C.border}`, color: C.text, fontSize: 11, padding: "5px 8px", borderRadius: 6 }}>
            <option value="" disabled>set priority…</option>
            {Object.entries(PRIORITY).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </label>
      </div>

      {!confirmDel ? (
        <Btn onClick={() => setConfirmDel(true)}
          style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.28)", color: C.danger }}>
          Delete…
        </Btn>
      ) : (
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.danger }}>Delete {selectedFlows.length}?</span>
          <Btn onClick={() => setConfirmDel(false)}>Cancel</Btn>
          <Btn onClick={() => { setConfirmDel(false); onBulkDelete(); }}
            style={{ background: C.danger, border: "none", color: "#000" }}>
            Yes, delete
          </Btn>
        </div>
      )}
    </div>
  );
}
