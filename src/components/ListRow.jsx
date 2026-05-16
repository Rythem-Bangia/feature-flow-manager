import { C, PRIORITY, FLOW_TYPES, statusInfo } from "../theme.js";
import { timeAgo } from "../lib/format.js";

export function ListRow({ flow, selected, onClick, delay, checked, onToggleCheck }) {
  const s = statusInfo(flow.status, flow.type);
  const p = PRIORITY[flow.priority || "medium"];
  const t = FLOW_TYPES[flow.type] || FLOW_TYPES.feature;
  const recCount = flow.recordings?.length || 0;
  const linkCount = flow.links?.length || 0;
  return (
    <div className="fc" onClick={onClick}
      style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 14px", background: checked ? C.surfaceEl : (selected ? C.surfaceEl : C.surface), border:`1px solid ${checked ? C.accent + "55" : (selected ? C.accent + "44" : C.border)}`, borderRadius:10, marginBottom:6, animation:`fadeUp .25s ${delay}ms both`, borderLeft:`3px solid ${t.color}` }}>
      {onToggleCheck && (
        <input type="checkbox" checked={!!checked}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onToggleCheck(flow.id, e.target.checked)}
          style={{ accentColor: C.accent, cursor: "pointer", flexShrink: 0 }} />
      )}
      <div style={{ width:6, height:6, borderRadius:"50%", background:p.color, flexShrink:0 }} title={(flow.type === "bug" ? "Severity " : "Priority ") + p.label} />
      <span title={t.label} style={{ fontSize:8, padding:"1px 6px", borderRadius:3, background:t.bg, color:t.color, fontWeight:700, letterSpacing:"0.04em", flexShrink:0 }}>{t.short}</span>
      <span style={{ fontSize:9, padding:"2px 8px", borderRadius:20, background:s.bg, color:s.color, border:`1px solid ${s.color}33`, flexShrink:0 }}>{s.label}</span>
      <span style={{ fontSize:12, fontWeight:500, flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", color:flow.title?C.text:C.dim, fontStyle:flow.title?"normal":"italic" }}>
        {flow.title || "Untitled"}
      </span>
      {flow.tags?.slice(0, 2).map((t) => (
        <span key={t} style={{ fontSize:9, padding:"1px 7px", borderRadius:20, background:C.surfaceEl, color:C.muted, border:`1px solid ${C.border}`, flexShrink:0 }}>{t}</span>
      ))}
      {flow.notes && <span style={{ fontSize:9, color:C.dim, flexShrink:0 }}>✎</span>}
      {linkCount > 0 && <span title={`${linkCount} linked`} style={{ fontSize:9, color:C.accent, flexShrink:0 }}>⛓ {linkCount}</span>}
      {recCount > 0 && <span title={`${recCount} recording${recCount === 1 ? "" : "s"}`} style={{ fontSize:9, color:C.danger, flexShrink:0 }}>⏺ {recCount}</span>}
      <span style={{ fontFamily:"ui-monospace,monospace", fontSize:9, color:C.dim, flexShrink:0 }}>{flow.id}</span>
      <span style={{ fontSize:10, color:C.dim, flexShrink:0 }}>{timeAgo(flow.createdAt)}</span>
    </div>
  );
}
