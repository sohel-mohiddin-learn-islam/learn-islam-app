// What this person likes, learned from how they watch (like Instagram): kept on the phone, nothing is uploaded.
const KEY = "li_reel_taste_v1";
type Taste = { c: Record<string, number>; t: Record<string, number>; n: number };
let taste: Taste | null = null;

const load = (): Taste => {
  if (taste) return taste;
  try { taste = JSON.parse(localStorage.getItem(KEY) || "") as Taste; } catch { /* ignore */ }
  if (!taste || !taste.c || !taste.t) taste = { c: {}, t: {}, n: 0 };
  return taste;
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(taste)); } catch { /* ignore */ } };

export const tagsOf = (caption: string): string[] =>
  Array.from(new Set(((caption || "").toLowerCase().match(/#[\p{L}\p{N}_]+/gu) || []).slice(0, 8)));

type R = { userId?: string; caption?: string; extra?: any };
const tagList = (r: R) => { const l = tagsOf(r.caption || ""); const n = r.extra?.naat?.title; if (n) l.push("♪" + String(n).toLowerCase().slice(0, 30)); return l; };

function trim(o: Record<string, number>, max: number) {
  const k = Object.keys(o);
  if (k.length <= max) return;
  k.sort((a, b) => Math.abs(o[a]) - Math.abs(o[b])).slice(0, k.length - max).forEach((x) => delete o[x]);
}

/** Add a signal for a reel: positive = more like this, negative = less. */
export function signal(r: R, w: number) {
  const s = load();
  if (r.userId) s.c[r.userId] = Math.max(-8, Math.min(12, (s.c[r.userId] || 0) + w));
  tagList(r).forEach((t) => { s.t[t] = Math.max(-6, Math.min(10, (s.t[t] || 0) + w * 0.6)); });
  s.n++;
  // old likes fade slowly so the feed follows what you like now
  if (s.n % 25 === 0) { for (const o of [s.c, s.t]) for (const k of Object.keys(o)) { o[k] *= 0.93; if (Math.abs(o[k]) < 0.15) delete o[k]; } }
  trim(s.c, 300); trim(s.t, 300);
  save();
}

export const SIG = { like: 2, comment: 2, share: 2.5, save: 3, follow: 3, no: -5, report: -6 };

/** How long and how much of the reel was watched. A fast scroll-past is a "no", watching to the end or again is a "yes". */
export function watched(r: R, dwellMs: number, durationSec: number) {
  if (!durationSec || !isFinite(durationSec)) return;
  const plays = dwellMs / 1000 / durationSec; // 1 = watched once fully
  if (dwellMs < 1500) signal(r, -0.7);
  else if (plays >= 1.8) signal(r, 1.6);
  else if (plays >= 0.9) signal(r, 1.1);
  else if (plays >= 0.5) signal(r, 0.4);
  else if (dwellMs < 3500) signal(r, -0.3);
}

export function affinity(r: R): number {
  const s = load();
  const c = r.userId ? s.c[r.userId] || 0 : 0;
  const tg = tagList(r);
  const t = tg.length ? tg.reduce((a, x) => a + (s.t[x] || 0), 0) / Math.sqrt(tg.length) : 0;
  return Math.tanh(c / 4) * 1.3 + Math.tanh(t / 4) * 0.9;
}
export const knownCreator = (uid?: string) => !!uid && Math.abs(load().c[uid] || 0) > 0.5;
