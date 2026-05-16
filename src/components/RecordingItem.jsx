import { useEffect, useState } from "react";
import { C } from "../theme.js";
import { fmtBytes, fmtClock } from "../lib/format.js";
import { api } from "../api.js";

export function RecordingItem({ recording, index, onDelete, onLabelChange }) {
  const [label, setLabel] = useState(recording.label || "");
  const [open, setOpen] = useState(false);

  useEffect(() => { setLabel(recording.label || ""); }, [recording.id]);

  useEffect(() => {
    const t = setTimeout(() => {
      if ((label || "") !== (recording.label || "")) onLabelChange(label);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  const src = api.videoUrl(recording.id);
  const savedPct = recording.originalSizeBytes && recording.originalSizeBytes > recording.sizeBytes
    ? Math.round((1 - recording.sizeBytes / recording.originalSizeBytes) * 100)
    : 0;

  return (
    <div style={{ background:C.surfaceEl, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 10px", display:"flex", flexDirection:"column", gap:6 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        {recording.posterDataUrl ? (
          <button onClick={() => setOpen((v) => !v)} title={open ? "Hide player" : "Play recording"}
            style={{ position:"relative", padding:0, border:`1px solid ${C.border}`, background:"#000", borderRadius:6, cursor:"pointer", flexShrink:0, lineHeight:0 }}>
            <img src={recording.posterDataUrl} alt="" width={56} height={32}
              style={{ display:"block", objectFit:"cover", borderRadius:5 }} />
            <span style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", textShadow:"0 1px 2px rgba(0,0,0,0.7)", fontSize:14, fontWeight:700 }}>▶</span>
          </button>
        ) : (
          <span style={{ fontSize:9, fontFamily:"ui-monospace,monospace", color:C.dim, background:C.surface, border:`1px solid ${C.border}`, borderRadius:4, padding:"1px 5px", flexShrink:0 }}>
            #{index + 1}
          </span>
        )}
        <input value={label} onChange={(e) => setLabel(e.target.value)}
          placeholder={`Recording #${index + 1} — label this take…`}
          style={{ flex:1, background:"none", border:"none", outline:"none", fontSize:11, color:C.text, fontWeight:600, minWidth:0 }} />
        <span style={{ fontSize:10, fontFamily:"ui-monospace,monospace", color:C.muted }}>{fmtClock(recording.durationMs)}</span>
      </div>

      <div style={{ fontSize:10, color:C.muted, lineHeight:1.6 }}>
        {new Date(recording.recordedAt).toLocaleString()} · {recording.stepCount} step{recording.stepCount === 1 ? "" : "s"}
        {recording.hasAudio ? " · 🎙" : ""}
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:10, color:C.muted }}>
        <span style={{ fontFamily:"ui-monospace,monospace" }}>{fmtBytes(recording.sizeBytes)}</span>
        {recording.bitrateKbps > 0 && <span style={{ color:C.dim }}>· {recording.bitrateKbps}kbps</span>}
        {savedPct > 0 && (
          <span style={{ color:"#4ADE80", background:"rgba(74,222,128,0.08)", border:"1px solid rgba(74,222,128,0.2)", borderRadius:10, padding:"0 6px", fontFamily:"ui-monospace,monospace" }}>
            −{savedPct}%
          </span>
        )}
      </div>

      {open && (
        <video src={src} controls preload="metadata"
          style={{ width:"100%", borderRadius:6, background:"#000", marginTop:2 }} />
      )}

      <div style={{ display:"flex", gap:6, marginTop:2 }}>
        <button onClick={() => setOpen((v) => !v)} className="gh"
          style={{ flex:1, padding:"5px 8px", background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, color:C.text, fontSize:11, cursor:"pointer" }}>
          {open ? "Hide" : "▶ Play"}
        </button>
        <a href={src} download={`${recording.id}.webm`}
          style={{ flex:1, padding:"5px 8px", background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, color:C.accent, fontSize:11, fontWeight:600, textDecoration:"none", textAlign:"center" }}>
          ⬇ Save
        </a>
        <button onClick={onDelete} className="gh"
          style={{ padding:"5px 8px", background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.22)", borderRadius:6, color:C.danger, fontSize:11, cursor:"pointer" }}>
          Delete
        </button>
      </div>
    </div>
  );
}
