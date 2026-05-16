import { C } from "../theme.js";

const shimmerCSS = `
@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
.shim {
  background: linear-gradient(90deg, ${C.surface} 0%, ${C.surfaceEl} 50%, ${C.surface} 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s ease infinite;
  border-radius: 6px;
}
`;

let mounted = false;
function ensureCSS() {
  if (mounted || typeof document === "undefined") return;
  mounted = true;
  const s = document.createElement("style");
  s.textContent = shimmerCSS;
  document.head.appendChild(s);
}

function Block({ w, h, mb = 0, style }) {
  ensureCSS();
  return <div className="shim" style={{ width: w, height: h, marginBottom: mb, ...style }} />;
}

export function SkeletonBoard() {
  ensureCSS();
  return (
    <div style={{ display: "flex", gap: 10 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ flex: "0 0 175px", display: "flex", flexDirection: "column", gap: 8 }}>
          <Block w="60%" h={10} mb={6} />
          {[0, 1, 2].map((j) => (
            <div key={j} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 11px", display: "flex", flexDirection: "column", gap: 6 }}>
              <Block w="40%" h={8} />
              <Block w="90%" h={11} />
              <Block w="70%" h={9} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonList() {
  ensureCSS();
  return (
    <div style={{ maxWidth: 720, display: "flex", flexDirection: "column", gap: 6 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10 }}>
          <Block w={50} h={14} />
          <Block w="35%" h={11} />
          <div style={{ flex: 1 }} />
          <Block w={40} h={9} />
        </div>
      ))}
    </div>
  );
}
