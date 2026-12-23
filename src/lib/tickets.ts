import { collection, doc, getDoc, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "./firebase";
import { forgetMyClasses } from "./school";
import { authedPost, checkPayment } from "./ads";

/* Paid sessions and paid classes. The price is set by the scholar; free is 0.
   Money goes to the app's Razorpay account; the scholar's share is tracked here and paid out by the admin. */
export const SCHOLAR_SHARE = 1; // scholars keep 100%, no commission
export type Ticket = { id: string; uid: string; targetKind: "event" | "class" | "book"; targetId: string; hostId: string; title: string; amount: number; paymentId: string; createdAt: number };

const PENDING = "li_pending_ticket";
export type PendingTicket = { linkId: string; kind: "event" | "class" | "book"; targetId: string; title: string; amount: number };
export const getPendingTicket = (): PendingTicket | null => { try { return JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { return null; } };
export const setPendingTicket = (p: PendingTicket | null) => { try { p ? localStorage.setItem(PENDING, JSON.stringify(p)) : localStorage.removeItem(PENDING); } catch { /* ignore */ } };

export type Quote = { inr: number; usd: number; rate: number };
/** Price in rupees and in dollars (the server reads the price from the database). */
export async function quoteTicket(kind: "event" | "class" | "book", targetId: string): Promise<Quote> {
  const r = await authedPost("/pay/ticket/create", { kind, targetId, quote: true });
  if (!r || typeof r.usd !== "number" || typeof r.inr !== "number") throw new Error("The payment server is not updated yet. In the Cloudflare Worker, add the route line for /pay/ticket/create, then deploy.");
  return r as Quote;
}
/** True when the phone looks like it is in India (so rupees are the default). */
export const looksIndian = () => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; return z === "Asia/Calcutta" || z === "Asia/Kolkata"; } catch { return true; } };

/** Starts a payment in rupees (UPI, cards, netbanking) or dollars (international cards). */
export async function startTicket(user: { email?: string | null; displayName?: string | null }, kind: "event" | "class" | "book", targetId: string, title: string, amount: number, currency: "INR" | "USD" = "INR", contact = "") {
  const { id, url } = await authedPost("/pay/ticket/create", { kind, targetId, currency, email: user.email, name: user.displayName, ...(contact ? { contact } : {}) });
  try { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url }); } catch { window.open(url, "_blank"); }
  setPendingTicket({ linkId: id, kind, targetId, title, amount });
  return id;
}

/** Checks the pending payment once. "paid" = ticket saved, "wait" = not paid yet, "failed" = expired or cancelled. */
export async function checkPendingTicket(): Promise<"paid" | "wait" | "failed" | "none"> {
  const p = getPendingTicket();
  if (!p) return "none";
  const r = await checkPayment(p.linkId).catch(() => null);
  if (r?.paid && r.paymentId) {
    const ok = await authedPost("/pay/ticket", { id: p.linkId }).then((x) => x?.ok === true).catch(() => false);
    if (ok) { forgetMyClasses(); setPendingTicket(null); return "paid"; }
    return "wait";
  }
  if (r && (r.status === "expired" || r.status === "cancelled")) { setPendingTicket(null); return "failed"; }
  return "wait";
}

const mapT = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() })) as Ticket[];
export const myTickets = async (uid: string) => mapT(await getDocs(query(collection(db, "tickets"), where("uid", "==", uid), limit(300))));
export const hostTickets = async (hostId: string) => mapT(await getDocs(query(collection(db, "tickets"), where("hostId", "==", hostId), limit(500)))).sort((a, b) => b.createdAt - a.createdAt);
export async function hasTicket(uid: string, targetId: string) { try { return (await getDoc(doc(db, "tickets", `${uid}_${targetId}`))).exists(); } catch { return false; } }
