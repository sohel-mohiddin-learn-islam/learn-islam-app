import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { teacherClasses } from "./school";

/** A star rating (1 to 5) and short comment from a student of the class. Only enrolled students can write one. */
export type Review = { id: string; uid: string; name: string; stars: number; text?: string; createdAt: number; classId?: string; classTitle?: string };
const col = (cid: string) => collection(db, "classes", cid, "reviews");
export async function classReviews(cid: string): Promise<Review[]> { return (await getDocs(query(col(cid), limit(100)))).docs.map((d) => ({ id: d.id, classId: cid, ...d.data() }) as Review).sort((a, b) => b.createdAt - a.createdAt); }
export async function myReview(cid: string, uid: string): Promise<Review | null> { try { const d = await getDoc(doc(db, "classes", cid, "reviews", uid)); return d.exists() ? ({ id: d.id, ...d.data() } as Review) : null; } catch { return null; } }
export const saveReview = (cid: string, u: { uid: string; name: string }, stars: number, text: string) =>
  setDoc(doc(db, "classes", cid, "reviews", u.uid), { uid: u.uid, name: u.name.slice(0, 60), stars: Math.min(5, Math.max(1, Math.round(stars))), createdAt: Date.now(), ...(text.trim() ? { text: text.trim().slice(0, 300) } : {}) });
export const deleteReview = (cid: string, uid: string) => deleteDoc(doc(db, "classes", cid, "reviews", uid));
export const avg = (l: { stars: number }[]) => (l.length ? Math.round((l.reduce((a, r) => a + r.stars, 0) / l.length) * 10) / 10 : 0);
/** All the reviews of a scholar's classes, newest first. */
export async function scholarReviews(uid: string): Promise<Review[]> {
  const classes = (await teacherClasses(uid)).slice(0, 12);
  const all = await Promise.all(classes.map(async (c) => (await classReviews(c.id).catch(() => [])).map((r) => ({ ...r, classTitle: c.title }))));
  return all.flat().sort((a, b) => b.createdAt - a.createdAt);
}
