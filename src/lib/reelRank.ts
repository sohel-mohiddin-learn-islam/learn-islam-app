import { getReelCounts } from "./analytics";

export type RankItem = { id: string; userId?: string; at: number };
const SEEN = "li_reels_seen";
const ms = (v: any): number => (v?.toMillis ? v.toMillis() : typeof v === "number" ? v : v?.seconds ? v.seconds * 1000 : Date.parse(v) || 0);
export const postTime = ms;

const loadSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN) || "[]"); } catch { return []; } };
export const markSeen = (id: string) => { try { const s = loadSeen().filter((x) => x !== id); s.push(id); localStorage.setItem(SEEN, JSON.stringify(s.slice(-500))); } catch { /* ignore */ } };

/** "For You": fresh reels, reels from people you follow, and reels you have not watched yet come first; a little randomness keeps it new every time. */
export function rankForYou<T extends RankItem>(items: T[], following: string[]): T[] {
  const seen = new Set(loadSeen()), now = Date.now();
  const score = (r: T) => {
    const age = Math.max(0, now - (r.at || now)) / 864e5;
    return Math.pow(0.5, age / 3) + (r.userId && following.includes(r.userId) ? 0.5 : 0) - (seen.has(r.id) ? 2 : 0) + Math.random() * 0.6;
  };
  return items.map((r) => ({ r, s: score(r) })).sort((a, b) => b.s - a.s).map((x) => x.r);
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
