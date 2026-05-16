import { useMemo, useState } from "react";
import { C, FLOW_TYPES, LINK_SECTIONS, lbl, statusInfo } from "../theme.js";

function LinkChip({ item, onOpen, onUnlink }) {
  const t = FLOW_TYPES[item.type] || FLOW_TYPES.feature;
  const s = statusInfo(item.status, item.type);
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      padding: "6px 8px",
      background: C.surfaceEl,
      border: `1px solid ${C.border}`,
      borderRadius: 8,
      borderLeft: `3px solid ${t.color}`,
    }}>
      <button type="button" onClick={() => onOpen(item.id)}
        style={{ flex: 1, textAlign: "left", background: "none", border: "none", cursor: "pointer", padding: 0, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
          <span style={{ fontSize: 8, fontWeight: 700, color: t.color, background: t.bg, padding: "1px 5px", borderRadius: 3 }}>{t.short}</span>
          <span style={{ fontSize: 9, fontFamily: "ui-monospace,monospace", color: C.dim }}>{item.id}</span>
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {item.title || "(untitled)"}
        </div>
        <span style={{ fontSize: 9, color: s.color }}>{s.label}</span>
      </button>
      <button type="button" onClick={() => onUnlink(item.id)} title="Remove link"
        style={{ background: "none", border: "none", color: C.dim, cursor: "pointer", fontSize: 14, lineHeight: 1, padding: "0 2px" }}>×</button>
    </div>
  );
}

export function RelatedFlows({ flow, allFlows, onLink, onUnlink, onOpenFlow }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [q, setQ] = useState("");

  const sections = LINK_SECTIONS[flow.type || "feature"] || LINK_SECTIONS.feature;
  const linked = flow.links || [];
  const linkedSet = useMemo(() => new Set(linked.map((l) => l.id)), [linked]);

  const candidates = useMemo(() => {
    const allowedTypes = new Set(sections.flatMap((s) => s.types));
    const needle = q.trim().toLowerCase();
    return allFlows
      .filter((f) => f.id !== flow.id && allowedTypes.has(f.type || "feature"))
      .filter((f) => !linkedSet.has(f.id))
      .filter((f) => !needle
        || f.title.toLowerCase().includes(needle)
        || f.id.toLowerCase().includes(needle)
        || (f.description || "").toLowerCase().includes(needle))
      .slice(0, 12);
  }, [allFlows, flow.id, linkedSet, q, sections]);

  const bySection = useMemo(() => sections.map((sec) => ({
    ...sec,
    items: linked.filter((l) => sec.types.includes(l.type || "feature")),
  })), [sections, linked]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <label style={{ ...lbl, marginBottom: 0 }}>RELATED</label>
        <button type="button" onClick={() => setPickerOpen((v) => !v)} className="gh"
          style={{ fontSize: 10, padding: "3px 8px", background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 6, color: C.accent, fontWeight: 700, cursor: "pointer" }}>
          {pickerOpen ? "Close" : "+ Link"}
        </button>
      </div>

      {pickerOpen && (
        <div style={{ background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 8, padding: 8 }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search flows to link…"
            style={{ width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 6, padding: "6px 8px", fontSize: 11, color: C.text, marginBottom: 6 }} />
          {candidates.length === 0 ? (
            <div style={{ fontSize: 10, color: C.dim, padding: "4px 2px" }}>No matching flows — create one first or try another type.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 160, overflowY: "auto" }}>
              {candidates.map((f) => {
                const t = FLOW_TYPES[f.type] || FLOW_TYPES.feature;
                return (
                  <button key={f.id} type="button" onClick={() => { onLink(f.id); setPickerOpen(false); setQ(""); }}
                    style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", padding: "6px 8px", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 6, cursor: "pointer" }}>
                    <span style={{ fontSize: 8, fontWeight: 700, color: t.color }}>{t.short}</span>
                    <span style={{ flex: 1, fontSize: 11, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.title || f.id}</span>
                    <span style={{ fontSize: 9, color: C.dim }}>link</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {linked.length === 0 && !pickerOpen && (
        <div style={{ fontSize: 10, color: C.dim, lineHeight: 1.5, padding: "4px 0" }}>
          Connect this {FLOW_TYPES[flow.type]?.label.toLowerCase() || "flow"} to its feature, bugs, or test cases.
        </div>
      )}

      {bySection.map((sec) => (
        <div key={sec.label}>
          <div style={{ fontSize: 9, color: C.dim, fontWeight: 700, letterSpacing: "0.06em", marginBottom: 5 }}>{sec.label.toUpperCase()}</div>
          {sec.items.length === 0 ? (
            <div style={{ fontSize: 10, color: C.dim, fontStyle: "italic", marginBottom: 4 }}>None linked</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {sec.items.map((item) => (
                <LinkChip key={item.id} item={item} onOpen={onOpenFlow} onUnlink={onUnlink} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
