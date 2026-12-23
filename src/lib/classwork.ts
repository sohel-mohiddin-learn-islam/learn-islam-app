import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { pushTo } from "./notifications";
import type { SClass, Student } from "./school";

/* ---------- Homework and recitation ---------- */
export type Homework = { id: string; title: string; desc: string; kind: "text" | "audio" | "both" | "files"; dueAt: number; outOf: number; createdAt: number; teacherId: string };
export type HwFile = { url: string; name: string; type: "image" | "pdf" };
export type Sub = { id: string; uid: string; name: string; text?: string; audioUrl?: string; files?: HwFile[]; submittedAt: number; marks?: number; outOf?: number; feedback?: string; gradedAt?: number };
const hwCol = (cid: string) => collection(db, "classes", cid, "homework");
const mapD = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() }));

export async function createHomework(cid: string, h: Omit<Homework, "id" | "createdAt">) { return (await addDoc(hwCol(cid), { ...h, createdAt: Date.now() })).id; }
export async function classHomework(cid: string): Promise<Homework[]> { return (mapD(await getDocs(query(hwCol(cid), limit(60)))) as Homework[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function getHomework(cid: string, hid: string): Promise<Homework | null> { const d = await getDoc(doc(db, "classes", cid, "homework", hid)); return d.exists() ? ({ id: d.id, ...d.data() } as Homework) : null; }
export const deleteHomework = (cid: string, hid: string) => deleteDoc(doc(db, "classes", cid, "homework", hid));
export async function mySub(cid: string, hid: string, uid: string): Promise<Sub | null> { try { const d = await getDoc(doc(db, "classes", cid, "homework", hid, "subs", uid)); return d.exists() ? ({ id: d.id, ...d.data() } as Sub) : null; } catch { return null; } }
export async function allSubs(cid: string, hid: string): Promise<Sub[]> { return (mapD(await getDocs(query(collection(db, "classes", cid, "homework", hid, "subs"), limit(500)))) as Sub[]).sort((a, b) => a.submittedAt - b.submittedAt); }
export const submitHomework = (cid: string, hid: string, u: { uid: string; name: string }, v: { text?: string; audioUrl?: string; files?: HwFile[] }) =>
  setDoc(doc(db, "classes", cid, "homework", hid, "subs", u.uid), { uid: u.uid, name: u.name.slice(0, 80), submittedAt: Date.now(), ...(v.text?.trim() ? { text: v.text.trim().slice(0, 4000) } : {}), ...(v.audioUrl ? { audioUrl: v.audioUrl } : {}), ...(v.files?.length ? { files: v.files.slice(0, 4).map((x) => ({ url: x.url, name: x.name.slice(0, 80), type: x.type })) } : {}) });
export async function gradeSub(cid: string, hid: string, s: Sub, marks: number, outOf: number, feedback: string, title: string) {
  await updateDoc(doc(db, "classes", cid, "homework", hid, "subs", s.uid), { marks, outOf, feedback: feedback.trim().slice(0, 500), gradedAt: Date.now() });
  pushTo(s.uid, "📝 Homework checked", `Your teacher checked "${title}": ${marks}/${outOf}.`, `/school/homework/${cid}/${hid}`).catch(() => {});
}

/* ---------- Materials, announcements and replays ---------- */
export type Material = { id: string; kind: "note" | "file" | "link" | "replay" | "announcement"; title: string; body?: string; url?: string; createdAt: number; pinned?: boolean };
const mCol = (cid: string) => collection(db, "classes", cid, "materials");
export async function classMaterials(cid: string): Promise<Material[]> { return (mapD(await getDocs(query(mCol(cid), limit(100)))) as Material[]).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt); }
export async function addMaterial(cid: string, m: Omit<Material, "id" | "createdAt">) {
  const clean: any = { kind: m.kind, title: m.title.trim().slice(0, 120), createdAt: Date.now(), pinned: !!m.pinned };
  if (m.body?.trim()) clean.body = m.body.trim().slice(0, 3000); if (m.url) clean.url = m.url;
  return (await addDoc(mCol(cid), clean)).id;
}
export const deleteMaterial = (cid: string, id: string) => deleteDoc(doc(db, "classes", cid, "materials", id));
export const pinMaterial = (cid: string, id: string, pinned: boolean) => updateDoc(doc(db, "classes", cid, "materials", id), { pinned });

/** Tells every enrolled student. The push server allows about 60 a minute, so this is paced. */
export async function notifyClass(c: SClass, students: Student[], title: string, body: string, route: string, onProgress: (done: number, total: number) => void, stop: () => boolean = () => false) {
  const list = students.filter((s) => s.uid !== c.teacherId); let done = 0;
  for (const s of list) {
    if (stop()) break;
    await pushTo(s.uid, title, body, route); done++; onProgress(done, list.length);
    if (done < list.length) await new Promise((r) => setTimeout(r, 1050));
  }
  return done;
}
