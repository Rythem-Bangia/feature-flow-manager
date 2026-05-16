import { useEffect, useRef, useState } from "react";
import { C, inp } from "../theme.js";

// Tiny inline-editable text field used for the workspace name + subtitle.
// Click to edit, Enter/blur commits, Escape reverts.
function EditableText({ value, placeholder, onCommit, style, className, prefix }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || "");
  const ref = useRef(null);

  useEffect(() => { setDraft(value || ""); }, [value]);
  useEffect(() => { if (editing) ref.current?.select(); }, [editing]);

  const commit = () => {
    const next = draft.trim();
    setEditing(false);
    if (next !== (value || "").trim()) onCommit(next);
  };
  const cancel = () => { setDraft(value || ""); setEditing(false); };

  if (editing) {
    return (
      <input
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          if (e.key === "Escape") { e.preventDefault(); cancel(); }
        }}
        placeholder={placeholder}
        style={{ ...inp({ padding: "2px 6px", fontSize: style?.fontSize || 13 }), width: Math.max(80, draft.length * 8 + 24), ...style }}
      />
    );
  }

  return (
    <span
      onClick={() => setEditing(true)}
      title="Click to edit"
      className={className}
      style={{
        cursor: "pointer",
        padding: "2px 6px",
        marginLeft: -6,
        borderRadius: 4,
        transition: "background .15s",
        ...style,
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = C.surfaceEl; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      {prefix}{value || <span style={{ color: C.dim, fontStyle: "italic" }}>{placeholder}</span>}
    </span>
  );
}

export function Topbar({
  search, onSearch,
  view, onView,
  onRecord, onAdd,
  recording, backendOk,
  workspaceName, workspaceSubtitle,
  onWorkspaceNameChange, onWorkspaceSubtitleChange,
  searchInputRef,
  rightSlot,
}) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 16px", borderBottom:`1px solid ${C.border}`, flexShrink:0 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginRight:4 }}>
        <div style={{ width:22, height:22, borderRadius:6, background:C.accentGlow, border:`1px solid rgba(245,158,11,0.25)`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <div style={{ width:8, height:8, borderRadius:2, background:C.accent }} />
        </div>
        <EditableText
          value={workspaceName}
          placeholder="Workspace name"
          onCommit={onWorkspaceNameChange}
          style={{ fontWeight:700, fontSize:13, letterSpacing:"-0.02em", color:C.text }} />
        <EditableText
          value={workspaceSubtitle}
          placeholder="project-name"
          onCommit={onWorkspaceSubtitleChange}
          prefix="/ "
          style={{ fontSize:10, color:C.dim, fontFamily:"ui-monospace,monospace" }} />
        <span title={backendOk ? "Backend connected" : "Backend offline"}
          style={{ width:7, height:7, borderRadius:"50%", background: backendOk ? "#4ADE80" : C.danger, boxShadow: backendOk ? "0 0 6px rgba(74,222,128,0.6)" : "none", flexShrink:0 }} />
      </div>
      <div style={{ position:"relative", flex:1 }}>
        <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:C.dim, fontSize:14, pointerEvents:"none" }}>⌕</span>
        <input ref={searchInputRef} value={search} onChange={(e) => onSearch(e.target.value)}
          placeholder="Search flows…   ( /  to focus )"
          style={{ ...inp(), padding:"6px 10px 6px 28px", fontSize:12 }} />
      </div>
      <div style={{ display:"flex", background:C.surface, border:`1px solid ${C.border}`, borderRadius:8, overflow:"hidden", flexShrink:0 }}>
        {[["dashboard", "◫ Dashboard"], ["board", "⊞ Board"], ["list", "≡ List"]].map(([v, l]) => (
          <button key={v} onClick={() => onView(v)} title={`Switch to ${l.split(" ")[1]} view`}
            style={{ padding:"5px 12px", fontSize:11, fontWeight:500, background: view === v ? C.surfaceEl : "transparent", border:"none", color: view === v ? C.text : C.muted, cursor:"pointer", transition:"all .15s" }}>{l}</button>
        ))}
      </div>
      <button data-no-record onClick={onRecord} disabled={recording}
        title="Record a new flow ( r )"
        style={{ padding:"6px 12px", fontSize:12, fontWeight:700, background: recording ? C.surfaceEl : "rgba(248,113,113,0.10)", color: recording ? C.dim : C.danger, border:`1px solid ${recording ? C.border : "rgba(248,113,113,0.28)"}`, borderRadius:8, cursor: recording ? "not-allowed" : "pointer", display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
        <span style={{ width:7, height:7, borderRadius:"50%", background: recording ? C.dim : C.danger, display:"inline-block" }} />
        Record
      </button>
      <button onClick={onAdd} title="New flow ( n )"
        style={{ padding:"6px 14px", fontSize:12, fontWeight:700, background:C.accent, color:"#000", border:"none", borderRadius:8, cursor:"pointer", display:"flex", alignItems:"center", gap:5, flexShrink:0, letterSpacing:"-0.01em" }}>
        <span style={{ fontSize:17, lineHeight:1, marginTop:-1 }}>+</span> New
      </button>
      {rightSlot}
    </div>
  );
}
