import { collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, query, setDoc, updateDoc, where, addDoc } from "firebase/firestore";
import { db } from "./firebase";
import { createEvent, type EventItem } from "./events";
import { pushTo } from "./notifications";

/* ---------- Islamic School: classes, digital ID, automatic attendance ---------- */
export type SClass = { id: string; title: string; desc: string; teacherId: string; teacherName: string; schedule: string; fee: number; active: boolean; createdAt: number; coTeachers?: string[]; coNames?: Record<string, string> };
/** The class owner or one of the co-teachers (the teaching team). */
export const isTeacherOf = (c: { teacherId: string; coTeachers?: string[] } | null | undefined, uid?: string | null) => !!c && !!uid && (c.teacherId === uid || !!c.coTeachers?.includes(uid));
export type Student = { id: string; uid: string; name: string; photo?: string; enrolledAt: number; paid?: boolean };
export type Attend = { id: string; uid: string; name: string; eventId: string; firstJoin: number; lastSeen: number; mins?: number; manual?: boolean };

const mapC = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() }));
export const listClasses = async () => (mapC(await getDocs(query(collection(db, "classes"), limit(100)))) as SClass[]).filter((c) => c.active !== false).sort((a, b) => b.createdAt - a.createdAt);
export async function teacherClasses(uid: string): Promise<SClass[]> {
  const [a, b] = await Promise.all([getDocs(query(collection(db, "classes"), where("teacherId", "==", uid), limit(50))), getDocs(query(collection(db, "classes"), where("coTeachers", "array-contains", uid), limit(50))).catch(() => null)]);
  const m = new Map<string, SClass>(); [...mapC(a), ...(b ? mapC(b) : [])].forEach((x: any) => m.set(x.id, x));
  return Array.from(m.values()).sort((x, y) => y.createdAt - x.createdAt);
}
export const setCoTeachers = (cid: string, uids: string[], names: Record<string, string>) => updateDoc(doc(db, "classes", cid), { coTeachers: uids.slice(0, 6), coNames: names });
export async function getClass(id: string): Promise<SClass | null> { const d = await getDoc(doc(db, "classes", id)); return d.exists() ? ({ id: d.id, ...d.data() } as SClass) : null; }
export const createClass = (c: Omit<SClass, "id" | "createdAt">) => addDoc(collection(db, "classes"), { ...c, createdAt: Date.now() });
export const setClassActive = (id: string, active: boolean) => updateDoc(doc(db, "classes", id), { active });
export const deleteClass = (id: string) => deleteDoc(doc(db, "classes", id));

export async function getStudent(cid: string, uid: string): Promise<Student | null> { try { const d = await getDoc(doc(db, "classes", cid, "students", uid)); return d.exists() ? ({ id: d.id, ...d.data() } as Student) : null; } catch { return null; } }
export const classStudents = async (cid: string) => (mapC(await getDocs(query(collection(db, "classes", cid, "students"), limit(500)))) as Student[]).sort((a, b) => a.name.localeCompare(b.name));
export const joinFreeClass = (cid: string, u: { uid: string; displayName?: string | null; photoURL?: string | null }) => (forgetMyClasses(), setDoc(doc(db, "classes", cid, "students", u.uid), { uid: u.uid, name: u.displayName || "Student", photo: u.photoURL || "", enrolledAt: Date.now() }));
export const leaveClass = (cid: string, uid: string) => (forgetMyClasses(), deleteDoc(doc(db, "classes", cid, "students", uid)));
/** Classes this student is enrolled in (checks each class; the school is small so this is cheap). */
let mcCache: { uid: string; at: number; v: SClass[] } | null = null;
export const forgetMyClasses = () => { mcCache = null; };
/** Classes this student is in. Cached for 5 minutes so thousands of students opening the School page do not each cost ~100 reads. */
export async function myClasses(uid: string): Promise<SClass[]> {
  if (mcCache && mcCache.uid === uid && Date.now() - mcCache.at < 300000) return mcCache.v;
  const all = await listClasses(); const flags: boolean[] = [];
  for (let i = 0; i < all.length; i += 10) flags.push(...(await Promise.all(all.slice(i, i + 10).map((c) => getStudent(c.id, uid).then((s) => !!s)))));
  const v = all.filter((_, i) => flags[i]); mcCache = { uid, at: Date.now(), v }; return v;
}

/** Sessions of a class are normal live events with a classId, so the live room is reused. */
export async function classSessions(cid: string): Promise<EventItem[]> { return (mapC(await getDocs(query(collection(db, "events"), where("classId", "==", cid), where("status", "==", "approved"), limit(100)))) as EventItem[]).sort((a, b) => a.startAt - b.startAt); }
export function createSession(c: SClass, title: string, startAt: number, mins: number, host?: { uid: string; name: string }) {
  const h = host || { uid: c.teacherId, name: c.teacherName };
  // the rest of the teaching team joins the session as co-scholars automatically
  const team = [c.teacherId, ...(c.coTeachers || [])].filter((u) => u !== h.uid);
  const names: Record<string, string> = {}; team.forEach((u) => { names[u] = u === c.teacherId ? c.teacherName : c.coNames?.[u] || "Scholar"; });
  return createEvent({ kind: "live", title, desc: `Class: ${c.title}`, startAt, endAt: startAt + mins * 60000, place: "", link: "", hostId: h.uid, hostName: h.name, status: "approved", classId: c.id, ...(team.length ? { coHosts: team.slice(0, 6), coHostNames: names } : {}) });
}


/* ---------- attendance ---------- */
/** Called when a student is inside the live room. First call marks them present, later calls keep "last seen" fresh. */
const seenAt = new Map<string, number>();
/** First call creates the record; later pings only write (no read), which keeps a class of thousands cheap. */
export async function markPresent(cid: string, eventId: string, u: { uid: string; displayName?: string | null }) {
  const ref = doc(db, "classes", cid, "attendance", `${eventId}_${u.uid}`);
  const now = Date.now(), key = ref.path;
  let first = seenAt.get(key);
  if (!first) {
    const cur = await getDoc(ref);
    if (!cur.exists()) { await setDoc(ref, { uid: u.uid, name: u.displayName || "Student", eventId, firstJoin: now, lastSeen: now, mins: 0 }); seenAt.set(key, now); return; }
    first = (cur.data() as any).firstJoin || now; seenAt.set(key, first!);
  }
  await updateDoc(ref, { lastSeen: now, mins: Math.max(0, Math.round((now - first!) / 60000)) });
}
/** Live list for the teacher: updates by itself while the class is going on. */
export const watchAttendance = (cid: string, eventId: string, cb: (a: Attend[]) => void, err?: () => void) =>
  onSnapshot(query(collection(db, "classes", cid, "attendance"), where("eventId", "==", eventId)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Attend)), () => err?.());
export const setManual = (cid: string, eventId: string, s: { uid: string; name: string }, present: boolean) => {
  const ref = doc(db, "classes", cid, "attendance", `${eventId}_${s.uid}`);
  return present ? setDoc(ref, { uid: s.uid, name: s.name, eventId, firstJoin: Date.now(), lastSeen: Date.now(), mins: 0, manual: true }) : deleteDoc(ref);
};
/** One student's attendance in one class. */
export async function myAttendance(cid: string, uid: string): Promise<Attend[]> { return mapC(await getDocs(query(collection(db, "classes", cid, "attendance"), where("uid", "==", uid), limit(300)))) as Attend[]; }

/* ---------- digital ID ---------- */
/** Same ID every time for the same account: LIS- plus six letters/numbers made from the account id. */
export function schoolId(uid: string) { let h = 2166136261; for (let i = 0; i < uid.length; i++) { h ^= uid.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return "LIS-" + h.toString(36).toUpperCase().padStart(7, "0").slice(-6); }

/* ---------- "Call students" ---------- */
/** Sends "school time" to every enrolled student. The push server allows about 60 a minute, so we pace it. */
export async function callStudents(c: SClass, e: EventItem, students: Student[], onProgress: (done: number, total: number) => void, stop: () => boolean) {
  const list = students.filter((s) => s.uid !== c.teacherId);
  let done = 0;
  for (const s of list) {
    if (stop()) break;
    await pushTo(s.uid, "📚 School time!", `${c.teacherName} is calling: "${e.title}" is starting. Come to class now.`, `/live/${e.id}`);
    done++; onProgress(done, list.length);
    if (done < list.length) await new Promise((r) => setTimeout(r, 1050));
  }
  return done;
}
