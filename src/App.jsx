import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { C, CSS, FLOW_TYPES, TYPE_KEYS, MAX_RECORDINGS_PER_FLOW, DEFAULT_WORKSPACE, statusInfo, statusKeysFor, defaultStatusFor } from "./theme.js";
import { api } from "./api.js";
import { useFlowRecorder } from "./lib/recorder.js";
import { formatStepsBlock } from "./lib/format.js";
import { extractPoster } from "./lib/poster.js";
import { useToast } from "./lib/toast.jsx";
import { useUrlState } from "./lib/urlState.js";
import { buildExport, downloadJson, parseBugsCsv } from "./lib/exportImport.js";
import { Topbar } from "./components/Topbar.jsx";
import { RecBanner } from "./components/RecBanner.jsx";
import { Pill } from "./components/Pill.jsx";
import { KanbanCol } from "./components/KanbanCol.jsx";
import { ListRow } from "./components/ListRow.jsx";
import { DetailPanel } from "./components/DetailPanel.jsx";
import { AddModal } from "./components/AddModal.jsx";
import { EmptyState } from "./components/EmptyState.jsx";
import { Dashboard } from "./components/Dashboard.jsx";
import { SkeletonBoard, SkeletonList } from "./components/Skeleton.jsx";
import { KeyboardHelp } from "./components/KeyboardHelp.jsx";
import { WorkspaceMenu } from "./components/WorkspaceMenu.jsx";
import { BulkBar } from "./components/BulkBar.jsx";

export default function App() {
  // ---- URL-backed UI state. View, filters, search, and the selected
  // flow id all live in the query string so links are shareable. ----
  const [urlState, setUrlState] = useUrlState();
  const view = urlState.view || "board";
  const typeFilter = urlState.type || null;
  const statusFilter = urlState.status || null;
  const search = urlState.q || "";
  const selectedId = urlState.sel || null;

  const setView = (v) => setUrlState({ view: v === "board" ? null : v });
  const setSearch = (v) => setUrlState({ q: v || null });
  const setSF = (v) => setUrlState({ status: v || null });
  const setTF = (v) => setUrlState({ type: v || null, status: null });
  const setSel = (v) => setUrlState({ sel: v || null });

  // ---- Local UI state ----
  const [flows, setFlows]       = useState([]);
  const [loaded, setLoaded]     = useState(false);
  const [backendOk, setBackend] = useState(true);
  const [showAdd, setShowAdd]   = useState(false);
  const [confirmDel, setConf]   = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [qc, setQc]             = useState("");
  const [qcType, setQcType]     = useState("feature");
  const [recordingFlowId, setRecordingFlowId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [recordWithAudio, setRecordWithAudio] = useState(false);
  const [quality, setQuality]   = useState("balanced");
  const [workspace, setWorkspace] = useState(DEFAULT_WORKSPACE);
  const [draggingId, setDraggingId] = useState(null);
  const [checked, setChecked] = useState(() => new Set());
  const recorder = useFlowRecorder();
  const cssRef = useRef(false);
  const searchInputRef = useRef(null);
  const csvInputRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    if (cssRef.current) return;
    cssRef.current = true;
    const s = document.createElement("style");
    s.textContent = CSS;
    document.head.appendChild(s);
  }, []);

  // Pull initial flow list + workspace settings from the backend.
  useEffect(() => {
    (async () => {
      try {
        const [all, settings] = await Promise.all([api.listFlows(), api.getSettings()]);
        setFlows(all);
        setWorkspace({ ...DEFAULT_WORKSPACE, ...settings });
        setBackend(true);
      } catch (e) {
        console.warn("backend unreachable:", e);
        setBackend(false);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Reconnect poller for offline → online recovery.
  useEffect(() => {
    if (backendOk) return;
    const id = setInterval(async () => {
      try {
        await api.health();
        const [all, settings] = await Promise.all([api.listFlows(), api.getSettings()]);
        setFlows(all);
        setWorkspace({ ...DEFAULT_WORKSPACE, ...settings });
        setBackend(true);
        toast.push("Reconnected to backend", { variant: "success" });
      } catch {}
    }, 4000);
    return () => clearInterval(id);
  }, [backendOk, toast]);

  // -------------------------------------------------------------------
  // CRUD with optimistic updates + rollback. We snapshot the previous
  // state, apply the change locally, then call the API. On failure we
  // restore the snapshot and surface a toast so the UI never silently
  // diverges from the server.
  // -------------------------------------------------------------------

  const updateWorkspace = useCallback(async (patch) => {
    setWorkspace((w) => ({ ...w, ...patch }));
    try { await api.updateSettings(patch); }
    catch (e) { toast.push(e.message || "Could not save workspace settings", { variant: "error" }); }
  }, [toast]);

  const createFlow = useCallback(async (data = {}) => {
    try {
      const type = data.type || "feature";
      const flow = await api.createFlow({
        title: "", description: "", notes: "", tags: [],
        priority: "medium",
        ...data,
        type,
        status: data.status || defaultStatusFor(type),
      });
      setFlows((p) => [flow, ...p]);
      toast.push(`Created ${flow.id}`, { variant: "success" });
      return flow.id;
    } catch (e) {
      toast.push(e.message || "Could not create flow", { variant: "error" });
      return null;
    }
  }, [toast]);

  const update = useCallback(async (id, patch) => {
    let snapshot = null;
    setFlows((p) => {
      snapshot = p;
      return p.map((f) => (f.id === id ? { ...f, ...patch } : f));
    });
    try {
      const updated = await api.updateFlow(id, patch);
      setFlows((p) => p.map((f) => (f.id === id ? { ...f, ...updated } : f)));
    } catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Save failed — reverted", { variant: "error" });
    }
  }, [toast]);

  const remove = useCallback(async (id) => {
    let snapshot = null;
    setFlows((p) => { snapshot = p; return p.filter((f) => f.id !== id); });
    if (selectedId === id) setSel(null);
    setConf(null);
    try {
      await api.deleteFlow(id);
      toast.push("Flow deleted", { variant: "success" });
    } catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Delete failed — restored", { variant: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  const removeRecording = useCallback(async (recId) => {
    let snapshot = null;
    setFlows((p) => {
      snapshot = p;
      return p.map((f) => ({ ...f, recordings: (f.recordings || []).filter((r) => r.id !== recId) }));
    });
    try {
      await api.deleteRecording(recId);
      toast.push("Recording deleted", { variant: "success" });
    } catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Could not delete recording", { variant: "error" });
    }
  }, [toast]);

  const labelRecording = useCallback(async (recId, label) => {
    let snapshot = null;
    setFlows((p) => {
      snapshot = p;
      return p.map((f) => ({ ...f, recordings: (f.recordings || []).map((r) => (r.id === recId ? { ...r, label } : r)) }));
    });
    try { await api.updateRecording(recId, { label }); }
    catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Could not save label", { variant: "error" });
    }
  }, [toast]);

  const mergeLinkPair = (list, source, target) => list.map((f) => {
    if (source && f.id === source.id) return { ...f, ...source };
    if (target && f.id === target.id) return { ...f, ...target };
    return f;
  });

  const linkFlow = useCallback(async (fromId, targetId) => {
    let snapshot = null;
    setFlows((p) => { snapshot = p; return p; });
    try {
      const { source, target } = await api.linkFlows(fromId, targetId);
      setFlows((p) => mergeLinkPair(p, source, target));
      toast.push("Flows linked", { variant: "success" });
    } catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Could not link flows", { variant: "error" });
    }
  }, [toast]);

  const unlinkFlow = useCallback(async (fromId, targetId) => {
    let snapshot = null;
    setFlows((p) => { snapshot = p; return p; });
    try {
      const { source, target } = await api.unlinkFlows(fromId, targetId);
      setFlows((p) => mergeLinkPair(p, source, target));
      toast.push("Link removed", { variant: "success" });
    } catch (e) {
      if (snapshot) setFlows(snapshot);
      toast.push(e.message || "Could not remove link", { variant: "error" });
    }
  }, [toast]);

  // -------------------------------------------------------------------
  // Quick capture, keyboard shortcuts, recording start/stop/upload.
  // -------------------------------------------------------------------

  const handleQC = (e) => {
    if (e.key === "Enter" && qc.trim()) {
      createFlow({ title: qc.trim(), type: qcType }).then((id) => { if (id) setSel(id); });
      setQc("");
    }
    if (e.key === "Escape") setQc("");
  };

  const shortcutsRef = useRef(null);
  shortcutsRef.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      if (showHelp) { setShowHelp(false); return; }
      setShowAdd(false);
      setConf(null);
      if (selectedId) setSel(null);
      return;
    }
    const el = e.target;
    const isTyping = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
    if (isTyping) return;
    if (e.key === "?") { e.preventDefault(); setShowHelp((v) => !v); return; }
    if (e.key === "/") { e.preventDefault(); searchInputRef.current?.focus(); return; }
    if (e.key === "n" || e.key === "N") { e.preventDefault(); setShowAdd(true); return; }
    if (e.key === "r" || e.key === "R") { e.preventDefault(); recordNewFlow(); return; }
    if (e.key === "b" || e.key === "B") { e.preventDefault(); setView("board"); return; }
    if (e.key === "l" || e.key === "L") { e.preventDefault(); setView("list"); return; }
    if (e.key === "d" || e.key === "D") { e.preventDefault(); setView("dashboard"); return; }
  };
  useEffect(() => {
    const handler = (e) => shortcutsRef.current?.(e);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const startRecording = useCallback(async (flowId) => {
    if (!flowId || recorder.active) return;
    const flow = flows.find((f) => f.id === flowId);
    if (flow && (flow.recordings?.length || 0) >= MAX_RECORDINGS_PER_FLOW) {
      toast.push(`This flow already has ${MAX_RECORDINGS_PER_FLOW} recordings. Delete one first.`, { variant: "error" });
      return;
    }
    try {
      await recorder.start({ audio: recordWithAudio, quality });
      setRecordingFlowId(flowId);
    } catch (e) {
      toast.push(e?.message || "Could not start recording.", { variant: "error" });
    }
  }, [recorder, recordWithAudio, quality, flows, toast]);

  const recordNewFlow = useCallback(async () => {
    if (recorder.active) return;
    try {
      await recorder.start({ audio: recordWithAudio, quality });
      const id = await createFlow({
        title: `Recording — ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      });
      if (id) { setSel(id); setRecordingFlowId(id); }
      else { recorder.stop(); }
    } catch (e) {
      toast.push(e?.message || "Could not start recording.", { variant: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder, recordWithAudio, quality, createFlow, toast]);

  const stopRecording = useCallback(async () => {
    if (!recorder.active) return;
    const targetId = recordingFlowId;
    const audioWasOn = recorder.hasAudio;
    const result = await recorder.stop();
    setRecordingFlowId(null);
    if (!result || !targetId) return;

    if (result.videoBlob) {
      setUploading(true);
      try {
        // Best-effort poster snapshot; if it fails (codec quirks, headless)
        // the upload still goes through, just without a thumbnail.
        const posterDataUrl = await extractPoster(result.videoBlob).catch(() => null);

        const meta = {
          recordedAt: Date.now(),
          durationMs: result.durationMs,
          stepCount: result.steps.length,
          hasAudio: audioWasOn,
          bitrateKbps: result.bitrateKbps,
          originalSizeBytes: result.videoBlob.size,
          steps: result.steps,
          label: "",
          posterDataUrl: posterDataUrl || "",
        };
        const recording = await api.uploadRecording(targetId, result.videoBlob, meta);
        const block = formatStepsBlock(result.steps, result.durationMs, recording.label);

        let newNotes = "";
        setFlows((prev) => prev.map((f) => {
          if (f.id !== targetId) return f;
          newNotes = (f.notes ? f.notes.replace(/\s+$/, "") + "\n\n" : "") + block;
          return { ...f, notes: newNotes, recordings: [...(f.recordings || []), recording] };
        }));
        try { await api.updateFlow(targetId, { notes: newNotes }); } catch {}
        toast.push("Recording uploaded", { variant: "success" });
      } catch (e) {
        toast.push(e?.message || "Upload failed.", { variant: "error" });
      } finally {
        setUploading(false);
      }
    }
  }, [recorder, recordingFlowId, toast]);

  // Cancel any active recording when the page unloads to avoid orphan tracks.
  useEffect(() => {
    const onUnload = () => { if (recorder.active) recorder.stop(); };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [recorder]);

  // -------------------------------------------------------------------
  // Bulk-selection helpers (list view only)
  // -------------------------------------------------------------------

  const toggleCheck = (id, on) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  };
  const clearChecks = () => setChecked(new Set());

  const checkedFlows = useMemo(
    () => flows.filter((f) => checked.has(f.id)),
    [flows, checked],
  );

  const bulkUpdate = async (patch) => {
    const ids = [...checked];
    if (ids.length === 0) return;
    let snapshot = null;
    setFlows((p) => { snapshot = p; return p.map((f) => (checked.has(f.id) ? { ...f, ...patch } : f)); });
    const results = await Promise.allSettled(ids.map((id) => api.updateFlow(id, patch)));
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length) {
      if (snapshot) setFlows(snapshot);
      toast.push(`Could not update ${failed.length}/${ids.length} flows — reverted`, { variant: "error" });
    } else {
      toast.push(`Updated ${ids.length} flow${ids.length === 1 ? "" : "s"}`, { variant: "success" });
    }
  };

  const bulkDelete = async () => {
    const ids = [...checked];
    if (ids.length === 0) return;
    let snapshot = null;
    setFlows((p) => { snapshot = p; return p.filter((f) => !checked.has(f.id)); });
    clearChecks();
    if (selectedId && ids.includes(selectedId)) setSel(null);
    const results = await Promise.allSettled(ids.map((id) => api.deleteFlow(id)));
    const failed = results.filter((r) => r.status === "rejected");
    if (failed.length) {
      if (snapshot) setFlows(snapshot);
      toast.push(`Could not delete ${failed.length}/${ids.length} flows — restored`, { variant: "error" });
    } else {
      toast.push(`Deleted ${ids.length} flow${ids.length === 1 ? "" : "s"}`, { variant: "success" });
    }
  };

  // -------------------------------------------------------------------
  // Export / import
  // -------------------------------------------------------------------

  const exportJson = () => {
    const payload = buildExport({ flows, workspace });
    const safe = (workspace.workspaceName || "flowspace").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
    downloadJson(`${safe}-export-${new Date().toISOString().slice(0, 10)}.json`, payload);
    toast.push(`Exported ${flows.length} flow${flows.length === 1 ? "" : "s"} as JSON`, { variant: "success" });
  };

  const pickCsv = () => csvInputRef.current?.click();

  const importCsv = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { rows, errors } = parseBugsCsv(text, { defaultType: "bug" });
      if (rows.length === 0) {
        toast.push("CSV had no rows with a title column.", { variant: "error" });
        return;
      }
      let ok = 0, fail = 0;
      const createdFlows = [];
      for (const row of rows) {
        try {
          const flow = await api.createFlow(row);
          createdFlows.push(flow);
          ok++;
        } catch { fail++; }
      }
      if (createdFlows.length) setFlows((prev) => [...createdFlows.reverse(), ...prev]);
      const suffix = errors.length ? ` (${errors.length} row${errors.length === 1 ? "" : "s"} skipped)` : "";
      toast.push(
        fail ? `Imported ${ok}, ${fail} failed${suffix}` : `Imported ${ok} flow${ok === 1 ? "" : "s"}${suffix}`,
        { variant: fail ? "error" : "success" },
      );
    } catch (e) {
      toast.push(e?.message || "CSV parsing failed", { variant: "error" });
    }
  };

  // -------------------------------------------------------------------
  // Derived data
  // -------------------------------------------------------------------

  const selected = flows.find((f) => f.id === selectedId);

  const filtered = flows.filter((f) => {
    const q = search.toLowerCase();
    return (!q
        || f.title.toLowerCase().includes(q)
        || (f.description || "").toLowerCase().includes(q)
        || (f.tags || []).some((t) => t.toLowerCase().includes(q)))
      && (!statusFilter || f.status === statusFilter)
      && (!typeFilter || (f.type || "feature") === typeFilter);
  });

  const boardType = typeFilter || "feature";
  const boardKeys = statusKeysFor(boardType);
  const boardFlows = filtered.filter((f) => (f.type || "feature") === boardType);
  const byStatus = {};
  boardKeys.forEach((k) => { byStatus[k] = boardFlows.filter((f) => f.status === k); });
  const hiddenFromBoard = filtered.length - boardFlows.length;

  // -------------------------------------------------------------------
  // Kanban DnD wiring — column drop calls update() with new status
  // -------------------------------------------------------------------
  const onCardDrop = useCallback((flowId, newStatus) => {
    const f = flows.find((x) => x.id === flowId);
    if (!f || f.status === newStatus) { setDraggingId(null); return; }
    update(flowId, { status: newStatus });
    setDraggingId(null);
  }, [flows, update]);

  // -------------------------------------------------------------------
  // Workspace menu items
  // -------------------------------------------------------------------
  const menuItems = [
    { label: "Export workspace (JSON)", icon: "↓", onClick: exportJson, disabled: flows.length === 0 },
    { label: "Import bugs (CSV)…",      icon: "↑", onClick: pickCsv },
    { separator: true },
    { label: "Keyboard shortcuts",      icon: "⌨", onClick: () => setShowHelp(true), shortcut: "?" },
  ];

  return (
    <div style={{ background:C.bg, color:C.text, fontFamily:"-apple-system,'SF Pro Text','Segoe UI',system-ui,sans-serif", display:"flex", flexDirection:"column", minHeight:"100vh", position:"relative" }}>

      <div style={{ height:2, background:`linear-gradient(90deg,${C.accent},rgba(245,158,11,0.3) 60%,transparent)`, flexShrink:0 }} />

      {!backendOk && loaded && (
        <div style={{ padding:"6px 14px", background:"rgba(248,113,113,0.08)", borderBottom:"1px solid rgba(248,113,113,0.2)", fontSize:11, color:C.danger, textAlign:"center" }}>
          Backend offline. Start it with <code style={{ background:C.surfaceEl, padding:"1px 6px", borderRadius:4 }}>npm run dev</code> in the project root.
        </div>
      )}

      {(recorder.active || uploading) && (
        <RecBanner
          flows={flows}
          recordingFlowId={recordingFlowId}
          elapsed={recorder.elapsed}
          stepCount={recorder.stepCount}
          uploading={uploading}
          onStop={stopRecording} />
      )}

      <Topbar
        search={search} onSearch={setSearch}
        view={view} onView={setView}
        onRecord={recordNewFlow}
        onAdd={() => setShowAdd(true)}
        recording={recorder.active}
        backendOk={backendOk}
        workspaceName={workspace.workspaceName}
        workspaceSubtitle={workspace.workspaceSubtitle}
        onWorkspaceNameChange={(v) => updateWorkspace({ workspaceName: v })}
        onWorkspaceSubtitleChange={(v) => updateWorkspace({ workspaceSubtitle: v })}
        searchInputRef={searchInputRef}
        rightSlot={<WorkspaceMenu items={menuItems} />} />

      <input ref={csvInputRef} type="file" accept=".csv,text/csv"
        style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importCsv(f); }} />

      <div style={{ display:"flex", alignItems:"center", gap:5, padding:"8px 16px", borderBottom:`1px solid ${C.border}`, overflowX:"auto", flexShrink:0 }}>
        <Pill label="All" count={flows.length} active={!statusFilter} color={C.accent} onClick={() => setSF(null)} />
        {statusKeysFor(typeFilter || "feature").map((k) => {
          const info = statusInfo(k, typeFilter || "feature");
          const count = flows.filter((f) => f.status === k && (!typeFilter || (f.type || "feature") === typeFilter)).length;
          return (
            <Pill key={k} label={info.label} count={count}
              color={info.color} active={statusFilter === k} onClick={() => setSF(statusFilter === k ? null : k)} />
          );
        })}
        <div style={{ width:1, height:18, background:C.border, margin:"0 8px" }} />
        {TYPE_KEYS.map((k) => (
          <Pill key={k} label={FLOW_TYPES[k].label} count={flows.filter((f) => (f.type || "feature") === k).length}
            color={FLOW_TYPES[k].color} active={typeFilter === k}
            onClick={() => setTF(typeFilter === k ? null : k)} />
        ))}
      </div>

      <div style={{ padding:"10px 16px", borderBottom:`1px solid ${C.border}`, flexShrink:0 }}>
        <div className="qc"
          style={{ display:"flex", alignItems:"center", gap:10, background:C.surface, border:`1px solid ${C.border}`, borderRadius:10, padding:"8px 14px", transition:"border-color .2s,box-shadow .2s" }}>
          <span style={{ fontSize:9, letterSpacing:"0.1em", color:C.dim, fontWeight:700, flexShrink:0 }}>CAPTURE</span>
          <div style={{ width:1, height:12, background:C.border }} />
          <div style={{ display:"flex", gap:3, flexShrink:0 }}>
            {TYPE_KEYS.map((k) => {
              const v = FLOW_TYPES[k];
              const active = qcType === k;
              return (
                <button key={k} onClick={() => setQcType(k)} type="button"
                  title={`Capture as ${v.label}`}
                  style={{ padding:"2px 8px", borderRadius:4, border:`1px solid ${active ? v.color : "transparent"}`, background: active ? v.bg : "transparent", color: active ? v.color : C.dim, fontSize:9, fontWeight:700, letterSpacing:"0.04em", cursor:"pointer" }}>
                  {v.short}
                </button>
              );
            })}
          </div>
          <div style={{ width:1, height:12, background:C.border }} />
          <input value={qc} onChange={(e) => setQc(e.target.value)} onKeyDown={handleQC}
            placeholder={qcType === "bug" ? "Describe a bug and press ↵ to log it…" : qcType === "test" ? "Note a test case and press ↵…" : "Type a flow idea and press ↵ to save instantly…"}
            style={{ flex:1, background:"none", border:"none", outline:"none", fontSize:12, color:C.text, minWidth:0 }} />
          {qc && <span style={{ fontSize:10, color:C.dim, flexShrink:0, fontFamily:"ui-monospace,monospace" }}>↵ save</span>}
        </div>
      </div>

      <div style={{ flex:1, display:"flex", overflow:"hidden", minHeight:380 }}>
        <div style={{ flex:1, overflow:"auto", padding:16, display:"flex", flexDirection:"column" }}>
          {!loaded && view === "board" && <SkeletonBoard />}
          {!loaded && view === "list" && <SkeletonList />}

          {loaded && flows.length === 0 && view !== "dashboard" && (
            <EmptyState onAdd={() => setShowAdd(true)} backendOk={backendOk} />
          )}

          {view === "dashboard" && (
            <Dashboard
              flows={flows}
              workspaceName={workspace.workspaceName}
              onOpenFlow={(id) => { setSel(id); setView("list"); }}
              onJumpToList={() => setView("list")} />
          )}

          {loaded && view === "board" && flows.length > 0 && (
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {hiddenFromBoard > 0 && (
                <div style={{ fontSize:11, color:C.muted, padding:"6px 10px", background:C.surface, border:`1px solid ${C.border}`, borderRadius:8, display:"flex", alignItems:"center", gap:10 }}>
                  <span>Showing <strong style={{ color: FLOW_TYPES[boardType].color }}>{FLOW_TYPES[boardType].label.toLowerCase()}</strong> flows.</span>
                  <span style={{ color:C.dim }}>{hiddenFromBoard} other flow{hiddenFromBoard === 1 ? "" : "s"} hidden — switch the type filter above to see them.</span>
                </div>
              )}
              <div style={{ display:"flex", gap:10, minWidth: boardKeys.length * 180 }}>
                {boardKeys.map((k) => (
                  <KanbanCol key={k} sk={k} type={boardType} cards={byStatus[k]}
                    selectedId={selectedId}
                    onCardClick={(id) => setSel(selectedId === id ? null : id)}
                    onStatusChange={(id, s) => update(id, { status: s })}
                    draggingId={draggingId}
                    onDragStart={(id) => setDraggingId(id)}
                    onDragEnd={() => setDraggingId(null)}
                    onDrop={onCardDrop} />
                ))}
              </div>
            </div>
          )}

          {loaded && view === "list" && flows.length > 0 && (
            <div style={{ maxWidth:720, display: "flex", flexDirection: "column", flex: 1 }}>
              {filtered.length === 0 && <div style={{ fontSize:12, color:C.dim, padding:"1.5rem 0" }}>No flows match your search or filter.</div>}
              <div>
                {filtered.map((f, i) => (
                  <ListRow key={f.id} flow={f} selected={selectedId === f.id}
                    onClick={() => setSel(selectedId === f.id ? null : f.id)} delay={i * 25}
                    checked={checked.has(f.id)}
                    onToggleCheck={toggleCheck} />
                ))}
              </div>
              <BulkBar selectedFlows={checkedFlows}
                onClear={clearChecks}
                onBulkUpdate={bulkUpdate}
                onBulkDelete={bulkDelete} />
            </div>
          )}
        </div>

        {selected && (
          <DetailPanel flow={selected}
            allFlows={flows}
            onLinkFlow={(targetId) => linkFlow(selected.id, targetId)}
            onUnlinkFlow={(targetId) => unlinkFlow(selected.id, targetId)}
            onOpenFlow={(id) => setSel(id)}
            onUpdate={(u) => update(selected.id, u)}
            onDeleteRequest={() => setConf(selected.id)}
            onClose={() => setSel(null)}
            recorderActive={recorder.active}
            isRecordingThis={recorder.active && recordingFlowId === selected.id}
            onStartRecord={() => startRecording(selected.id)}
            onStopRecord={stopRecording}
            recordWithAudio={recordWithAudio}
            onToggleAudio={() => setRecordWithAudio((v) => !v)}
            quality={quality}
            onQualityChange={setQuality}
            onDeleteRecording={removeRecording}
            onLabelRecording={labelRecording} />
        )}
      </div>

      {showAdd && (
        <AddModal
          defaultType={qcType}
          onAdd={(d) => { createFlow(d); setShowAdd(false); }}
          onClose={() => setShowAdd(false)} />
      )}

      {showHelp && <KeyboardHelp onClose={() => setShowHelp(false)} />}

      {confirmDel && (
        <div data-no-record style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.75)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:60, padding:20 }}>
          <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:"22px 22px 18px", width:"100%", maxWidth:300, animation:"fadeUp .2s" }}>
            <div style={{ fontWeight:700, fontSize:14, marginBottom:8 }}>Delete this flow?</div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:18, lineHeight:1.6 }}>All notes, recordings, and data will be permanently removed.</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => setConf(null)} className="gh"
                style={{ flex:1, padding:"8px", background:C.surfaceEl, border:`1px solid ${C.border}`, borderRadius:8, color:C.muted, fontSize:12, cursor:"pointer" }}>Cancel</button>
              <button onClick={() => remove(confirmDel)}
                style={{ flex:1, padding:"8px", background:"rgba(248,113,113,0.1)", border:"1px solid rgba(248,113,113,0.25)", borderRadius:8, color:C.danger, fontSize:12, fontWeight:700, cursor:"pointer" }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
