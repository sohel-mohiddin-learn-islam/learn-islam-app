import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type Challenge = {
  id: string; // week id, e.g. 2026-W48
  kind: "quiz" | "goal";
  title: string;
  question: string; // the question, or the goal text ("Read Surah Al-Kahf")
  options: string[]; // quiz only
  correct: number; // quiz only
  explanation: string;
  winners?: { uid: string; name: string; rank: number; points: number }[];
  winnerIds?: string[];
  createdAt: number;
};
export type Entry = { uid: string; name: string; photo: string | null; points: number; correct: boolean; at: number };

export const QUIZ_POINTS = 100;
export const GOAL_POINTS = 60;

/** ISO week id such as 2026-W48 (weeks start on Monday). */
export function weekIdOf(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((t.getTime() - y0.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, "0")}`;
}

export async function getRecentChallenges(n = 8): Promise<Challenge[]> {
  const snap = await getDocs(query(collection(db, "challenges"), orderBy("createdAt", "desc"), limit(n)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Challenge));
}
export async function getEntries(weekId: string): Promise<Entry[]> {
  const snap = await getDocs(query(collection(db, "challenges", weekId, "entries"), orderBy("points", "desc"), limit(50)));
  return snap.docs.map((d) => d.data() as Entry).sort((a, b) => b.points - a.points || a.at - b.at);
}
export async function getMyEntry(weekId: string, uid: string): Promise<Entry | null> {
  const d = await getDoc(doc(db, "challenges", weekId, "entries", uid));
  return d.exists() ? (d.data() as Entry) : null;
}
/** One answer per person per week (the rules refuse a second one). */
export const submitEntry = (weekId: string, e: Entry) => setDoc(doc(db, "challenges", weekId, "entries", e.uid), e);
export async function getMyWins(uid: string): Promise<Challenge[]> {
  const snap = await getDocs(query(collection(db, "challenges"), where("winnerIds", "array-contains", uid)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Challenge));
}

// ---- admin ----
export const saveChallenge = (c: Omit<Challenge, "winners" | "winnerIds">) => setDoc(doc(db, "challenges", c.id), c, { merge: true });
export async function announceWinners(weekId: string): Promise<Challenge["winners"]> {
  const list = (await getEntries(weekId)).filter((e) => e.points > 0).slice(0, 3);
  const winners = list.map((e, i) => ({ uid: e.uid, name: e.name, rank: i + 1, points: e.points }));
  await updateDoc(doc(db, "challenges", weekId), { winners, winnerIds: winners.map((w) => w.uid) });
  return winners;
}
