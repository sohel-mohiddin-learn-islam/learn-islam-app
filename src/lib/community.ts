import { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, orderBy, query, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

/* ---------- dua requests ---------- */
export type DuaReq = { id: string; uid: string; name: string; text: string; ameenCount: number; createdAt: number; mine?: boolean };
import { guardSend } from "./safety";
export const postDuaRequest = (r: { uid: string; name: string; text: string }) => (guardSend("dua", r.text, 3, 60000), addDoc(collection(db, "duaRequests"), { ...r, ameenCount: 0, createdAt: Date.now() }));
export async function getDuaRequests(me?: string): Promise<(DuaReq & { ameened: boolean })[]> {
  const s = await getDocs(query(collection(db, "duaRequests"), orderBy("createdAt", "desc"), limit(40)));
  const list = s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as DuaReq[];
  return Promise.all(list.map(async (r) => ({ ...r, ameened: me ? (await getDoc(doc(db, "duaRequests", r.id, "ameens", me)).catch(() => null))?.exists() === true : false })));
}
export async function toggleAmeen(id: string, uid: string, on: boolean) {
  const b = writeBatch(db); const m = doc(db, "duaRequests", id, "ameens", uid);
  if (on) { b.set(m, { at: Date.now() }); b.update(doc(db, "duaRequests", id), { ameenCount: increment(1) }); } else { b.delete(m); b.update(doc(db, "duaRequests", id), { ameenCount: increment(-1) }); }
  await b.commit();
}
export const deleteDuaRequest = (id: string) => deleteDoc(doc(db, "duaRequests", id));

/* ---------- study circles ---------- */
export type Circle = { id: string; name: string; goal: string; unit: string; target: number; ownerId: string; code: string; members: string[]; names: Record<string, string>; progress: Record<string, number>; createdAt: number };
const code = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
export async function createCircle(c: { name: string; goal: string; unit: string; target: number }, uid: string, myName: string) {
  const r = await addDoc(collection(db, "circles"), { ...c, ownerId: uid, code: code(), members: [uid], names: { [uid]: myName }, progress: { [uid]: 0 }, createdAt: Date.now() });
  return r.id;
}
export async function myCircles(uid: string) { return (await getDocs(query(collection(db, "circles"), where("members", "array-contains", uid)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as Circle[]; }
export async function joinByCode(c: string, uid: string, name: string): Promise<boolean> {
  const s = await getDocs(query(collection(db, "circles"), where("code", "==", c.trim().toUpperCase()), limit(1)));
  if (s.empty) return false; const d = s.docs[0];
  if ((d.data() as any).members.includes(uid)) return true;
  await updateDoc(d.ref, { members: arrayUnion(uid), [`names.${uid}`]: name, [`progress.${uid}`]: 0 });
  return true;
}
export const addProgress = (id: string, uid: string, n: number) => updateDoc(doc(db, "circles", id), { [`progress.${uid}`]: increment(n) });
export const leaveOrDeleteCircle = (id: string) => deleteDoc(doc(db, "circles", id));
void setDoc;

/* ---------- charity ---------- */
export type Campaign = { id: string; title: string; story: string; orgName: string; goal: number; raised: number; status: "active" | "closed"; createdAt: number };
export async function getCampaigns(): Promise<Campaign[]> { return (await getDocs(query(collection(db, "campaigns"), orderBy("createdAt", "desc"), limit(30)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })); }
export const createCampaign = (c: Omit<Campaign, "id" | "raised" | "createdAt" | "status">) => addDoc(collection(db, "campaigns"), { ...c, raised: 0, status: "active", createdAt: Date.now() });
export type Donation = { id: string; campaignId: string; campaignTitle: string; donorId: string; donorName: string; amount: number; paymentId: string; createdAt: number };
export const saveDonation = (d: Omit<Donation, "id" | "createdAt">) => addDoc(collection(db, "donations"), { ...d, createdAt: Date.now() });
export async function donationsFor(campaignId: string): Promise<Donation[]> { return (await getDocs(query(collection(db, "donations"), where("campaignId", "==", campaignId)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })); }
export async function recalcRaised(campaignId: string) { const t = (await donationsFor(campaignId)).reduce((a, d) => a + d.amount, 0); await updateDoc(doc(db, "campaigns", campaignId), { raised: t }); return t; }
export const closeCampaign = (id: string) => updateDoc(doc(db, "campaigns", id), { status: "closed" });
export async function myDonations(uid: string): Promise<Donation[]> { return (await getDocs(query(collection(db, "donations"), where("donorId", "==", uid)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })); }
