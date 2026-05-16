import { useEffect, useRef, useState } from "react";
import { C, PRIORITY, FLOW_TYPES, TYPE_KEYS, lbl, inp, statusInfo, statusKeysFor, defaultStatusFor } from "../theme.js";

export function AddModal({ onAdd, onClose, defaultType = "feature" }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: defaultStatusFor(defaultType),
    priority: "medium",
    tags: "",
    notes: "",
    type: defaultType,
  });

  const statusKeys = statusKeysFor(form.type);

  const pickType = (k) => {
    setForm((p) => ({
      ...p,
      type: k,
      status: statusKeysFor(k).includes(p.status) ? p.status : defaultStatusFor(k),
    }));
  };
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const submit = () => {
    if (!form.title.trim()) return;
    onAdd({ ...form, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean) });
  };

  const f = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div data-no-record
      style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.78)", display:"flex", alignItems:"center", justifyContent:"center", padding:20, zIndex:50 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, width:"100%", maxWidth:420, padding:20, animation:"fadeUp .2s", maxHeight:"90vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:15, letterSpacing:"-0.01em" }}>New flow</div>
            <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>Document a flow for your feature test</div>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:C.dim, fontSize:20 }}>×</button>
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:13 }}>
          <div>
            <label style={lbl}>TYPE</label>
            <div style={{ display:"flex", gap:6 }}>
              {TYPE_KEYS.map((k) => {
                const v = FLOW_TYPES[k];
                const active = form.type === k;
                return (
                  <button key={k} type="button"
                    onClick={() => pickType(k)}
                    style={{ flex:1, padding:"7px 8px", borderRadius:8, border:`1px solid ${active ? v.color : C.border}`, background: active ? v.bg : C.surfaceEl, color: active ? v.color : C.muted, fontSize:11, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6, transition:"all .15s" }}>
                    <span style={{ width:6, height:6, borderRadius:"50%", background:v.color, display:"inline-block" }} />
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={lbl}>TITLE <span style={{ color:C.danger }}>*</span></label>
            <input ref={ref} value={form.title} onChange={f("title")} onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder={form.type === "bug"
                ? "e.g. Login button unresponsive on Safari"
                : form.type === "test"
                  ? "e.g. Regression: checkout edge cases"
                  : "e.g. Onboarding wizard step 3"}
              style={{ ...inp(), fontSize:14, fontWeight:600, padding:"9px 12px" }} />
          </div>

          <div style={{ display:"flex", gap:10 }}>
            <div style={{ flex:1 }}>
              <label style={lbl}>STATUS</label>
              <select value={form.status} onChange={f("status")}
                style={{ ...inp(), color: statusInfo(form.status, form.type).color }}>
                {statusKeys.map((k) => (
                  <option key={k} value={k}>{statusInfo(k, form.type).label}</option>
                ))}
              </select>
            </div>
            <div style={{ flex:1 }}>
              <label style={lbl}>{form.type === "bug" ? "SEVERITY" : "PRIORITY"}</label>
              <select value={form.priority} onChange={f("priority")} style={{ ...inp(), color: PRIORITY[form.priority].color }}>
                {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label style={lbl}>DESCRIPTION</label>
            <textarea value={form.description} onChange={f("description")} placeholder="What does this flow cover or test?" rows={2}
              style={{ ...inp(), resize:"vertical", lineHeight:1.6 }} />
          </div>

          <div>
            <label style={lbl}>TAGS</label>
            <input value={form.tags} onChange={f("tags")} placeholder="auth, api, regression…" style={inp()} />
          </div>

          <div>
            <label style={lbl}>INITIAL NOTES</label>
            <textarea value={form.notes} onChange={f("notes")}
              placeholder={"1. Step one\n2. Step two\n\nAdd observations, edge cases…"}
              rows={4} style={{ ...inp(), resize:"vertical", fontFamily:"ui-monospace,monospace", lineHeight:1.7, fontSize:11 }} />
          </div>

          <div style={{ display:"flex", gap:8, marginTop:4 }}>
            <button onClick={onClose} className="gh"
              style={{ flex:1, padding:"9px", background:C.surfaceEl, border:`1px solid ${C.border}`, borderRadius:8, color:C.muted, fontSize:12, cursor:"pointer" }}>Cancel</button>
            <button onClick={submit}
              style={{ flex:2, padding:"9px", background:form.title.trim()?C.accent:"#2a2a2a", border:"none", borderRadius:8, color:form.title.trim()?"#000":C.dim, fontSize:13, fontWeight:700, cursor:"pointer", transition:"background .15s,color .15s", letterSpacing:"-0.01em" }}>
              Add flow ↵
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
