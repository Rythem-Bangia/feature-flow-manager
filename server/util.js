// Random short id generator used for flow + recording ids. Uses crypto's
// random bytes when available, falls back to Math.random for older runtimes.
import { randomBytes } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function genId(length = 8) {
  let buf;
  try { buf = randomBytes(length); }
  catch { buf = Buffer.from(Array.from({ length }, () => Math.floor(Math.random() * 256))); }
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[buf[i] % ALPHABET.length];
  return out;
}
