import { useState } from "react";
import { C, statusInfo } from "../theme.js";
import { FlowCard } from "./FlowCard.jsx";

const DND_MIME = "application/x-flow-id";

export function KanbanCol({
  sk, type, cards,
  selectedId, onCardClick, onStatusChange,
  draggingId, onDragStart, onDragEnd, onDrop,
}) {
  const sv = statusInfo(sk, type);
  const [hover, setHover] = useState(false);

  // The "drag-over" target opts in to a drop by calling preventDefault on
  // dragover; otherwise the browser will refuse the drop. We use a custom
  // mime type so we don't conflict with text drags from outside the app.
  const handleDragOver = (e) => {
    if (!e.dataTransfer) return;
    if (e.dataTransfer.types.includes(DND_MIME) || draggingId) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (!hover) setHover(true);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setHover(false);
    const id = e.dataTransfer.getData(DND_MIME) || draggingId;
    if (id) onDrop?.(id, sk);
  };

  return (
    <div style={{ flex:"0 0 175px", display:"flex", flexDirection:"column" }}
      onDragOver={handleDragOver}
      onDragLeave={() => setHover(false)}
      onDrop={handleDrop}>
      <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 2px 10px" }}>
        <div style={{ width:7, height:7, borderRadius:"50%", background:sv.color }} />
        <span style={{ fontSize:10, fontWeight:700, letterSpacing:"0.07em", color:C.muted, textTransform:"uppercase" }}>{sv.label}</span>
        <span style={{ marginLeft:"auto", fontSize:10, color:C.dim, background:C.surface, border:`1px solid ${C.border}`, borderRadius:10, padding:"1px 6px", fontFamily:"ui-monospace,monospace" }}>{cards.length}</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:7, padding:4, borderRadius:8, background: hover ? "rgba(245,158,11,0.06)" : "transparent", border: hover ? `1px dashed ${C.accent}88` : "1px dashed transparent", transition: "background .15s, border-color .15s", minHeight: 80 }}>
        {cards.map((f, i) => (
          <FlowCard key={f.id} flow={f} selected={selectedId === f.id}
            onClick={() => onCardClick(f.id)}
            onStatusChange={(s) => onStatusChange(f.id, s)}
            onDragStart={(e) => {
              if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData(DND_MIME, f.id);
              }
              onDragStart?.(f.id);
            }}
            onDragEnd={onDragEnd}
            dragging={draggingId === f.id}
            delay={i * 35} />
        ))}
        {cards.length === 0 && (
          <div style={{ border:`1px dashed ${C.border}`, borderRadius:10, height:60, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color:C.dim }}>
            {hover ? "drop here" : "empty"}
          </div>
        )}
      </div>
    </div>
  );
}
