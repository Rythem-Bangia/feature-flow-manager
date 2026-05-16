// Best-effort poster-frame extraction from a recorded video Blob.
// Creates an off-DOM <video>, seeks ~1s in (or duration/4, whichever is
// smaller), grabs a canvas snapshot, and resolves with a small JPEG data
// URL. Returns null on any failure so the caller can gracefully fall back
// to "no thumbnail".
const MAX_W = 320;
const MAX_H = 180;

export async function extractPoster(blob, { mimeType = "image/jpeg", quality = 0.6 } = {}) {
  if (!blob || typeof document === "undefined") return null;
  let url = "";
  try {
    url = URL.createObjectURL(blob);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    await new Promise((resolve, reject) => {
      const cleanup = () => {
        video.removeEventListener("loadedmetadata", onMeta);
        video.removeEventListener("error", onErr);
      };
      const onMeta = () => { cleanup(); resolve(); };
      const onErr = () => { cleanup(); reject(new Error("metadata error")); };
      video.addEventListener("loadedmetadata", onMeta);
      video.addEventListener("error", onErr);
      // Webm chunked recordings sometimes never fire loadedmetadata in
      // headless contexts. Time out after 2s and use whatever we have.
      setTimeout(() => { cleanup(); resolve(); }, 2000);
    });

    const dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const target = dur > 0 ? Math.min(1, dur / 4) : 0;
    if (dur > 0) {
      await new Promise((resolve) => {
        const onSeeked = () => { video.removeEventListener("seeked", onSeeked); resolve(); };
        video.addEventListener("seeked", onSeeked);
        try { video.currentTime = target; } catch { resolve(); }
        setTimeout(resolve, 1200);
      });
    }

    const vw = video.videoWidth || 320;
    const vh = video.videoHeight || 180;
    const scale = Math.min(1, MAX_W / vw, MAX_H / vh);
    const cw = Math.max(1, Math.round(vw * scale));
    const ch = Math.max(1, Math.round(vh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, cw, ch);
    return canvas.toDataURL(mimeType, quality);
  } catch {
    return null;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
