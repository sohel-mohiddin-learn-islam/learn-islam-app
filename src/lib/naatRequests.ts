import { addDoc, collection, deleteDoc, doc, getDocs, query, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { addNaat } from "./storyTools";
import { authedPost } from "./ads";

export const NAAT_PRICE = 50; // rupees per naat

export type NaatRequest = {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  artist: string;
  audioUrl: string;
  proofUrl: string;
  proofType: "image" | "video" | "audio";
  proofNote: string;
  writer: string;
  source: string;
  paymentId: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  reason?: string;
  refund?: "done" | "manual";
  createdAt: number;
};

const PENDING = "pending-naat-payment";
export type PendingNaat = { linkId: string; form: Omit<NaatRequest, "id" | "status" | "createdAt" | "paymentId"> };
export const getPendingNaat = (): PendingNaat | null => { try { return JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { return null; } };
export const setPendingNaat = (p: PendingNaat | null) => { try { p ? localStorage.setItem(PENDING, JSON.stringify(p)) : localStorage.removeItem(PENDING); } catch { /* ignore */ } };

export const createNaatRequest = (r: Omit<NaatRequest, "id" | "status" | "createdAt">) =>
  addDoc(collection(db, "naatRequests"), { ...r, status: "pending", createdAt: Date.now() });

const rows = (snap: any): NaatRequest[] => snap.docs.map((d: any) => ({ id: d.id, ...d.data() } as NaatRequest)).sort((a: NaatRequest, b: NaatRequest) => b.createdAt - a.createdAt);
export const getMyNaatRequests = async (uid: string) => rows(await getDocs(query(collection(db, "naatRequests"), where("ownerId", "==", uid))));
export const getAllNaatRequests = async () => rows(await getDocs(collection(db, "naatRequests")));

/** Approve: the naat joins the app library (Notes, Story music, Reel music). */
export async function approveNaatRequest(r: NaatRequest) {
  await addNaat({ title: r.title, artist: r.artist || r.ownerName, url: r.audioUrl, license: `Own work of ${r.ownerName} (proof checked by admin)`, ownerId: r.ownerId, ownerName: r.ownerName } as any);
  await updateDoc(doc(db, "naatRequests", r.id), { status: "approved" });
}

/** Reject: the ₹50 goes back. Tries the payment server first; if it can't, the admin refunds from the Razorpay dashboard. */
export async function rejectNaatRequest(r: NaatRequest, reason: string): Promise<"done" | "manual"> {
  let refund: "done" | "manual" = "manual";
  try { await authedPost("/pay/refund", { paymentId: r.paymentId }); refund = "done"; } catch { /* manual refund */ }
  await updateDoc(doc(db, "naatRequests", r.id), { status: "rejected", reason: reason.trim(), refund });
  return refund;
}
export const removeNaatRequest = (id: string) => deleteDoc(doc(db, "naatRequests", id));
