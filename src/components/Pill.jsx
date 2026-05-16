import { C } from "../theme.js";

export function Pill({ label, count, color, active, onClick }) {
  return (
    <div onClick={onClick} className="sp"
      style={{ display:"flex", alignItems:"center", gap:6, padding:"3px 10px", borderRadius:20, border:`1px solid ${active?color+"44":C.border}`, background:active?color+"14":C.surface, cursor:"pointer", transition:"all .15s", flexShrink:0 }}>
      <div style={{ width:5, height:5, borderRadius:"50%", background:color }} />
      <span style={{ fontSize:11, color:active?color:C.muted }}>{label}</span>
      <span style={{ fontSize:11, fontWeight:700, color:active?color:count>0?C.text:C.dim, fontFamily:"ui-monospace,monospace" }}>{count}</span>
    </div>
  );
}
