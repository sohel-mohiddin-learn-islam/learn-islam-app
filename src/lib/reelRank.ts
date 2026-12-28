import { getReelCounts } from "./analytics";
import { affinity, knownCreator } from "./reelTaste";

export type RankItem = { id: string; userId?: string; at: number };
const SEEN = "li_reels_seen";
const ms = (v: any): number => (v?.toMillis ? v.toMillis() : typeof v === "number" ? v : v?.seconds ? v.seconds * 1000 : Date.parse(v) || 0);
export const postTime = ms;

const loadSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) || "[]"); } catch { return []; } };
export const markSeen = (id: string) => { try { const s = loadSeen().filter((x) => x !== id); s.push(id); localStorage.setItem(SEEN, JSON.stringify(s.slice(-500))); } catch { /* ignore */ } };

const qcache = new Map<string, { t: number; v: number }>();
const quality = (id: string) => { const c = qcache.get(id); return c ? c.v : null; };
/** Quietly learns how well each fresh reel is doing (likes, comments, shares, saves) so good reels get shown to more people. */
export async function warmQuality<T extends RankItem>(items: T[]): Promise<boolean> {
  const now = Date.now();
  const todo = items.filter((r) => now - (r.at || now) < 21 * 864e5 && !(qcache.get(r.id) && now - qcache.get(r.id)!.t < 600000)).sort((a, b) => b.at - a.at).slice(0, 20);
  if (!todo.length) return false;
  await Promise.all(todo.map(async (r) => {
    const k = await getReelCounts(r.id).catch(() => null);
    if (k) qcache.set(r.id, { t: now, v: k.likes + 2 * k.comments + 3 * k.shares + 2 * k.saves });
  }));
  return true;
}

/**
 * "For You", the Instagram way: what you watch to the end, replay, like, share or save teaches the feed (and what you scroll past
 * teaches it too). Mix = reels like the ones you love + people you follow + fresh reels that are doing well + a few new things to explore.
 * No creator twice in a row, reels you already saw go last.
 */
export function rankForYou<T extends RankItem & { caption?: string; extra?: any }>(items: T[], following: string[], me?: string): T[] {
  const seen = new Set(loadSeen()), now = Date.now();
  const scored = items.map((r) => {
    const age = Math.max(0, now - (r.at || now)) / 864e5;
    const q = quality(r.id);
    const aff = affinity(r);
    let s = Math.pow(0.5, age / 2.5) * 1.1            // fresh first
      + aff                                            // what you like
      + (r.userId && following.includes(r.userId) ? 0.55 : 0)
      + (q === null ? 0.15 : Math.min(0.9, Math.log10(1 + q) * 0.45)) // doing well with others
      + (age < 2 && !knownCreator(r.userId) ? 0.25 : 0)  // new creators get a chance
      + (me && r.userId === me ? -0.8 : 0)
      + Math.random() * 0.55;                          // a little surprise
    if (seen.has(r.id)) s -= 4;
    return { r, s, explore: !knownCreator(r.userId) && !(r.userId && following.includes(r.userId)) };
  }).sort((a, b) => b.s - a.s);

  // build the feed: best next reel whose creator was not shown in the last 3; every 5th slot is an "explore" pick
  const out: T[] = [], recent: string[] = [], left = scored.slice();
  while (left.length) {
    const wantExplore = out.length > 0 && out.length % 5 === 4;
    let i = left.findIndex((x) => (!wantExplore || x.explore) && !seen.has(x.r.id) && !(x.r.userId && recent.includes(x.r.userId)));
    if (i < 0) i = left.findIndex((x) => !(x.r.userId && recent.includes(x.r.userId)));
    if (i < 0) i = 0;
    const [x] = left.splice(i, 1);
    out.push(x.r);
    if (x.r.userId) { recent.push(x.r.userId); if (recent.length > 3) recent.shift(); }
  }
  return out;
}

const cache = new Map<string, { t: number; v: number }>();
/** Trending = most liked, commented, shared and saved among the reels of the last 14 days (cached for 10 minutes). */
export async function rankTrending<T extends RankItem>(items: T[]): Promise<T[]> {
  const now = Date.now();
  const recent = items.filter((r) => now - (r.at || now) < 14 * 864e5).sort((a, b) => b.at - a.at).slice(0, 40);
  const scored = await Promise.all(recent.map(async (r) => {
    const c = cache.get(r.id);
    if (c && now - c.t < 600000) return { r, s: c.v };
    const k = await getReelCounts(r.id).catch(() => null);
    const s = k ? k.likes + 2 * k.comments + 3 * k.shares + 2 * k.saves : 0;
    cache.set(r.id, { t: now, v: s });
    return { r, s };
  }));
  return scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.r);
}
