import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

// A creator's own list of words they do not want in comments on their reels.
const cache = new Map<string, { t: number; words: string[] }>();

export async function getCommentFilter(uid: string): Promise<string[]> {
  const c = cache.get(uid);
  if (c && Date.now() - c.t < 5 * 60000) return c.words;
  try {
    const s = await getDoc(doc(db, "commentFilters", uid));
    const words: string[] = s.exists() && Array.isArray(s.data().words) ? s.data().words.map((w: any) => String(w).toLowerCase()).filter(Boolean) : [];
    cache.set(uid, { t: Date.now(), words });
    return words;
  } catch {
    return [];
  }
}

export async function saveCommentFilter(uid: string, words: string[]): Promise<string[]> {
  const clean = Array.from(new Set(words.map((w) => w.trim().toLowerCase()).filter((w) => w.length > 1 && w.length <= 30))).slice(0, 50);
  await setDoc(doc(db, "commentFilters", uid), { words: clean });
  cache.set(uid, { t: Date.now(), words: clean });
  return clean;
}

export const matchesFilter = (text: string, words: string[]) => {
  if (!words.length) return false;
  const t = text.toLowerCase();
  return words.some((w) => t.includes(w));
};
