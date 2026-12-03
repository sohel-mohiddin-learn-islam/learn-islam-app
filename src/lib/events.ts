import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";

/* ---------- events: live online sessions and masjid events ---------- */
export type EventItem = { id: string; kind: "live" | "masjid"; title: string; desc: string; startAt: number; endAt: number; place: string; link: string; hostId: string; hostName: string; status: "pending" | "approved"; createdAt: number };
const mapE = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() })) as EventItem[];
export async function upcomingEvents(): Promise<EventItem[]> {
  const from = Date.now() - 6 * 3600000;
  return mapE(await getDocs(query(collection(db, "events"), where("status", "==", "approved"), where("endAt", ">=", from), limit(60)))).sort((a, b) => a.startAt - b.startAt);
}
export async function myEvents(uid: string) { return mapE(await getDocs(query(collection(db, "events"), where("hostId", "==", uid), limit(30)))).sort((a, b) => b.createdAt - a.createdAt); }
export async function pendingEvents() { return mapE(await getDocs(query(collection(db, "events"), where("status", "==", "pending"), limit(50)))).sort((a, b) => a.createdAt - b.createdAt); }
export const createEvent = (e: Omit<EventItem, "id" | "createdAt">) => addDoc(collection(db, "events"), { ...e, createdAt: Date.now() });
export const approveEvent = (id: string) => updateDoc(doc(db, "events", id), { status: "approved" });
export const deleteEvent = (id: string) => deleteDoc(doc(db, "events", id));

/* ---------- scholars ---------- */
export type Scholar = { uid: string; name: string; bio: string; photo?: string | null; addedAt: number };
export async function getScholars(): Promise<Scholar[]> { return (await getDocs(query(collection(db, "scholars"), limit(100)))).docs.map((d) => d.data() as Scholar); }
export async function isScholar(uid: string): Promise<boolean> { try { return (await getDoc(doc(db, "scholars", uid))).exists(); } catch { return false; } }
export const addScholar = (s: Scholar) => setDoc(doc(db, "scholars", s.uid), s);
export const removeScholar = (uid: string) => deleteDoc(doc(db, "scholars", uid));

/* ---------- invites ---------- */
export const INVITE_TIERS = [[1, "🌱", "First invite"], [5, "🌿", "5 friends"], [10, "🌳", "10 friends"], [25, "⭐", "25 friends"], [50, "🏆", "50 friends"]] as const;
export async function myInviteCode(uid: string): Promise<string> {
  const code = uid.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
  await updateDoc(doc(db, "users", uid), { inviteCode: code }).catch(() => {});
  return code;
}
export async function invitedCount(uid: string): Promise<number> { return (await getDocs(query(collection(db, "invites"), where("inviterId", "==", uid), limit(500)))).size; }
export async function myInviter(uid: string): Promise<string | null> { const d = await getDoc(doc(db, "invites", uid)); return d.exists() ? (d.data() as any).inviterId : null; }
/** Uses a friend's code. Each person can use one code, once. */
export async function useInviteCode(me: string, code: string): Promise<"ok" | "notfound" | "self" | "used"> {
  if (await myInviter(me)) return "used";
  const s = await getDocs(query(collection(db, "users"), where("inviteCode", "==", code.trim().toUpperCase()), limit(1)));
  if (s.empty) return "notfound";
  const inviterId = s.docs[0].id; if (inviterId === me) return "self";
  await setDoc(doc(db, "invites", me), { inviterId, inviteeId: me, at: Date.now() });
  return "ok";
}
