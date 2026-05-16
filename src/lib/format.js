export function timeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d === 0) return "today";
  if (d === 1) return "1d";
  return d + "d";
}

export function fmtClock(ms) {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export function fmtBytes(n) {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(n) / Math.log(1024));
  return `${(n / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${u[i]}`;
}

export function describeEl(el) {
  if (!el) return "element";
  const aria = el.getAttribute?.("aria-label");
  if (aria) return aria.trim().slice(0, 60);
  const ph = el.getAttribute?.("placeholder");
  const title = el.getAttribute?.("title");
  const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ");
  if (text && text.length <= 60) return text;
  if (ph) return `${el.tagName.toLowerCase()} "${ph}"`;
  if (title) return `${el.tagName.toLowerCase()} "${title}"`;
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") {
    const name = el.getAttribute("name") || el.getAttribute("type") || "field";
    return `${el.tagName.toLowerCase()}[${name}]`;
  }
  return el.tagName?.toLowerCase() || "element";
}

export function formatStepsBlock(steps, durationMs, label) {
  const title = label ? `Recording "${label}"` : "Recording";
  const header = `— ${title} ${new Date().toLocaleString()} (${fmtClock(durationMs)}, ${steps.length} step${steps.length === 1 ? "" : "s"})`;
  const lines = steps.map((s, i) => `${i + 1}. [${fmtClock(s.at)}] ${s.label}`);
  return [header, ...lines, ""].join("\n");
}
