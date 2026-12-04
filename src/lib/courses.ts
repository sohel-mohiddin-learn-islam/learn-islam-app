import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { lread, lwrite } from "./local";

/* Courses made by scholars: lessons with an optional video link and a small quiz as homework. */
export type Course = { id: string; title: string; desc: string; lang: string; level: string; hostId: string; hostName: string; createdAt: number; lessonCount: number };
export type CQuiz = { q: string; o: string[]; a: number };
export type CLesson = { id: string; order: number; title: string; body: string; videoUrl?: string; quiz?: CQuiz[]; createdAt: number };
export type Enrollment = { uid: string; name: string; at: number; done: Record<string, number> };

const mapC = (d: any) => ({ id: d.id, ...d.data() }) as Course;
export async function getCourses(): Promise<Course[]> { return (await getDocs(query(collection(db, "courses"), limit(100)))).docs.map(mapC).sort((a, b) => b.createdAt - a.createdAt); }
export async function getCourse(id: string): Promise<Course | null> { const d = await getDoc(doc(db, "courses", id)); return d.exists() ? mapC(d) : null; }
export const createCourse = (c: Omit<Course, "id" | "createdAt" | "lessonCount">) => addDoc(collection(db, "courses"), { ...c, createdAt: Date.now(), lessonCount: 0 });
export const deleteCourse = (id: string) => deleteDoc(doc(db, "courses", id));
export async function getLessons(cid: string): Promise<CLesson[]> { return (await getDocs(query(collection(db, "courses", cid, "lessons"), limit(100)))).docs.map((d) => ({ id: d.id, ...d.data() }) as CLesson).sort((a, b) => a.order - b.order); }
export async function addLesson(cid: string, l: { title: string; body: string; videoUrl?: string; quiz?: CQuiz[] }, order: number) {
  await addDoc(collection(db, "courses", cid, "lessons"), { ...l, order, createdAt: Date.now() });
  await updateDoc(doc(db, "courses", cid), { lessonCount: order }).catch(() => {});
}
export async function deleteLesson(cid: string, lid: string, remaining: number) { await deleteDoc(doc(db, "courses", cid, "lessons", lid)); await updateDoc(doc(db, "courses", cid), { lessonCount: remaining }).catch(() => {}); }

export async function getEnrollment(cid: string, uid: string): Promise<Enrollment | null> { try { const d = await getDoc(doc(db, "courses", cid, "students", uid)); return d.exists() ? (d.data() as Enrollment) : null; } catch { return null; } }
export async function enroll(cid: string, uid: string, name: string) { await setDoc(doc(db, "courses", cid, "students", uid), { uid, name, at: Date.now(), done: {} }); rememberCourse(cid, true); }
export async function leaveCourse(cid: string, uid: string) { await deleteDoc(doc(db, "courses", cid, "students", uid)); rememberCourse(cid, false); }
export const markDone = (cid: string, uid: string, lid: string, score: number) => updateDoc(doc(db, "courses", cid, "students", uid), { [`done.${lid}`]: score });
export async function getStudents(cid: string): Promise<Enrollment[]> { return (await getDocs(query(collection(db, "courses", cid, "students"), limit(500)))).docs.map((d) => d.data() as Enrollment); }

/** Courses I joined are remembered on the phone, so "My courses" needs no special index. */
export const myCourseIds = (): string[] => lread<string[]>("li_mycourses", []);
function rememberCourse(cid: string, on: boolean) { const s = new Set(myCourseIds()); on ? s.add(cid) : s.delete(cid); lwrite("li_mycourses", Array.from(s)); }
