import { useCallback, useEffect, useState } from "react";

// Tiny "router" that keeps a small set of UI keys in the URL query string.
// Two-way sync: state changes call replaceState; back/forward + paste of a
// shared URL update the state. Only the keys we know about are touched —
// any unrelated params the user appends are left alone.
const KEYS = ["view", "type", "status", "q", "sel"];

function read() {
  if (typeof window === "undefined") return {};
  const sp = new URLSearchParams(window.location.search);
  const out = {};
  for (const k of KEYS) {
    const v = sp.get(k);
    if (v != null && v !== "") out[k] = v;
  }
  return out;
}

function writeIfChanged(next) {
  if (typeof window === "undefined") return;
  const sp = new URLSearchParams(window.location.search);
  let dirty = false;
  for (const k of KEYS) {
    const current = sp.get(k) || "";
    const want = next[k] ? String(next[k]) : "";
    if (current !== want) {
      dirty = true;
      if (want) sp.set(k, want);
      else sp.delete(k);
    }
  }
  if (!dirty) return;
  const qs = sp.toString();
  const url = window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash;
  window.history.replaceState(null, "", url);
}

export function useUrlState() {
  const [state, setState] = useState(read);

  useEffect(() => { writeIfChanged(state); }, [state]);

  useEffect(() => {
    const onPop = () => setState(read());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const set = useCallback((patch) => {
    setState((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === "") delete next[k];
        else next[k] = String(v);
      }
      return next;
    });
  }, []);

  return [state, set];
}
