import { addDoc, collection, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { pushTo } from "./notifications";

/* Pakistan: pay by Easypaisa, JazzCash or bank transfer. The admin checks the transaction and approves; approval unlocks the item. */
export type PkMethod = { name: string; title: string; number: string };
export type PkConfig = { enabled: boolean; methods: PkMethod[]; pkrPerInr: number; note: string };
export type PkPayment = { id: string; uid: string; name: string; kind: "event" | "class" | "book"; targetId: string; title: string; hostId: string; priceInr: number; amountPkr: number; method: string; trxId: string; note: string; proofUrl?: string; status: "pending" | "approved" | "rejected"; reason?: string; createdAt: number };

export const DEFAULT_PK: PkConfig = { enabled: false, methods: [], pkrPerInr: 3.3, note: "" };
export async function getPkConfig(): Promise<PkConfig> { try { const d = await getDoc(doc(db, "pkConfig", "main")); return d.exists() ? { ...DEFAULT_PK, ...(d.data() as any) } : DEFAULT_PK; } catch { return DEFAULT_PK; } }
export const savePkConfig = (c: PkConfig) => setDoc(doc(db, "pkConfig", "main"), c);
export const pkrFor = (inr: number, rate: number) => Math.ceil(inr * rate / 10) * 10; // rounded up to the next 10 rupees

const coll = { event: "events", class: "classes", book: "books" } as const;
/** Who gets the money (needed for the scholar's share when the admin approves). */
export async function hostOf(kind: "event" | "class" | "book", id: string): Promise<string> { const d = await getDoc(doc(db, coll[kind], id)); const x: any = d.data() || {}; return x.hostId || x.teacherId || x.authorId || ""; }

export async function submitPk(p: Omit<PkPayment, "id" | "status" | "createdAt">) {
  const data: any = { ...p, status: "pending", createdAt: Date.now() }; Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  return addDoc(collection(db, "manualPayments"), data);
}
export async function myPkFor(uid: string, targetId: string): Promise<PkPayment[]> { try { return (await getDocs(query(collection(db, "manualPayments"), where("uid", "==", uid), where("targetId", "==", targetId), limit(10)))).docs.map((d) => ({ id: d.id, ...d.data() }) as PkPayment).sort((a, b) => b.createdAt - a.createdAt); } catch { return []; } }
export async function listPk(status: "pending" | "approved" | "rejected" = "pending"): Promise<PkPayment[]> { return (await getDocs(query(collection(db, "manualPayments"), where("status", "==", status), limit(200)))).docs.map((d) => ({ id: d.id, ...d.data() }) as PkPayment).sort((a, b) => b.createdAt - a.createdAt); }

const route = (p: PkPayment) => (p.kind === "class" ? `/school/class/${p.targetId}` : p.kind === "book" ? "/books" : "/events");
/** Admin approves: the same ticket a card payment would create is written, and for a class the student is enrolled. */
export async function approvePk(p: PkPayment) {
  await setDoc(doc(db, "tickets", `${p.uid}_${p.targetId}`), { uid: p.uid, targetKind: p.kind, targetId: p.targetId, hostId: p.hostId, title: p.title, amount: p.priceInr, paymentId: `pk_${p.id}`, currency: "PKR", createdAt: Date.now() });
  if (p.kind === "class") await setDoc(doc(db, "classes", p.targetId, "students", p.uid), { uid: p.uid, name: p.name, photo: "", enrolledAt: Date.now(), paid: true });
  await updateDoc(doc(db, "manualPayments", p.id), { status: "approved", decidedAt: Date.now() });
  pushTo(p.uid, "✅ Payment approved", `${p.title} is unlocked. Open the app to start.`, route(p)).catch(() => {});
}
export async function rejectPk(p: PkPayment, reason: string) {
  await updateDoc(doc(db, "manualPayments", p.id), { status: "rejected", reason: reason.slice(0, 150), decidedAt: Date.now() });
  pushTo(p.uid, "Payment not approved", `${p.title}: ${reason || "we could not find your payment. Please check the transaction ID and try again."}`, route(p)).catch(() => {});
}
