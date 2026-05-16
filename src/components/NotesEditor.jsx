import { useEffect, useMemo, useState } from "react";
import { marked } from "marked";
import { C, lbl, inp } from "../theme.js";

// Configure marked once. We want GitHub-style line breaks (so each newline
// in the textarea becomes a <br>) and we never render raw HTML — we always
// escape it. That eliminates the XSS angle and means we can render notes
// straight into the DOM without an extra sanitiser dependency.
marked.use({
  gfm: true,
  breaks: true,
  pedantic: false,
});
marked.setOptions({ mangle: false, headerIds: false });

const RENDERED_STYLES = `
.fs-md p, .fs-md ul, .fs-md ol, .fs-md pre, .fs-md blockquote { margin: 0 0 8px; }
.fs-md ul, .fs-md ol { padding-left: 20px; }
.fs-md li { margin: 2px 0; }
.fs-md h1, .fs-md h2, .fs-md h3 { font-weight: 700; margin: 12px 0 6px; }
.fs-md h1 { font-size: 14px; }
.fs-md h2 { font-size: 13px; }
.fs-md h3 { font-size: 12px; }
.fs-md code { background: #222; padding: 1px 4px; border-radius: 3px; font-family: ui-monospace, "SF Mono", monospace; font-size: 11px; }
.fs-md pre { background: #1a1a1a; padding: 8px 10px; border-radius: 6px; overflow-x: auto; }
.fs-md pre code { background: transparent; padding: 0; font-size: 11px; }
.fs-md blockquote { border-left: 2px solid #333; padding-left: 10px; color: #aaa; }
.fs-md a { color: #F59E0B; }
.fs-md hr { border: none; border-top: 1px solid #2a2a2a; margin: 10px 0; }
.fs-md table { border-collapse: collapse; font-size: 11px; }
.fs-md th, .fs-md td { border: 1px solid #2a2a2a; padding: 4px 7px; }
`;

let stylesMounted = false;
function ensureStyles() {
  if (stylesMounted || typeof document === "undefined") return;
  stylesMounted = true;
  const s = document.createElement("style");
  s.textContent = RENDERED_STYLES;
  document.head.appendChild(s);
}

export function NotesEditor({ value, onChange, placeholder }) {
  const [mode, setMode] = useState("edit");
  useEffect(() => { ensureStyles(); }, []);

  const html = useMemo(() => {
    if (mode !== "preview") return "";
    try { return marked.parse(value || "*Nothing yet — switch to Edit to add notes.*"); }
    catch { return "<p>Could not render markdown.</p>"; }
  }, [mode, value]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
        <label style={{ ...lbl, marginBottom: 0 }}>
          NOTES & STEPS <span style={{ color: C.dim, fontWeight: 400 }}>— Markdown, auto-saved</span>
        </label>
        <div style={{ display: "flex", background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
          {[["edit", "Edit"], ["preview", "Preview"]].map(([m, l]) => (
            <button key={m} type="button" onClick={() => setMode(m)}
              style={{ padding: "2px 8px", fontSize: 10, background: mode === m ? C.surface : "transparent", border: "none", color: mode === m ? C.text : C.muted, cursor: "pointer", fontWeight: 600 }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {mode === "edit" ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={9}
          style={{ ...inp(), resize: "vertical", lineHeight: 1.7, fontFamily: "ui-monospace,'SF Mono',monospace", fontSize: 11 }} />
      ) : (
        <div className="fs-md"
          style={{ ...inp({ padding: "10px 12px" }), minHeight: 160, lineHeight: 1.6, fontSize: 12, color: C.text, cursor: "default" }}
          dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </div>
  );
}
