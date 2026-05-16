import { C, PRIORITY, FLOW_TYPES, statusInfo, statusKeysFor } from "../theme.js";
import { timeAgo } from "../lib/format.js";

export function FlowCard({ flow, selected, onClick, onStatusChange, onDragStart, onDragEnd, dragging, delay = 0 }) {
  const s = statusInfo(flow.status, flow.type);
  const p = PRIORITY[flow.priority || "medium"];
  const t = FLOW_TYPES[flow.type] || FLOW_TYPES.feature;
  const keys = statusKeysFor(flow.type);
  const recCount = flow.recordings?.length || 0;
  const linkCount = flow.links?.length || 0;
  return (
    <div className="fc" onClick={onClick}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      style={{ background:selected?C.surfaceEl:C.surface, border:`1px solid ${selected?C.accent+"44":C.border}`, borderRadius:10, padding:"10px 11px", animation:`fadeUp .3s ${delay}ms both`, borderLeft:`3px solid ${t.color}`, opacity: dragging ? 0.45 : 1, cursor: onDragStart ? "grab" : "pointer" }}>
      <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:7 }}>
        <span title={t.label} style={{ fontSize:8, color:t.color, background:t.bg, padding:"1px 5px", borderRadius:3, fontWeight:700, letterSpacing:"0.04em" }}>{t.short}</span>
        <div style={{ width:6, height:6, borderRadius:"50%", background:p.color, flexShrink:0 }} title={(flow.type === "bug" ? "Severity " : "Priority ") + p.label} />
        <span style={{ fontFamily:"ui-monospace,monospace", fontSize:9, color:C.dim, flex:1 }}>{flow.id}</span>
        <span style={{ fontSize:9, color:C.dim }}>{timeAgo(flow.createdAt)}</span>
      </div>
      <div style={{ fontSize:12, fontWeight:500, color:flow.title?C.text:C.dim, lineHeight:1.45, marginBottom:5, fontStyle:flow.title?"normal":"italic" }}>
        {flow.title || "Untitled"}
      </div>
      {flow.description && (
        <div style={{ fontSize:11, color:C.muted, lineHeight:1.5, marginBottom:7, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
          {flow.description}
        </div>
      )}
      {flow.tags?.length > 0 && (
        <div style={{ display:"flex", gap:3, flexWrap:"wrap", marginBottom:7 }}>
          {flow.tags.slice(0, 3).map((t) => (
            <span key={t} style={{ fontSize:9, padding:"1px 6px", borderRadius:20, background:C.surfaceEl, color:C.muted, border:`1px solid ${C.border}` }}>{t}</span>
          ))}
        </div>
      )}
      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
        <span onClick={(e) => { e.stopPropagation(); const i = keys.indexOf(flow.status); onStatusChange(keys[(i + 1) % keys.length]); }}
          title="Click to advance status"
          style={{ fontSize:9, padding:"2px 7px", borderRadius:20, background:s.bg, color:s.color, border:`1px solid ${s.color}33`, cursor:"pointer" }}>
          {s.label}
        </span>
        {flow.notes && <span style={{ fontSize:9, color:C.dim }}>✎</span>}
        {linkCount > 0 && (
          <span title={`${linkCount} linked flow${linkCount === 1 ? "" : "s"}`} style={{ fontSize:9, color:C.accent, display:"inline-flex", alignItems:"center", gap:2 }}>
            ⛓ {linkCount}
          </span>
        )}
        {recCount > 0 && (
          <span title={`${recCount} recording${recCount === 1 ? "" : "s"}`} style={{ fontSize:9, color:C.danger, display:"inline-flex", alignItems:"center", gap:2 }}>
            ⏺ {recCount}
          </span>
        )}
      </div>
    </div>
  );
}
