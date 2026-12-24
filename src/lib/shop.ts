import { addDoc, collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { authedPost, checkPayment } from "./ads";
import { pushTo } from "./notifications";
import { sendMessage } from "./chat";

export const SHOP_CATS = ["Books", "Attar & perfume", "Clothing", "Prayer items", "Food & dates", "Home & decor", "Electronics", "Kids", "Other"];
export type Seller = { uid: string; shopName: string; ownerName: string; phone: string; city: string; about: string; category: string; status: "pending" | "approved" | "blocked"; createdAt: number; note?: string };
export type Product = { id: string; sellerId: string; shopName: string; title: string; desc: string; price: number; mrp?: number; category: string; images: string[]; stock?: number; delivery: number; cod: boolean; online: boolean; city: string; status: "active" | "hidden" | "removed"; createdAt: number };
export type Issue = { text: string; at: number; status: "open" | "resolved"; note?: string };
export type OrderStatus = "placed" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type Order = { id: string; buyerId: string; buyerName: string; buyerPhone: string; address: string; sellerId: string; shopName: string; productId: string; title: string; image: string; qty: number; unit: number; delivery: number; total: number; method: "cod" | "online"; paymentId?: string; status: OrderStatus; feePct: number; sellerAmount: number; createdAt: number; note?: string; issue?: Issue; updatedAt?: number; deliveredAt?: any; buyerConfirmed?: boolean };
export type ShopPayout = { id: string; uid: string; name: string; amount: number; upi: string; status: "pending" | "paid" | "rejected"; createdAt: number; note?: string };

const mapD = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() }));

/* ---------- config (commission %) ---------- */
export async function getFeePct(): Promise<number> { try { const d = await getDoc(doc(db, "shopConfig", "main")); return Math.min(100, Math.max(0, Number(d.data()?.feePct) || 0)); } catch { return 0; } }
export const setFeePct = (n: number) => setDoc(doc(db, "shopConfig", "main"), { feePct: Math.min(100, Math.max(0, Math.round(n * 10) / 10)) }, { merge: true });
/** The admin app saves its own uid here so that new sellers can send the admin a phone alert. */
export const registerAdminUid = (uid: string) => setDoc(doc(db, "shopConfig", "main"), { adminUid: uid }, { merge: true }).catch(() => {});
const adminUidOf = async (): Promise<string> => { try { return String((await getDoc(doc(db, "shopConfig", "main"))).data()?.adminUid || ""); } catch { return ""; } };
/** Number of things that wait for the admin in the shop: new sellers, payout requests and open complaints. */
export async function shopAlerts(): Promise<number> {
  const c = async (q: any) => { try { return (await getCountFromServer(q)).data().count; } catch { return 0; } };
  const [a, b, d] = await Promise.all([c(query(collection(db, "sellers"), where("status", "==", "pending"))), c(query(collection(db, "shopPayouts"), where("status", "==", "pending"))), c(query(collection(db, "orders"), where("issue.status", "==", "open")))]);
  return a + b + d;
}
/** New orders waiting for this seller. */
export async function sellerNewOrders(uid: string): Promise<number> { try { return (await getCountFromServer(query(collection(db, "orders"), where("sellerId", "==", uid), where("status", "==", "placed")))).data().count; } catch { return 0; } }

/* ---------- sellers ---------- */
export async function getSeller(uid: string): Promise<Seller | null> { try { const d = await getDoc(doc(db, "sellers", uid)); return d.exists() ? ({ uid, ...d.data() } as Seller) : null; } catch { return null; } }
export async function applySeller(uid: string, f: Pick<Seller, "shopName" | "ownerName" | "phone" | "city" | "about" | "category">) {
  await setDoc(doc(db, "sellers", uid), { ...f, status: "pending", createdAt: Date.now() });
  adminUidOf().then((a) => { if (a) pushTo(a, "🏪 New seller application", `${f.shopName} (${f.ownerName}, ${f.city}) wants to become a seller.`, "/admin").catch(() => {}); });
}
export const welcomeText = (name: string) => `Assalamu alaikum wa rahmatullahi wa barakatuh ${name} 🌙\n\nCongratulations! 🎉 You have now become one of our beloved sellers of Learn Islam.\n\nBecome independent, inshaAllah. May Allah grant you success, barakah and halal rizq in your business. 🤲\n\nJazakAllahu khayran for supporting Learn Islam. We are always with you.\n\n— Learn Islam team`;
/** Approves a seller, sends the welcome message as a chat from the admin, and a phone alert. Returns true when the chat message was delivered. */
export async function approveSeller(s: Seller, adminUid: string): Promise<boolean> {
  await setSellerStatus(s.uid, "approved");
  pushTo(s.uid, "🎉 You are a Learn Islam seller", "Congratulations! Your shop is approved. Add your products now.", "/shop/sell").catch(() => {});
  try { await sendMessage(adminUid, s.uid, welcomeText(s.ownerName || s.shopName)); return true; } catch { return false; }
}
export const updateSeller = (uid: string, f: Partial<Pick<Seller, "shopName" | "phone" | "city" | "about">>) => updateDoc(doc(db, "sellers", uid), f as any);
export async function allSellers(): Promise<Seller[]> { return (mapD(await getDocs(query(collection(db, "sellers"), limit(300)))).map((x: any) => ({ ...x, uid: x.id })) as Seller[]).sort((a, b) => b.createdAt - a.createdAt); }
export const setSellerStatus = (uid: string, status: Seller["status"], note = "") => updateDoc(doc(db, "sellers", uid), { status, note });

/* ---------- products ---------- */
export async function listProducts(): Promise<Product[]> { return (mapD(await getDocs(query(collection(db, "products"), where("status", "==", "active"), limit(300)))) as Product[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function getProduct(id: string): Promise<Product | null> { try { const d = await getDoc(doc(db, "products", id)); return d.exists() ? ({ id, ...d.data() } as Product) : null; } catch { return null; } }
export async function myProducts(uid: string): Promise<Product[]> { return (mapD(await getDocs(query(collection(db, "products"), where("sellerId", "==", uid), limit(200)))) as Product[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function allProducts(): Promise<Product[]> { return (mapD(await getDocs(query(collection(db, "products"), limit(300)))) as Product[]).sort((a, b) => b.createdAt - a.createdAt); }
export const addProduct = (p: Omit<Product, "id" | "createdAt">) => addDoc(collection(db, "products"), { ...p, createdAt: Date.now() });
export const updateProduct = (id: string, patch: Partial<Product>) => updateDoc(doc(db, "products", id), patch as any);
export const deleteProduct = (id: string) => deleteDoc(doc(db, "products", id));

/* ---------- orders ---------- */
export async function myOrders(uid: string): Promise<Order[]> { return (mapD(await getDocs(query(collection(db, "orders"), where("buyerId", "==", uid), limit(200)))) as Order[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function sellerOrders(uid: string): Promise<Order[]> { return (mapD(await getDocs(query(collection(db, "orders"), where("sellerId", "==", uid), limit(300)))) as Order[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function allOrders(): Promise<Order[]> { return (mapD(await getDocs(query(collection(db, "orders"), limit(400)))) as Order[]).sort((a, b) => b.createdAt - a.createdAt); }

export async function placeCod(u: { uid: string; name: string }, p: Product, qty: number, phone: string, address: string) {
  const o = { buyerId: u.uid, buyerName: u.name, buyerPhone: phone, address, sellerId: p.sellerId, shopName: p.shopName, productId: p.id, title: p.title, image: p.images[0] || "", qty, unit: p.price, delivery: p.delivery, total: p.price * qty + p.delivery, method: "cod", status: "placed", feePct: 0, sellerAmount: 0, createdAt: Date.now() };
  // one cash-on-delivery order per product per day for each buyer (stops order spam against a seller)
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const oid = `${u.uid}_${p.id}_${day}`;
  try { await setDoc(doc(db, "orders", oid), o); } catch { throw new Error("You already ordered this product today, or you cannot order right now. See My orders."); }
  const r = { id: oid };
  pushTo(p.sellerId, "🛍️ New order", `${u.name} ordered ${qty} × ${p.title} (cash on delivery).`, "/shop/sell").catch(() => {});
  return r.id;
}
export async function setOrderStatus(o: Order, status: OrderStatus, note = "") {
  await updateDoc(doc(db, "orders", o.id), { status, note, updatedAt: Date.now(), ...(status === "delivered" ? { deliveredAt: serverTimestamp() } : {}) });
  pushTo(o.buyerId, "📦 Order update", `Your order "${o.title}" is now ${status}.`, "/shop/orders").catch(() => {});
}
export const confirmReceived = (id: string) => updateDoc(doc(db, "orders", id), { buyerConfirmed: true, updatedAt: Date.now() });
export const reportProduct = (uid: string, productId: string, reason: string) => setDoc(doc(db, "productReports", `${uid}_${productId}`), { reporterId: uid, productId, reason: reason.slice(0, 300), createdAt: Date.now() });
export async function allProductReports(): Promise<{ id: string; productId: string; reporterId: string; reason: string; createdAt: number }[]> { return mapD(await getDocs(query(collection(db, "productReports"), limit(200)))).sort((a: any, b: any) => b.createdAt - a.createdAt); }
export const deleteProductReport = (id: string) => deleteDoc(doc(db, "productReports", id));
export const cancelOrder = (id: string) => updateDoc(doc(db, "orders", id), { status: "cancelled", updatedAt: Date.now() });
export const reportIssue = (id: string, text: string) => updateDoc(doc(db, "orders", id), { issue: { text: text.slice(0, 500), at: Date.now(), status: "open" }, updatedAt: Date.now() });
export const resolveIssue = (o: Order, note: string, refund: boolean) => updateDoc(doc(db, "orders", o.id), { issue: { ...(o.issue as Issue), status: "resolved", note: note.slice(0, 500) }, ...(refund ? { status: "refunded" } : {}), updatedAt: Date.now() });

/* ---------- online payment (price is read from the database by the server) ---------- */
const PENDING = "li_pending_shop";
export type PendingShop = { linkId: string; productId: string; title: string; name: string; phone: string; address: string };
export const getPendingShop = (): PendingShop | null => { try { return JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { return null; } };
const setPendingShop = (p: PendingShop | null) => { try { p ? localStorage.setItem(PENDING, JSON.stringify(p)) : localStorage.removeItem(PENDING); } catch { /* ignore */ } };

export async function startShopPay(user: { email?: string | null; displayName?: string | null }, p: Product, qty: number, phone: string, address: string) {
  const r = await authedPost("/shop/create", { productId: p.id, qty, email: user.email, name: user.displayName });
  if (!r?.id || !r?.url) throw new Error(r?.error || "The payment server is not updated yet. Add the /shop/create route in the Worker.");
  try { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url: r.url }); } catch { window.open(r.url, "_blank"); }
  setPendingShop({ linkId: r.id, productId: p.id, title: p.title, name: user.displayName || "Buyer", phone, address });
  return r.id as string;
}
/** One check of the pending payment. "paid" = order saved. */
export async function checkPendingShop(): Promise<"paid" | "wait" | "failed" | "none"> {
  const p = getPendingShop();
  if (!p) return "none";
  const r = await checkPayment(p.linkId).catch(() => null);
  if (r?.paid && r.paymentId) {
    const ok = await authedPost("/shop/confirm", { id: p.linkId, name: p.name, phone: p.phone, address: p.address }).then((x) => x?.ok === true).catch(() => false);
    if (ok) {
      setPendingShop(null);
      getProduct(p.productId).then((pr) => { if (pr) pushTo(pr.sellerId, "🛍️ New paid order", `${p.name} paid online for "${pr.title}". Please confirm and ship it.`, "/shop/sell").catch(() => {}); });
      return "paid";
    }
    return "wait";
  }
  if (r && (r.status === "expired" || r.status === "cancelled")) { setPendingShop(null); return "failed"; }
  return "wait";
}

/* ---------- seller money ---------- */
export const HOLD_DAYS = 7;
const delMs = (o: Order) => (o.deliveredAt?.toMillis ? o.deliveredAt.toMillis() : Number(o.deliveredAt) || 0);
/** Safe to pay out: online, delivered, no open complaint, and the buyer confirmed OR 7 days passed since delivery. */
export const releasable = (o: Order) => o.method === "online" && o.status === "delivered" && o.issue?.status !== "open" && (!!o.buyerConfirmed || (delMs(o) > 0 && Date.now() - delMs(o) >= HOLD_DAYS * 864e5));
export const earned = (orders: Order[]) => orders.filter(releasable).reduce((a, o) => a + o.sellerAmount, 0);
/** Delivered online money still waiting for confirmation or the 7-day hold. */
export const holding = (orders: Order[]) => orders.filter((o) => o.method === "online" && o.status === "delivered" && !releasable(o) && o.issue?.status !== "open").reduce((a, o) => a + o.sellerAmount, 0);
export async function myShopPayouts(uid: string): Promise<ShopPayout[]> { return (mapD(await getDocs(query(collection(db, "shopPayouts"), where("uid", "==", uid), limit(100)))) as ShopPayout[]).sort((a, b) => b.createdAt - a.createdAt); }
export async function allShopPayouts(): Promise<ShopPayout[]> { return (mapD(await getDocs(query(collection(db, "shopPayouts"), limit(200)))) as ShopPayout[]).sort((a, b) => b.createdAt - a.createdAt); }
export const requestShopPayout = (p: Omit<ShopPayout, "id" | "status" | "createdAt">) => addDoc(collection(db, "shopPayouts"), { ...p, status: "pending", createdAt: Date.now() });
export const setShopPayout = (id: string, status: "paid" | "rejected", note = "") => updateDoc(doc(db, "shopPayouts", id), { status, note });
export const balanceShop = (orders: Order[], pays: ShopPayout[]) => earned(orders) - pays.filter((p) => p.status !== "rejected").reduce((a, p) => a + p.amount, 0);

/* ---------- banned buyers ---------- */
export const banBuyer = (uid: string, name: string, reason: string) => setDoc(doc(db, "shopBans", uid), { uid, name, reason: reason.slice(0, 200), at: Date.now() });
export const unbanBuyer = (uid: string) => deleteDoc(doc(db, "shopBans", uid));
export async function shopBans(): Promise<{ uid: string; name: string; reason: string }[]> { try { return (await getDocs(query(collection(db, "shopBans"), limit(200)))).docs.map((d) => d.data() as any); } catch { return []; } }
