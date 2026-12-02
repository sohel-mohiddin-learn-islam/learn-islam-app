import { addDoc, collection, doc, getDocs, limit, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { authedPost, checkPayment, startBrowserPayment } from "./ads";

export const TIP_AMOUNTS = [10, 20, 50, 100, 200];
export const CREATOR_SHARE = 0.8; // creator keeps 80%, the app keeps 20%
export const MIN_PAYOUT = 100;

export type Tip = { id: string; fromId: string; fromName: string; toId: string; toName: string; amount: number; creatorShare: number; paymentId: string; postId?: string; createdAt: number };
export type Payout = { id: string; uid: string; name: string; amount: number; upi: string; status: "pending" | "paid" | "rejected"; createdAt: number; note?: string };

const PENDING = "li_pending_tip";
export type PendingTip = { linkId: string; toId: string; toName: string; amount: number; postId?: string };
export const getPendingTip = (): PendingTip | null => { try { return JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { return null; } };
export const setPendingTip = (p: PendingTip | null) => { try { p ? localStorage.setItem(PENDING, JSON.stringify(p)) : localStorage.removeItem(PENDING); } catch { /* ignore */ } };

export async function startTip(user: { email?: string | null; displayName?: string | null }, to: { id: string; name: string }, amount: number, postId?: string) {
  const linkId = await startBrowserPayment(amount, `Tip for ${to.name}`, user.email, user.displayName, { kind: "tip", toId: to.id, toName: to.name, ...(postId ? { postId } : {}) });
  setPendingTip({ linkId, toId: to.id, toName: to.name, amount, postId });
  return linkId;
}

/** Waits for the payment, then records the tip. Returns true when saved. */
export async function finishTip(from: { uid: string; displayName?: string | null }): Promise<boolean> {
  const p = getPendingTip();
  if (!p) return false;
  const until = Date.now() + 10 * 60 * 1000;
  while (Date.now() < until) {
    const r = await checkPayment(p.linkId).catch(() => null);
    if (r?.paid && r.paymentId) {
      // Preferred: the server confirms the payment and writes the tip itself.
      const viaServer = await authedPost("/pay/confirm", { id: p.linkId }).then((x) => x?.ok === true).catch(() => false);
      if (viaServer) { setPendingTip(null); return true; }
      const tip: Omit<Tip, "id"> = { fromId: from.uid, fromName: from.displayName || "User", toId: p.toId, toName: p.toName, amount: p.amount, creatorShare: Math.floor(p.amount * CREATOR_SHARE), paymentId: r.paymentId, createdAt: Date.now(), ...(p.postId ? { postId: p.postId } : {}) };
      await addDoc(collection(db, "tips"), tip);
      setPendingTip(null);
      return true;
    }
    if (r && (r.status === "expired" || r.status === "cancelled")) { setPendingTip(null); return false; }
    if (!getPendingTip()) return false;
    await new Promise((res) => setTimeout(res, 3000));
  }
  return false;
}

const mapT = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() }));
export const getTipsReceived = async (uid: string): Promise<Tip[]> => (mapT(await getDocs(query(collection(db, "tips"), where("toId", "==", uid), limit(300)))) as Tip[]).sort((a, b) => b.createdAt - a.createdAt);
export const getMyPayouts = async (uid: string): Promise<Payout[]> => (mapT(await getDocs(query(collection(db, "payouts"), where("uid", "==", uid), limit(100)))) as Payout[]).sort((a, b) => b.createdAt - a.createdAt);
export const requestPayout = (p: Omit<Payout, "id" | "status" | "createdAt">) => addDoc(collection(db, "payouts"), { ...p, status: "pending", createdAt: Date.now() });
export async function getAllPayouts(): Promise<Payout[]> { return mapT(await getDocs(query(collection(db, "payouts"), orderBy("createdAt", "desc"), limit(100)))) as Payout[]; }
export const setPayoutStatus = (id: string, status: "paid" | "rejected", note = "") => updateDoc(doc(db, "payouts", id), { status, note });

/** Balance = creator's share of all tips, minus payouts that are pending or paid. */
export const balanceOf = (tips: Tip[], payouts: Payout[]) => tips.reduce((a, t) => a + t.creatorShare, 0) - payouts.filter((p) => p.status !== "rejected").reduce((a, p) => a + p.amount, 0);
