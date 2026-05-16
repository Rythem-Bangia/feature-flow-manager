import { useEffect, useRef, useState } from "react";
import { C } from "../theme.js";

// A small dropdown anchored to a "•••" button, hosting workspace actions:
// JSON export, CSV import, help, etc. Closes on outside click / Escape.
export function WorkspaceMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button data-no-record onClick={() => setOpen((v) => !v)} title="Workspace actions"
        style={{ padding: "6px 10px", fontSize: 13, fontWeight: 700, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, cursor: "pointer", lineHeight: 1 }}>
        ⋯
      </button>
      {open && (
        <div data-no-record
          style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, minWidth: 220, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 12px 32px rgba(0,0,0,0.5)", padding: 4, zIndex: 30, animation: "fadeUp .15s" }}>
          {items.map((it, i) => (
            it.separator ? (
              <div key={`sep-${i}`} style={{ height: 1, background: C.border, margin: "4px 6px" }} />
            ) : (
              <button key={it.label} onClick={() => { setOpen(false); it.onClick(); }} disabled={it.disabled}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", padding: "8px 10px", background: "transparent", border: "none", color: it.disabled ? C.dim : C.text, fontSize: 12, cursor: it.disabled ? "not-allowed" : "pointer", borderRadius: 6 }}
                onMouseEnter={(e) => { if (!it.disabled) e.currentTarget.style.background = C.surfaceEl; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                <span style={{ color: it.accent || C.muted, width: 14, textAlign: "center", flexShrink: 0 }}>{it.icon || "·"}</span>
                <span style={{ flex: 1 }}>{it.label}</span>
                {it.shortcut && (
                  <span style={{ fontSize: 10, fontFamily: "ui-monospace,monospace", color: C.dim, border: `1px solid ${C.border}`, borderRadius: 4, padding: "1px 5px" }}>{it.shortcut}</span>
                )}
              </button>
            )
          ))}
        </div>
      )}
    </div>
  );
}
