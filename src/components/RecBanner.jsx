import { C } from "../theme.js";
import { fmtClock } from "../lib/format.js";

export function RecBanner({ flows, recordingFlowId, elapsed, stepCount, onStop, uploading }) {
  return (
    <div data-no-record
      style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 14px", background:"rgba(248,113,113,0.10)", borderBottom:"1px solid rgba(248,113,113,0.25)", flexShrink:0 }}>
      <span style={{ width:8, height:8, borderRadius:"50%", background:C.danger, animation:"blink 1s infinite", flexShrink:0 }} />
      <span style={{ fontSize:11, color:C.danger, fontWeight:700, letterSpacing:"0.04em" }}>
        {uploading ? "SAVING" : "RECORDING"}
      </span>
      <span style={{ fontSize:11, color:C.muted }}>
        {(flows.find((f) => f.id === recordingFlowId)?.title || "Untitled flow")}
      </span>
      <span style={{ fontSize:11, fontFamily:"ui-monospace,monospace", color:C.text, marginLeft:"auto" }}>
        {fmtClock(elapsed)} · {stepCount} step{stepCount === 1 ? "" : "s"}
      </span>
      {!uploading && (
        <button onClick={onStop}
          style={{ padding:"4px 12px", fontSize:11, fontWeight:700, background:C.danger, color:"#000", border:"none", borderRadius:6, cursor:"pointer" }}>
          ◼ Stop
        </button>
      )}
    </div>
  );
}
