import { useEffect, useState } from "react";
import { lread, lwrite } from "./local";
import { LESSONS, LEVELS, type Bi } from "@/data/lessons";

/** Progress of the learning path, kept on the phone (keys starting with li_ are included in the cloud backup). */
export type LearnState = { done: Record<string, { score: number; at: number }>; xp: number; streak: number; best: number; last: string; badges: string[] };
const KEY = "li_learn";
const EMPTY: LearnState = { done: {}, xp: 0, streak: 0, best: 0, last: "", badges: [] };
export const BADGES: Record<string, [string, string]> = {
  first: ["🌱", "First lesson"], lvl1: ["🥉", "Level 1 complete"], lvl2: ["🥈", "Level 2 complete"], lvl3: ["🥇", "Level 3 complete"],
  s3: ["🔥", "3-day streak"], s7: ["⚡", "7-day streak"], s30: ["🏆", "30-day streak"], perfect: ["💯", "Perfect quiz"],
};
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const read = (): LearnState => ({ ...EMPTY, ...lread<LearnState>(KEY, EMPTY) });
let listeners: (() => void)[] = [];
const save = (s: LearnState) => { lwrite(KEY, s); listeners.forEach((f) => f()); };

export function useLearn(): LearnState {
  const [s, setS] = useState<LearnState>(read);
  useEffect(() => { const f = () => setS(read()); listeners.push(f); return () => { listeners = listeners.filter((x) => x !== f); }; }, []);
  // a streak breaks if a whole day was skipped
  const y = new Date(); y.setDate(y.getDate() - 1);
  const alive = s.last === dayKey() || s.last === dayKey(y);
  return alive ? s : { ...s, streak: 0 };
}

/** Records a finished lesson. Returns what was newly earned. */
export function completeLesson(id: string, score: number, total: number): { xp: number; newBadges: string[]; streak: number; levelDone: 1 | 2 | 3 | null } {
  const s = read(), first = !s.done[id];
  const y = new Date(); y.setDate(y.getDate() - 1);
  const today = dayKey();
  let streak = s.streak;
  if (s.last !== today) streak = s.last === dayKey(y) ? s.streak + 1 : 1;
  const xp = first ? 10 + score * 5 : 2;
  const done = { ...s.done, [id]: { score: Math.max(score, s.done[id]?.score || 0), at: Date.now() } };
  const badges = new Set(s.badges), before = badges.size;
  badges.add("first");
  let levelDone: 1 | 2 | 3 | null = null;
  for (const lv of LEVELS) if (LESSONS.filter((l) => l.level === lv.n).every((l) => done[l.id])) { if (!s.badges.includes("lvl" + lv.n)) levelDone = lv.n; badges.add("lvl" + lv.n); }
  if (streak >= 3) badges.add("s3"); if (streak >= 7) badges.add("s7"); if (streak >= 30) badges.add("s30");
  if (score === total) badges.add("perfect");
  const newBadges = Array.from(badges).filter((b) => !s.badges.includes(b));
  save({ done, xp: s.xp + xp, streak, best: Math.max(s.best, streak), last: today, badges: Array.from(badges) });
  void before;
  return { xp, newBadges, streak, levelDone };
}

/** The lesson the learner should do next (first not yet finished), or null when all are done. */
export const nextLesson = (s: LearnState) => LESSONS.find((l) => !s.done[l.id]) || null;
export const pick = (b: Bi, lang: string) => (lang === "roman-hindi" ? b.hi : b.en);
