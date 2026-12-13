import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/* Digital books by scholars, free or paid. A paid book's file link is private: only the author and buyers can read it. */
export type Book = { id: string; title: string; author: string; authorId: string; desc: string; category: string; lang: string; price: number; url?: string; createdAt: number };
export const BOOK_CATS = ["Quran", "Hadith", "Fiqh", "Seerah", "Aqeedah", "Dua & Dhikr", "Kids", "Other"];
export const listBooks = async () => (await getDocs(query(collection(db, "books"), limit(200)))).docs.map((d) => ({ id: d.id, ...d.data() }) as Book).sort((a, b) => b.createdAt - a.createdAt);
export async function addBook(b: Omit<Book, "id" | "createdAt" | "url"> & { url: string }) {
  const { url, ...pub } = b;
  const data: any = { ...pub, createdAt: Date.now(), ...(b.price > 0 ? {} : { url }) };
  const ref = await addDoc(collection(db, "books"), data);
  if (b.price > 0) await setDoc(doc(db, "books", ref.id, "private", "file"), { url });
  return ref;
}
export const deleteBook = (id: string) => deleteDoc(doc(db, "books", id));
export async function bookUrl(id: string): Promise<string> { try { const d = await getDoc(doc(db, "books", id, "private", "file")); return d.exists() ? ((d.data() as any).url as string) : ""; } catch { return ""; } }
