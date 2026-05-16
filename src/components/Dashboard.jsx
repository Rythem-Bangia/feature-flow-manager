import { useMemo } from "react";
import { C, STATUS, STATUS_KEYS, BUG_STATUS, BUG_STATUS_KEYS, FLOW_TYPES, TYPE_KEYS, PRIORITY, statusInfo } from "../theme.js";
import { fmtBytes, fmtClock, timeAgo } from "../lib/format.js";

const STALE_DAYS = 7;
const dayMs = 86400000;

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ flex: "1 1 140px", minWidth: 130, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ fontSize: 9, letterSpacing: "0.09em", color: C.dim, fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: accent || C.text, letterSpacing: "-0.02em", fontFamily: "ui-monospace,'SF Mono',monospace" }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: C.muted }}>{sub}</div>}
    </div>
  );
}

function BarRow({ label, value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}>
      <span style={{ fontSize: 11, color: C.text, width: 90, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 6, background: C.surfaceEl, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, transition: "width .4s ease" }} />
      </div>
      <span style={{ fontSize: 10, fontFamily: "ui-monospace,monospace", color: C.muted, width: 50, textAlign: "right", flexShrink: 0 }}>
        {value}<span style={{ color: C.dim }}> · {pct}%</span>
      </span>
    </div>
  );
}

function Panel({ title, right, children }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", color: C.muted, textTransform: "uppercase" }}>{title}</div>
        {right}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function Dashboard({ flows, onOpenFlow, onJumpToList, workspaceName }) {
  const stats = useMemo(() => {
    const total = flows.length;
    // "Done" or "Close" both count as closed when measuring open work.
    const isClosed = (f) => f.status === "done" || f.status === "close";
    const open = flows.filter((f) => !isClosed(f)).length;

    const byFeatureStatus = Object.fromEntries(STATUS_KEYS.map((k) => [k, 0]));
    const byBugStatus     = Object.fromEntries(BUG_STATUS_KEYS.map((k) => [k, 0]));
    const byType   = Object.fromEntries(TYPE_KEYS.map((k) => [k, 0]));
    const byPrio   = { low: 0, medium: 0, high: 0 };
    const tagCounts = new Map();
    let recordings = 0, totalDuration = 0, totalSize = 0, totalOriginal = 0;
    let openBugsHigh = 0;
    let openBugs = 0;
    const stale = [];

    for (const f of flows) {
      const t = TYPE_KEYS.includes(f.type) ? f.type : "feature";
      byType[t]++;
      if (t === "bug") {
        if (BUG_STATUS_KEYS.includes(f.status)) byBugStatus[f.status]++;
        if (!isClosed(f)) openBugs++;
        if (!isClosed(f) && f.priority === "high") openBugsHigh++;
      } else if (STATUS_KEYS.includes(f.status)) {
        byFeatureStatus[f.status]++;
      }
      byPrio[f.priority || "medium"]++;
      for (const tag of f.tags || []) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      for (const r of f.recordings || []) {
        recordings++;
        totalDuration += r.durationMs || 0;
        totalSize     += r.sizeBytes || 0;
        totalOriginal += r.originalSizeBytes || r.sizeBytes || 0;
      }
      const isStale =
        (f.status === "in_progress" || f.status === "in_dev" || f.status === "in_test")
        && Date.now() - (f.updatedAt || f.createdAt) > STALE_DAYS * dayMs;
      if (isStale) stale.push(f);
    }

    const recent = [...flows].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 6);
    const topTags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
    const savedPct = totalOriginal > 0 && totalOriginal > totalSize
      ? Math.round((1 - totalSize / totalOriginal) * 100)
      : 0;

    return {
      total, open, byFeatureStatus, byBugStatus, byType, byPrio, recent, topTags,
      recordings, totalDuration, totalSize, savedPct,
      openBugs, openBugsHigh, stale,
    };
  }, [flows]);

  if (flows.length === 0) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320, color: C.muted, fontSize: 13, textAlign: "center", lineHeight: 1.7 }}>
        <div>
          Your dashboard will light up here once you add your first flow.<br/>
          <span style={{ fontSize: 11, color: C.dim }}>Use the quick-capture bar above or press <kbd style={kbd}>n</kbd> for a new flow.</span>
        </div>
      </div>
    );
  }

  const featureBarTotal = Math.max(1, ...STATUS_KEYS.map((k) => stats.byFeatureStatus[k]));
  const bugBarTotal     = Math.max(1, ...BUG_STATUS_KEYS.map((k) => stats.byBugStatus[k]));
  const typeBarTotal    = Math.max(1, ...TYPE_KEYS.map((k) => stats.byType[k]));
  const prioBarTotal    = Math.max(1, stats.byPrio.low + stats.byPrio.medium + stats.byPrio.high);
  const hasBugs    = stats.byType.bug > 0;
  const hasNonBugs = stats.byType.feature + stats.byType.test > 0;
  // Trim the bug breakdown to statuses that actually have flows, so we
  // don't show 16 empty rows just because the schema supports them.
  const liveBugStatuses = BUG_STATUS_KEYS.filter((k) => stats.byBugStatus[k] > 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 1100, margin: "0 auto", animation: "fadeUp .3s" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em", color: C.text }}>
          {workspaceName || "Workspace"} dashboard
        </h2>
        <span style={{ fontSize: 11, color: C.dim }}>
          {stats.total} flow{stats.total === 1 ? "" : "s"} · {stats.recordings} recording{stats.recordings === 1 ? "" : "s"}
        </span>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <StatCard label="TOTAL FLOWS" value={stats.total} sub={`${stats.open} open · ${stats.total - stats.open} closed`} />
        <StatCard label="OPEN BUGS" value={stats.openBugs}
          accent={C.danger}
          sub={stats.openBugsHigh > 0 ? `${stats.openBugsHigh} high severity` : (stats.byType.bug ? "no high-severity" : "no bugs logged")} />
        <StatCard label="ACTIVE WORK"
          value={(stats.byFeatureStatus.in_progress || 0) + (stats.byBugStatus.in_dev || 0) + (stats.byBugStatus.in_test || 0)}
          accent={STATUS.in_progress.color}
          sub={stats.stale.length > 0 ? `${stats.stale.length} stale (>${STALE_DAYS}d)` : "fresh"} />
        <StatCard label="RECORDINGS" value={stats.recordings}
          accent={C.danger}
          sub={`${fmtClock(stats.totalDuration)} total length`} />
        <StatCard label="STORAGE" value={fmtBytes(stats.totalSize)}
          sub={stats.savedPct > 0 ? `~${stats.savedPct}% saved by compression` : "across all takes"} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: hasBugs && hasNonBugs ? "1fr 1fr 1fr" : "1fr 1fr", gap: 14 }}>
        {hasNonBugs && (
          <Panel title="Feature / test status">
            {STATUS_KEYS.map((k) => (
              <BarRow key={k} label={STATUS[k].label} value={stats.byFeatureStatus[k] || 0} total={featureBarTotal} color={STATUS[k].color} />
            ))}
          </Panel>
        )}

        {hasBugs && (
          <Panel title={`Bug status (${stats.byType.bug})`}>
            {liveBugStatuses.length === 0 && (
              <div style={{ fontSize: 11, color: C.dim, fontStyle: "italic" }}>Bugs exist but none are assigned a tracked status yet.</div>
            )}
            {liveBugStatuses.map((k) => (
              <BarRow key={k} label={BUG_STATUS[k].label} value={stats.byBugStatus[k] || 0} total={bugBarTotal} color={BUG_STATUS[k].color} />
            ))}
          </Panel>
        )}

        <Panel title="Type & priority">
          {TYPE_KEYS.map((k) => (
            <BarRow key={k} label={FLOW_TYPES[k].label} value={stats.byType[k] || 0} total={typeBarTotal} color={FLOW_TYPES[k].color} />
          ))}
          <div style={{ height: 12 }} />
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", color: C.dim, marginBottom: 4 }}>
            {hasBugs ? "PRIORITY / SEVERITY" : "PRIORITY"}
          </div>
          {(["high", "medium", "low"]).map((k) => (
            <BarRow key={k} label={PRIORITY[k].label} value={stats.byPrio[k] || 0} total={prioBarTotal} color={PRIORITY[k].color} />
          ))}
        </Panel>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 }}>
        <Panel title="Recent flows"
          right={<button onClick={onJumpToList} className="gh"
            style={{ fontSize: 10, padding: "3px 9px", borderRadius: 14, background: C.surfaceEl, border: `1px solid ${C.border}`, color: C.muted, cursor: "pointer" }}>View all →</button>}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {stats.recent.map((f) => {
              const t = FLOW_TYPES[f.type] || FLOW_TYPES.feature;
              const s = statusInfo(f.status, f.type);
              return (
                <button key={f.id} onClick={() => onOpenFlow(f.id)} className="sp"
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 4px", background: "transparent", border: "none", borderBottom: `1px solid ${C.border}`, cursor: "pointer", textAlign: "left" }}>
                  <span style={{ fontSize: 8, color: t.color, background: t.bg, padding: "1px 6px", borderRadius: 3, fontWeight: 700, letterSpacing: "0.04em", flexShrink: 0 }}>{t.short}</span>
                  <span style={{ fontSize: 12, color: C.text, fontWeight: 500, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontStyle: f.title ? "normal" : "italic" }}>
                    {f.title || "Untitled"}
                  </span>
                  {f.recordings?.length > 0 && (
                    <span style={{ fontSize: 9, color: C.danger, flexShrink: 0 }}>⏺ {f.recordings.length}</span>
                  )}
                  <span style={{ fontSize: 9, padding: "1px 7px", borderRadius: 20, background: s.bg, color: s.color, border: `1px solid ${s.color}33`, flexShrink: 0 }}>{s.label}</span>
                  <span style={{ fontSize: 10, color: C.dim, fontFamily: "ui-monospace,monospace", width: 40, textAlign: "right", flexShrink: 0 }}>{timeAgo(f.createdAt)}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Top tags">
          {stats.topTags.length === 0 && (
            <div style={{ fontSize: 11, color: C.dim, fontStyle: "italic" }}>No tags yet. Add comma-separated tags in the detail panel to group flows.</div>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {stats.topTags.map(([tag, n]) => (
              <span key={tag} style={{ fontSize: 10, padding: "3px 8px", borderRadius: 20, background: C.surfaceEl, color: C.muted, border: `1px solid ${C.border}`, display: "inline-flex", alignItems: "center", gap: 6 }}>
                {tag}
                <span style={{ color: C.text, fontFamily: "ui-monospace,monospace", fontWeight: 700 }}>{n}</span>
              </span>
            ))}
          </div>
        </Panel>
      </div>

      {stats.stale.length > 0 && (
        <Panel title={`Stale in-progress flows (no update in >${STALE_DAYS} days)`}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {stats.stale.slice(0, 6).map((f) => (
              <button key={f.id} onClick={() => onOpenFlow(f.id)} className="sp"
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 4px", background: "transparent", border: "none", borderBottom: `1px solid ${C.border}`, cursor: "pointer", textAlign: "left" }}>
                <span style={{ fontSize: 12, color: C.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {f.title || "Untitled"}
                </span>
                <span style={{ fontSize: 10, color: C.muted }}>last touched {timeAgo(f.updatedAt || f.createdAt)}</span>
              </button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

const kbd = {
  display: "inline-block",
  padding: "0 5px",
  border: `1px solid ${C.border}`,
  borderRadius: 4,
  background: C.surfaceEl,
  fontFamily: "ui-monospace,monospace",
  fontSize: 10,
  color: C.text,
};
