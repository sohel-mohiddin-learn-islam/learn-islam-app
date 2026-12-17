import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

/* Digital books by scholars, free or paid. A paid book's file link is private: only the author and buyers can read it. */
export type Book = { id: string; title: string; author: string; authorId: string; desc: string; category: string; lang: string; price: number; url?: string; fileName?: string; createdAt: number };
export type BookReport = { id: string; bookId: string; title: string; authorId: string; reporterId: string; reporterName: string; reason: string; note: string; createdAt: number };
export const REPORT_REASONS = ["Wrong or misleading content", "Against Islamic teaching", "Copyright / stolen book", "File is broken or empty", "Offensive or harmful", "Other"];
export const MAX_DOC_MB = 10;
export const BOOK_CATS = ["Quran", "Hadith", "Fiqh", "Seerah", "Aqeedah", "Dua & Dhikr", "Kids", "Other"];
export const listBooks = async () => (await getDocs(query(collection(db, "books"), limit(200)))).docs.map((d) => ({ id: d.id, ...d.data() }) as Book).sort((a, b) => b.createdAt - a.createdAt);
export async function addBook(b: Omit<Book, "id" | "createdAt" | "url"> & { url: string }) {
  const { url, ...pub } = b;
  Object.keys(pub).forEach((k) => (pub as any)[k] === undefined && delete (pub as any)[k]);
  const data: any = { ...pub, createdAt: Date.now(), ...(b.price > 0 ? {} : { url }) };
  const ref = await addDoc(collection(db, "books"), data);
  if (b.price > 0) await setDoc(doc(db, "books", ref.id, "private", "file"), { url });
  return ref;
}
export const deleteBook = (id: string) => deleteDoc(doc(db, "books", id));

/* ---- reports: any reader can report a book; the admin decides ---- */
export const reportBook = (b: Book, u: { uid: string; displayName?: string | null }, reason: string, note: string) =>
  setDoc(doc(db, "bookReports", `${b.id}_${u.uid}`), { bookId: b.id, title: b.title, authorId: b.authorId, reporterId: u.uid, reporterName: u.displayName || "User", reason, note: note.trim().slice(0, 300), createdAt: Date.now() });
export const listBookReports = async () => (await getDocs(query(collection(db, "bookReports"), limit(300)))).docs.map((d) => ({ id: d.id, ...d.data() }) as BookReport).sort((a, b) => b.createdAt - a.createdAt);
export async function dismissBookReports(bookId: string) { const s = await getDocs(query(collection(db, "bookReports"), where("bookId", "==", bookId), limit(300))); await Promise.all(s.docs.map((d) => deleteDoc(d.ref))); }
/** Removes the book and all reports about it. */
export async function removeReportedBook(bookId: string) { await dismissBookReports(bookId); await deleteDoc(doc(db, "books", bookId)); }
export async function myReportedIds(uid: string): Promise<string[]> { try { return (await getDocs(query(collection(db, "bookReports"), where("reporterId", "==", uid), limit(200)))).docs.map((d) => (d.data() as any).bookId); } catch { return []; } }
export async function bookUrl(id: string): Promise<string> { try { const d = await getDoc(doc(db, "books", id, "private", "file")); return d.exists() ? ((d.data() as any).url as string) : ""; } catch { return ""; } }
