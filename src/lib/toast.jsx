import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { C } from "../theme.js";

const ToastCtx = createContext({ push: () => {} });

const VARIANTS = {
  info:    { color: "#60A5FA", icon: "ⓘ", bg: "rgba(96,165,250,0.14)",  border: "rgba(96,165,250,0.32)"  },
  success: { color: "#4ADE80", icon: "✓", bg: "rgba(74,222,128,0.12)",  border: "rgba(74,222,128,0.32)"  },
  error:   { color: "#F87171", icon: "!", bg: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.32)" },
};

let toastSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const handle = timersRef.current.get(id);
    if (handle) { clearTimeout(handle); timersRef.current.delete(id); }
  }, []);

  const push = useCallback((message, opts = {}) => {
    const id = ++toastSeq;
    const variant = VARIANTS[opts.variant] ? opts.variant : "info";
    const duration = opts.duration ?? (variant === "error" ? 6000 : 3200);
    setToasts((prev) => [...prev, { id, message, variant }]);
    if (duration > 0) {
      const handle = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, handle);
    }
    return id;
  }, [dismiss]);

  useEffect(() => () => {
    for (const handle of timersRef.current.values()) clearTimeout(handle);
  }, []);

  return (
    <ToastCtx.Provider value={{ push, dismiss }}>
      {children}
      <div data-no-record
        style={{ position:"fixed", bottom:16, right:16, display:"flex", flexDirection:"column", gap:8, zIndex:80, maxWidth:360, pointerEvents:"none" }}>
        {toasts.map((t) => {
          const v = VARIANTS[t.variant];
          return (
            <div key={t.id}
              style={{
                pointerEvents:"auto",
                display:"flex", alignItems:"flex-start", gap:10,
                background: C.surface, color: C.text,
                border: `1px solid ${v.border}`,
                borderLeft: `3px solid ${v.color}`,
                borderRadius: 8,
                padding: "10px 12px",
                boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                fontSize: 12,
                animation: "fadeUp .2s ease",
                minWidth: 220,
              }}>
              <span style={{ color: v.color, fontWeight: 700, lineHeight: 1.2, fontSize: 14, flexShrink:0 }}>{v.icon}</span>
              <span style={{ flex: 1, lineHeight: 1.5 }}>{t.message}</span>
              <button onClick={() => dismiss(t.id)} title="Dismiss"
                style={{ background:"none", border:"none", color:C.dim, cursor:"pointer", fontSize:14, lineHeight:1, padding:"0 2px" }}>×</button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
