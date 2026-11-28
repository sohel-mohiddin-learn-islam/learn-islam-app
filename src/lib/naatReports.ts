import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";
import { auth } from "./firebase";

export const TAKEDOWN_EMAIL = "sohelsk9032899952@gmail.com";

export type NaatReport = { id: string; reporterId: string; naatId?: string; title: string; url: string; reason: string; createdAt: number };

/** Anyone can report a naat they believe is copied or not the uploader's own. */
export async function reportNaat(n: { id?: string; title: string; url: string }) {
  const u = auth.currentUser;
  if (!u) { alert("Please sign in to report."); return; }
  const reason = prompt("Why are you reporting this naat?\n(e.g. it is copied from someone else / not the uploader's own)");
  if (!reason || !reason.trim()) return;
  try {
    await addDoc(collection(db, "naatReports"), { reporterId: u.uid, naatId: n.id || "", title: n.title, url: n.url, reason: reason.trim().slice(0, 300), createdAt: Date.now() });
    alert("Thank you. The admin will review this naat and remove it if it is not the uploader's own.");
  } catch { alert("Could not send the report. Try again."); }
}

export const getNaatReports = async (): Promise<NaatReport[]> => {
  const snap = await getDocs(collection(db, "naatReports"));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as NaatReport)).sort((a, b) => b.createdAt - a.createdAt);
};
export const dismissNaatReport = (id: string) => deleteDoc(doc(db, "naatReports", id));

/** Takedown: removes the track (by url) from the library and clears every report about it. */
export async function takeDownNaat(url: string) {
  const lib = await getDocs(query(collection(db, "naats"), where("url", "==", url)));
  await Promise.all(lib.docs.map((d) => deleteDoc(d.ref)));
  const reps = await getDocs(query(collection(db, "naatReports"), where("url", "==", url)));
  await Promise.all(reps.docs.map((d) => deleteDoc(d.ref)));
}
