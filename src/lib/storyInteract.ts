import { collection, doc, getCountFromServer, getDoc, getDocs, limit, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type StoryRef = { owner: string; id: string; closeOnly: boolean };
const col = (r: StoryRef, sub: "votes" | "asks") => collection(db, "users", r.owner, r.closeOnly ? "closeStories" : "stories", r.id, sub);

/** One vote per person per sticker; it cannot be changed. */
export async function myVote(r: StoryRef, uid: string, ov: string): Promise<number | null> {
  try { const d = await getDoc(doc(col(r, "votes"), `${uid}_${ov}`)); return d.exists() ? Number(d.data().choice) : null; } catch { return null; }
}
export const castVote = (r: StoryRef, uid: string, ov: string, choice: number) => setDoc(doc(col(r, "votes"), `${uid}_${ov}`), { uid, ov, choice, at: Date.now() });
export async function voteCounts(r: StoryRef, ov: string, n: number): Promise<number[]> {
  return Promise.all(Array.from({ length: n }, (_, i) => getCountFromServer(query(col(r, "votes"), where("ov", "==", ov), where("choice", "==", i))).then((s) => s.data().count).catch(() => 0)));
}

export type Ask = { id: string; uid: string; name: string; ov: string; text: string; at: number };
export async function myAsk(r: StoryRef, uid: string, ov: string): Promise<string | null> {
  try { const d = await getDoc(doc(col(r, "asks"), `${uid}_${ov}`)); return d.exists() ? String(d.data().text) : null; } catch { return null; }
}
export const sendAsk = (r: StoryRef, u: { uid: string; name: string }, ov: string, text: string) =>
  setDoc(doc(col(r, "asks"), `${u.uid}_${ov}`), { uid: u.uid, name: u.name, ov, text: text.trim().slice(0, 200), at: Date.now() });
export async function getAsks(r: StoryRef): Promise<Ask[]> {
  const s = await getDocs(query(col(r, "asks"), limit(200)));
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Ask)).sort((a, b) => b.at - a.at);
}

/** Next date of a Hijri month and day (local midnight), using the phone's own Islamic calendar. null if the phone cannot do it. */
export function nextHijri(month: number, day: number): number | null {
  try {
    const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric" });
    for (let i = 0; i < 400; i++) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
      const p = f.formatToParts(d); const m = Number(p.find((x) => x.type === "month")?.value), dd = Number(p.find((x) => x.type === "day")?.value);
      if (m === month && dd === day && d.getTime() > Date.now()) return d.getTime();
    }
  } catch { /* not supported */ }
  return null;
}
export const COUNTDOWNS: { label: string; m: number; d: number }[] = [
  { label: "Ramadan", m: 9, d: 1 }, { label: "Eid ul-Fitr", m: 10, d: 1 }, { label: "Eid ul-Adha", m: 12, d: 10 }, { label: "Islamic New Year", m: 1, d: 1 }, { label: "Ashura", m: 1, d: 10 },
];

// A few well known verses and sayings (Arabic with its meaning and where it is from)
export const VERSES: { ar: string; en: string; ref: string }[] = [
  { ar: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", en: "Indeed, with hardship comes ease.", ref: "Quran 94:6" },
  { ar: "فَاذْكُرُونِي أَذْكُرْكُمْ", en: "So remember Me; I will remember you.", ref: "Quran 2:152" },
  { ar: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", en: "Surely in the remembrance of Allah do hearts find rest.", ref: "Quran 13:28" },
  { ar: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ", en: "Indeed, Allah is with the patient.", ref: "Quran 2:153" },
  { ar: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", en: "Allah is sufficient for us, and He is the best disposer of affairs.", ref: "Quran 3:173" },
  { ar: "وَقُل رَّبِّ زِدْنِي عِلْمًا", en: "And say: My Lord, increase me in knowledge.", ref: "Quran 20:114" },
  { ar: "رَبِّ اشْرَحْ لِي صَدْرِي", en: "My Lord, expand for me my chest.", ref: "Quran 20:25" },
  { ar: "لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا", en: "Do not grieve; indeed Allah is with us.", ref: "Quran 9:40" },
  { ar: "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ", en: "And your Lord is going to give you, and you will be satisfied.", ref: "Quran 93:5" },
  { ar: "فَإِنِّي قَرِيبٌ", en: "Indeed, I am near.", ref: "Quran 2:186" },
  { ar: "الدُّعَاءُ هُوَ الْعِبَادَةُ", en: "Dua is worship.", ref: "Hadith, Tirmidhi" },
];

/** Reach of my stories posted in the last 7 days: how many stories, views and likes. */
export async function weekInsights(owner: string): Promise<{ stories: number; views: number; likes: number }> {
  const since = Date.now() - 7 * 86400000;
  let stories = 0, views = 0, likes = 0;
  for (const c of ["stories", "closeStories"] as const) {
    const s = await getDocs(query(collection(db, "users", owner, c), where("createdAt", ">", since), limit(60))).catch(() => null);
    if (!s) continue;
    const docs = s.docs.filter((d) => (d.data() as any).createdAt <= Date.now());
    stories += docs.length;
    const r = await Promise.all(docs.map((d) => Promise.all([
      getCountFromServer(collection(db, "users", owner, c, d.id, "views")).then((x) => x.data().count).catch(() => 0),
      getCountFromServer(query(collection(db, "users", owner, c, d.id, "views"), where("liked", "==", true))).then((x) => x.data().count).catch(() => 0),
    ])));
    r.forEach(([v, l]) => { views += v; likes += l; });
  }
  return { stories, views, likes };
}
