import { useCallback, useRef, useState } from "react";
import { describeEl } from "./format.js";
import { QUALITY_PRESETS } from "../theme.js";

// Records screen video via getDisplayMedia + DOM events on document.
// Skips events whose target is inside a [data-no-record] container
// (i.e. the recorder UI itself, dialogs, the detail panel).
export function useFlowRecorder() {
  const [active, setActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [hasAudio, setHasAudio] = useState(false);
  const startedAtRef = useRef(0);
  const stepsRef = useRef([]);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const micStreamRef = useRef(null);
  const mrRef = useRef(null);
  const tickRef = useRef(null);
  const detachRef = useRef([]);
  const qualityRef = useRef("balanced");

  const reset = () => {
    detachRef.current.forEach((fn) => { try { fn(); } catch {} });
    detachRef.current = [];
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    micStreamRef.current = null;
    mrRef.current = null;
    stepsRef.current = [];
    chunksRef.current = [];
    setActive(false);
    setElapsed(0);
    setStepCount(0);
    setHasAudio(false);
  };

  const stop = useCallback(() => new Promise((resolve) => {
    const mr = mrRef.current;
    const startedAt = startedAtRef.current;
    const quality = qualityRef.current;
    if (!mr) { resolve(null); reset(); return; }
    const finalize = () => {
      const blob = chunksRef.current.length
        ? new Blob(chunksRef.current, { type: mr.mimeType || "video/webm" })
        : null;
      const result = {
        steps: stepsRef.current.slice(),
        videoBlob: blob,
        mimeType: blob?.type || null,
        durationMs: Date.now() - startedAt,
        quality,
        bitrateKbps: Math.round((QUALITY_PRESETS[quality]?.videoBps || 0) / 1000),
      };
      reset();
      resolve(result);
    };
    if (mr.state === "inactive") finalize();
    else { mr.onstop = finalize; try { mr.stop(); } catch { finalize(); } }
  }), []);

  const start = useCallback(async ({ audio = false, quality = "balanced" } = {}) => {
    if (active) return;
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") {
      throw new Error("This browser does not support screen recording.");
    }
    qualityRef.current = QUALITY_PRESETS[quality] ? quality : "balanced";
    const preset = QUALITY_PRESETS[qualityRef.current];

    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
      });
    } catch {
      throw new Error("Screen capture cancelled or unavailable.");
    }
    streamRef.current = stream;

    let combined = stream;
    let audioOk = false;
    if (audio) {
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = mic;
        combined = new MediaStream([
          ...stream.getVideoTracks(),
          ...mic.getAudioTracks(),
        ]);
        audioOk = true;
      } catch {
        // Mic denied or unavailable — keep going with video only.
      }
    }
    setHasAudio(audioOk);

    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
      .find((t) => MediaRecorder.isTypeSupported?.(t)) || "";

    // videoBitsPerSecond is the lever that keeps file sizes small.
    // Browsers default to ~2.5 Mbps; we drop to ~1 Mbps by default.
    const recorderOptions = {
      ...(mime ? { mimeType: mime } : {}),
      videoBitsPerSecond: preset.videoBps,
      ...(audioOk ? { audioBitsPerSecond: preset.audioBps } : {}),
    };

    let mr;
    try {
      mr = new MediaRecorder(combined, recorderOptions);
    } catch {
      mr = new MediaRecorder(combined);
    }
    mrRef.current = mr;
    mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data); };
    mr.start(1000);

    stream.getVideoTracks()[0].addEventListener("ended", () => { stop(); });

    startedAtRef.current = Date.now();
    stepsRef.current = [];
    chunksRef.current = [];
    setActive(true);
    setElapsed(0);
    setStepCount(0);

    const isExcluded = (el) => !!(el && el.closest && el.closest("[data-no-record]"));

    const push = (label) => {
      stepsRef.current.push({ at: Date.now() - startedAtRef.current, label });
      setStepCount(stepsRef.current.length);
    };

    const onClick = (e) => {
      if (isExcluded(e.target)) return;
      const el = e.target.closest('button, a, [role="button"], [role="tab"], [role="option"], [role="link"], .sp, .fc');
      if (!el || isExcluded(el)) return;
      push(`Click "${describeEl(el)}"`);
    };
    const onChange = (e) => {
      const el = e.target;
      if (isExcluded(el)) return;
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return;
      const val = (el.value || "").toString().slice(0, 60);
      push(`Set ${describeEl(el)} → "${val}"`);
    };
    const onKey = (e) => {
      if (isExcluded(e.target)) return;
      if (!["Enter", "Escape", "ArrowDown", "ArrowUp"].includes(e.key)) return;
      push(`Press ${e.key}${e.target?.tagName ? ` in ${describeEl(e.target)}` : ""}`);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("change", onChange, true);
    document.addEventListener("keydown", onKey, true);
    detachRef.current = [
      () => document.removeEventListener("click", onClick, true),
      () => document.removeEventListener("change", onChange, true),
      () => document.removeEventListener("keydown", onKey, true),
    ];

    tickRef.current = setInterval(() => {
      setElapsed(Date.now() - startedAtRef.current);
    }, 250);
  }, [active, stop]);

  return { active, elapsed, stepCount, hasAudio, start, stop };
}
