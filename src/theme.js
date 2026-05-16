export const C = {
  bg: "#0B0B0B",
  surface: "#141414",
  surfaceEl: "#1C1C1C",
  hover: "#222222",
  border: "#252525",
  borderBright: "#333333",
  accent: "#F59E0B",
  accentGlow: "rgba(245,158,11,0.12)",
  text: "#EEEDE8",
  muted: "#888888",
  dim: "#444444",
  danger: "#F87171",
};

export const STATUS = {
  idea:        { label: "Idea",        color: "#A78BFA", bg: "rgba(167,139,250,0.10)" },
  in_progress: { label: "In Progress", color: "#FCD34D", bg: "rgba(252,211,77,0.10)"  },
  testing:     { label: "Testing",     color: "#60A5FA", bg: "rgba(96,165,250,0.10)"  },
  blocked:     { label: "Blocked",     color: "#F87171", bg: "rgba(248,113,113,0.10)" },
  done:        { label: "Done",        color: "#4ADE80", bg: "rgba(74,222,128,0.10)"  },
};

// Bug-flow statuses mirror the bug-tracker dropdown the team uses. The
// labels are deliberately kept verbatim (e.g. "Need to be discuss",
// "duplicate") to match the source spreadsheet exactly.
export const BUG_STATUS = {
  close:           { label: "Close",                  color: "#4ADE80", bg: "rgba(74,222,128,0.10)"   },
  reopen:          { label: "Reopen",                 color: "#F87171", bg: "rgba(248,113,113,0.10)"  },
  todo:            { label: "To do",                  color: "#A78BFA", bg: "rgba(167,139,250,0.10)"  },
  in_test:         { label: "In test",                color: "#60A5FA", bg: "rgba(96,165,250,0.10)"   },
  in_dev:          { label: "In dev",                 color: "#FCD34D", bg: "rgba(252,211,77,0.10)"   },
  hold:            { label: "Hold",                   color: "#F87171", bg: "rgba(248,113,113,0.10)"  },
  need_discuss:    { label: "Need to be discuss",     color: "#F59E0B", bg: "rgba(245,158,11,0.10)"   },
  invalid:         { label: "Invalid",                color: "#888888", bg: "rgba(136,136,136,0.10)"  },
  preprod:         { label: "Preprod",                color: "#60A5FA", bg: "rgba(96,165,250,0.10)"   },
  dev_done:        { label: "Dev done",               color: "#34D399", bg: "rgba(52,211,153,0.10)"   },
  not_replicable:  { label: "Not able to replicate",  color: "#888888", bg: "rgba(136,136,136,0.10)"  },
  duplicate:       { label: "duplicate",              color: "#888888", bg: "rgba(136,136,136,0.10)"  },
  need_check_prod: { label: "Need to check on prod",  color: "#F59E0B", bg: "rgba(245,158,11,0.10)"   },
  prod_bug:        { label: "Prod Bug",               color: "#F87171", bg: "rgba(248,113,113,0.10)"  },
  dev_one:         { label: "Dev one",                color: "#FCD34D", bg: "rgba(252,211,77,0.10)"   },
  be_issue:        { label: "BE Issue",               color: "#F87171", bg: "rgba(248,113,113,0.10)"  },
};

export const PRIORITY = {
  low:    { label: "Low",    color: "#4ADE80" },
  medium: { label: "Medium", color: "#FCD34D" },
  high:   { label: "High",   color: "#F87171" },
};

// What kind of flow is this? Feature work, a bug report, or a test plan.
// Each type renders with a distinct dot color and short label.
export const FLOW_TYPES = {
  feature: { label: "Feature", short: "FEAT", color: "#60A5FA", bg: "rgba(96,165,250,0.10)" },
  bug:     { label: "Bug",     short: "BUG",  color: "#F87171", bg: "rgba(248,113,113,0.10)" },
  test:    { label: "Test",    short: "TEST", color: "#A78BFA", bg: "rgba(167,139,250,0.10)" },
};

export const TYPE_KEYS = Object.keys(FLOW_TYPES);

// How feature / bug / test flows relate in the "Related" panel. Each section
// lists links of the given types and offers a picker filtered to those types.
export const LINK_SECTIONS = {
  feature: [
    { label: "Bugs for this feature", types: ["bug"] },
    { label: "Test cases", types: ["test"] },
  ],
  bug: [
    { label: "Parent feature", types: ["feature"] },
    { label: "Test cases", types: ["test"] },
  ],
  test: [
    { label: "Covers feature", types: ["feature"] },
    { label: "Validates bugs", types: ["bug"] },
  ],
};

export const STATUS_KEYS = Object.keys(STATUS);
export const BUG_STATUS_KEYS = Object.keys(BUG_STATUS);

// Type-aware status helpers. Bugs get the long bug-tracker list; everything
// else uses the short feature/test list. `statusInfo` falls back across both
// maps so legacy/unknown values still render with a placeholder badge.
export function statusMapFor(type) {
  return type === "bug" ? BUG_STATUS : STATUS;
}

export function statusKeysFor(type) {
  return type === "bug" ? BUG_STATUS_KEYS : STATUS_KEYS;
}

export function statusInfo(status, type) {
  const map = statusMapFor(type);
  return (
    map[status]
    || STATUS[status]
    || BUG_STATUS[status]
    || { label: status || "—", color: "#888888", bg: "rgba(136,136,136,0.10)" }
  );
}

export function defaultStatusFor(type) {
  return type === "bug" ? "todo" : "idea";
}

export const DEFAULT_WORKSPACE = {
  workspaceName: "Flow Space",
  workspaceSubtitle: "feature-test",
};

export const MAX_RECORDINGS_PER_FLOW = 2;

// Bitrate presets (bits per second) for MediaRecorder. Lower = smaller files
// at the cost of some visual fidelity. "Balanced" is the default — fine for
// UI walkthroughs while staying well under 10 MB / minute.
export const QUALITY_PRESETS = {
  small:    { label: "Compact",   videoBps:  500_000, audioBps: 32_000, perMin: "~3.5 MB/min" },
  balanced: { label: "Balanced",  videoBps: 1_000_000, audioBps: 64_000, perMin: "~7 MB/min" },
  hd:       { label: "High",      videoBps: 2_500_000, audioBps: 96_000, perMin: "~18 MB/min" },
};

export const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
::-webkit-scrollbar { width: 3px; height: 3px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 2px; }
textarea, input, select { font-family: inherit; }
@keyframes fadeUp  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
@keyframes slideIn { from { opacity:0; transform:translateX(18px); } to { opacity:1; transform:translateX(0); } }
@keyframes blink   { 0%,100% { opacity:1; } 50% { opacity:0.25; } }
.fc { transition: transform .15s ease, border-color .15s ease, background .15s ease; cursor:pointer; }
.fc:hover { transform: translateY(-2px); }
.sp { transition: background .15s; cursor:pointer; }
.sp:hover { background: #1a1a1a !important; }
.gh { transition: background .15s, color .15s; }
.gh:hover { background: #1c1c1c !important; }
.qc:focus-within { border-color: rgba(245,158,11,0.4) !important; box-shadow: 0 0 0 3px rgba(245,158,11,0.06); }
select option { background: #1c1c1c; color: #eee; }
`;

export const lbl = {
  display: "block",
  fontSize: 9,
  letterSpacing: "0.09em",
  color: C.dim,
  marginBottom: 5,
  fontWeight: 700,
};

export const inp = (extra = {}) => ({
  width: "100%",
  background: C.surfaceEl,
  border: `1px solid ${C.border}`,
  borderRadius: 8,
  padding: "8px 10px",
  fontSize: 12,
  color: C.text,
  outline: "none",
  boxSizing: "border-box",
  ...extra,
});
