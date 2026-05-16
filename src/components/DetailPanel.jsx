import { useEffect, useState } from "react";
import { C, PRIORITY, FLOW_TYPES, TYPE_KEYS, MAX_RECORDINGS_PER_FLOW, QUALITY_PRESETS, lbl, inp, statusInfo, statusKeysFor, defaultStatusFor } from "../theme.js";
import { RecordingItem } from "./RecordingItem.jsx";
import { NotesEditor } from "./NotesEditor.jsx";
import { RelatedFlows } from "./RelatedFlows.jsx";

export function DetailPanel({
  flow,
  allFlows,
  onLinkFlow,
  onUnlinkFlow,
  onOpenFlow,
  onUpdate,
  onDeleteRequest,
  onClose,
  recorderActive,
  isRecordingThis,
  onStartRecord,
  onStopRecord,
  recordWithAudio,
  onToggleAudio,
  quality,
  onQualityChange,
  onDeleteRecording,
  onLabelRecording,
}) {
  const [title, setTitle] = useState(flow.title || "");
  const [desc,  setDesc]  = useState(flow.description || "");
  const [notes, setNotes] = useState(flow.notes || "");
  const [tags,  setTags]  = useState((flow.tags || []).join(", "));

  useEffect(() => {
    setTitle(flow.title || "");
    setDesc(flow.description || "");
    setTags((flow.tags || []).join(", "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.id]);

  // Re-sync notes when a recording is added/removed (the steps block is
  // appended server-side). Avoids the controlled-input echo loop that would
  // happen if we re-synced on every flow.notes change while the user types.
  useEffect(() => {
    setNotes(flow.notes || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.id, flow.recordings?.length]);

  useEffect(() => {
    const t = setTimeout(() => {
      onUpdate({
        title,
        description: desc,
        notes,
        tags: tags.split(",").map((s) => s.trim()).filter(Boolean),
      });
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, desc, notes, tags]);

  const s = statusInfo(flow.status, flow.type);
  const t = FLOW_TYPES[flow.type] || FLOW_TYPES.feature;
  const recordings = flow.recordings || [];
  const atCap = recordings.length >= MAX_RECORDINGS_PER_FLOW;
  const statusKeys = statusKeysFor(flow.type);

  // Changing type can leave the flow on a status that doesn't exist in the
  // new type's set (e.g. switching from feature → bug while status="idea").
  // Reset to a sensible default in the same update so the dropdown stays
  // consistent.
  const changeType = (k) => {
    const patch = { type: k };
    if (!statusKeysFor(k).includes(flow.status)) patch.status = defaultStatusFor(k);
    onUpdate(patch);
  };

  return (
    <div data-no-record
      style={{ width:300, flexShrink:0, borderLeft:`1px solid ${C.border}`, background:C.surface, display:"flex", flexDirection:"column", animation:"slideIn .2s", overflow:"hidden" }}>
      <div style={{ padding:"11px 14px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:8 }}>
        <span style={{ fontSize:9, color:t.color, background:t.bg, border:`1px solid ${t.color}33`, padding:"2px 7px", borderRadius:4, fontWeight:700, letterSpacing:"0.04em" }}>{t.short}</span>
        <span style={{ fontFamily:"ui-monospace,monospace", fontSize:9, color:C.dim, flex:1, letterSpacing:"0.05em" }}>{flow.id}</span>
        <span style={{ fontSize:9, color:s.color, background:s.bg, border:`1px solid ${s.color}33`, padding:"2px 7px", borderRadius:20 }}>{s.label}</span>
        <button onClick={onClose}
          style={{ background:"none", border:"none", cursor:"pointer", color:C.dim, fontSize:18, lineHeight:1, padding:"0 2px" }}>×</button>
      </div>

      <div style={{ flex:1, overflowY:"auto", padding:14, display:"flex", flexDirection:"column", gap:14 }}>
        <div>
          <label style={lbl}>TYPE</label>
          <div style={{ display:"flex", gap:5 }}>
            {TYPE_KEYS.map((k) => {
              const v = FLOW_TYPES[k];
              const active = (flow.type || "feature") === k;
              return (
                <button key={k} onClick={() => changeType(k)}
                  style={{ flex:1, padding:"5px 6px", borderRadius:6, border:`1px solid ${active ? v.color : C.border}`, background: active ? v.bg : C.surfaceEl, color: active ? v.color : C.muted, fontSize:10, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:5 }}>
                  <span style={{ width:5, height:5, borderRadius:"50%", background:v.color, display:"inline-block" }} />
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label style={lbl}>TITLE</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Flow title"
            style={{ ...inp(), fontWeight:600, fontSize:13 }} />
        </div>

        <div style={{ display:"flex", gap:8 }}>
          <div style={{ flex:1 }}>
            <label style={lbl}>STATUS</label>
            <select value={flow.status} onChange={(e) => onUpdate({ status: e.target.value })}
              style={{ ...inp(), color: s.color }}>
              {statusKeys.map((k) => <option key={k} value={k}>{statusInfo(k, flow.type).label}</option>)}
            </select>
          </div>
          <div style={{ flex:1 }}>
            <label style={lbl}>{flow.type === "bug" ? "SEVERITY" : "PRIORITY"}</label>
            <select value={flow.priority || "medium"} onChange={(e) => onUpdate({ priority: e.target.value })}
              style={{ ...inp(), color: PRIORITY[flow.priority || "medium"].color }}>
              {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label style={lbl}>DESCRIPTION</label>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What does this flow test or cover?" rows={3}
            style={{ ...inp(), resize:"vertical", lineHeight:1.6 }} />
        </div>

        <div>
          <label style={lbl}>TAGS <span style={{ color:C.dim, fontWeight:400 }}>(comma-separated)</span></label>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="auth, edge-case, regression…" style={inp()} />
          {tags && (
            <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:6 }}>
              {tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                <span key={t} style={{ fontSize:10, padding:"2px 8px", borderRadius:20, background:C.surfaceEl, color:C.muted, border:`1px solid ${C.border}` }}>{t}</span>
              ))}
            </div>
          )}
        </div>

        <RelatedFlows
          flow={flow}
          allFlows={allFlows || []}
          onLink={onLinkFlow}
          onUnlink={onUnlinkFlow}
          onOpenFlow={onOpenFlow} />

        <NotesEditor value={notes} onChange={setNotes}
          placeholder={"1. Navigate to login\n2. Enter expired credentials\n3. Observe error state\n\n**Edge cases**, observations…"} />

        <div style={{ fontSize:10, color:C.dim, fontFamily:"ui-monospace,monospace", borderTop:`1px solid ${C.border}`, paddingTop:10, lineHeight:1.8 }}>
          Created {new Date(flow.createdAt).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" })}
        </div>

        <div>
          <label style={lbl}>MOVE TO</label>
          <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
            {statusKeys.filter((k) => k !== flow.status).map((k) => {
              const v = statusInfo(k, flow.type);
              return (
                <button key={k} onClick={() => onUpdate({ status: k })} className="gh"
                  style={{ fontSize:10, padding:"3px 9px", borderRadius:20, border:`1px solid ${v.color}33`, background: v.bg, color: v.color, cursor:"pointer" }}>
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:5 }}>
            <label style={{ ...lbl, marginBottom:0 }}>RECORDINGS</label>
            <span style={{ fontSize:10, color:C.dim, fontFamily:"ui-monospace,monospace" }}>
              {recordings.length}/{MAX_RECORDINGS_PER_FLOW}
            </span>
          </div>

          {recordings.length > 0 && (
            <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:10 }}>
              {recordings.map((r, i) => (
                <RecordingItem key={r.id}
                  recording={r}
                  index={i}
                  onDelete={() => onDeleteRecording(r.id)}
                  onLabelChange={(label) => onLabelRecording(r.id, label)} />
              ))}
            </div>
          )}

          {!recorderActive && !atCap && (
            <>
              <button onClick={onStartRecord} className="gh"
                style={{ width:"100%", padding:"9px", background:"rgba(248,113,113,0.10)", border:"1px solid rgba(248,113,113,0.28)", borderRadius:8, color:C.danger, fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                <span style={{ width:8, height:8, borderRadius:"50%", background:C.danger, display:"inline-block" }} />
                {recordings.length === 0 ? "Start recording" : "Add another recording"}
              </button>

              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <div style={{ flex:1 }}>
                  <label style={{ ...lbl, marginBottom:3, fontSize:8 }}>QUALITY</label>
                  <select value={quality} onChange={(e) => onQualityChange(e.target.value)}
                    style={{ ...inp(), padding:"6px 8px", fontSize:11 }}>
                    {Object.entries(QUALITY_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label} · {v.perMin}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label style={{ display:"flex", alignItems:"center", gap:8, marginTop:8, fontSize:11, color:C.muted, cursor:"pointer", userSelect:"none" }}>
                <input type="checkbox" checked={!!recordWithAudio} onChange={onToggleAudio}
                  style={{ accentColor:C.accent, cursor:"pointer" }} />
                <span>🎙 Include microphone audio</span>
              </label>
              <div style={{ fontSize:10, color:C.dim, marginTop:6, lineHeight:1.6 }}>
                Captures clicks, inputs, and key presses as numbered steps.
                Pick this tab in the screen-share dialog to also record video.
              </div>
            </>
          )}

          {!recorderActive && atCap && (
            <div style={{ fontSize:11, color:C.muted, padding:"10px", background:C.surfaceEl, border:`1px solid ${C.border}`, borderRadius:8, textAlign:"center", lineHeight:1.6 }}>
              Maximum of {MAX_RECORDINGS_PER_FLOW} recordings reached.<br/>
              <span style={{ fontSize:10, color:C.dim }}>Delete one above to add a new take.</span>
            </div>
          )}

          {isRecordingThis && (
            <button onClick={onStopRecord}
              style={{ width:"100%", padding:"9px", background:C.danger, border:"none", borderRadius:8, color:"#000", fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
              ◼ Stop recording
            </button>
          )}
          {recorderActive && !isRecordingThis && (
            <div style={{ fontSize:11, color:C.muted, padding:"8px 10px", background:C.surfaceEl, border:`1px solid ${C.border}`, borderRadius:8 }}>
              Recording another flow…
            </div>
          )}
        </div>

        <button onClick={onDeleteRequest} className="gh"
          style={{ width:"100%", padding:"8px", background:"rgba(248,113,113,0.07)", border:"1px solid rgba(248,113,113,0.18)", borderRadius:8, color:C.danger, fontSize:11, fontWeight:600, cursor:"pointer" }}>
          Delete flow
        </button>
      </div>
    </div>
  );
}
