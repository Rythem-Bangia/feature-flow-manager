import { C } from "../theme.js";

export function EmptyState({ onAdd, backendOk }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:320, gap:14, animation:"fadeUp .4s" }}>
      <div style={{ position:"relative" }}>
        <div style={{ width:56, height:56, borderRadius:18, border:`1px dashed ${C.borderBright}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, color:C.dim }}>⊕</div>
        <div style={{ position:"absolute", top:-4, right:-4, width:14, height:14, borderRadius:"50%", background:C.accent, animation:"blink 2s infinite" }} />
      </div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:15, fontWeight:700, marginBottom:6 }}>No flows yet</div>
        <div style={{ fontSize:12, color:C.muted, lineHeight:1.7, maxWidth:280 }}>
          Use the capture bar above to save ideas instantly,<br/>or create a detailed flow below.
        </div>
        {!backendOk && (
          <div style={{ fontSize:11, color:C.danger, marginTop:10 }}>
            Backend offline — start it with <code style={{ background:C.surfaceEl, padding:"1px 6px", borderRadius:4 }}>npm run dev</code>.
          </div>
        )}
      </div>
      <button onClick={onAdd}
        style={{ padding:"8px 20px", background:C.accentGlow, border:`1px solid rgba(245,158,11,0.25)`, borderRadius:8, color:C.accent, fontSize:12, fontWeight:700, cursor:"pointer" }}>
        + Create first flow
      </button>
    </div>
  );
}
