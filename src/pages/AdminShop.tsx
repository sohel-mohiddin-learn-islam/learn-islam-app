import { useEffect, useState } from "react";
import { allOrders, allProducts, allSellers, allShopPayouts, getFeePct, resolveIssue, setFeePct, setSellerStatus, setShopPayout, updateProduct, type Order, type Product, type Seller, type ShopPayout } from "@/lib/shop";
import { pushTo } from "@/lib/notifications";

/** Admin: sellers, products, orders with complaints, payouts and the app fee. */
export default function AdminShop() {
  const [sec, setSec] = useState<"issues" | "sellers" | "products" | "orders" | "payouts" | "fee">("issues");
  const [sellers, setSellers] = useState<Seller[]>([]), [prods, setProds] = useState<Product[]>([]), [orders, setOrders] = useState<Order[]>([]), [pays, setPays] = useState<ShopPayout[]>([]), [fee, setFee] = useState(""), [msg, setMsg] = useState("");
  const [note, setNote] = useState<Record<string, string>>({});
  const load = () => { allSellers().then(setSellers).catch(() => {}); allProducts().then(setProds).catch(() => {}); allOrders().then(setOrders).catch(() => {}); allShopPayouts().then(setPays).catch(() => {}); getFeePct().then((n) => setFee(String(n))); };
  useEffect(load, []);
  const sellerOf = (id: string) => sellers.find((x) => x.uid === id);
  const issues = orders.filter((o) => o.issue?.status === "open");
  const tabs: [typeof sec, string, number][] = [["issues", "⚠️ Complaints", issues.length], ["sellers", "🏪 Sellers", sellers.filter((x) => x.status === "pending").length], ["products", "🛍️ Products", 0], ["orders", "📦 Orders", 0], ["payouts", "💸 Payouts", pays.filter((x) => x.status === "pending").length], ["fee", "% Fee", 0]];
  return (
    <div className="mt-3">
      <div className="flex gap-1.5 overflow-x-auto pb-2">{tabs.map(([k, l, n]) => <button key={k} onClick={() => setSec(k)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${sec === k ? "bg-primary text-primary-foreground font-semibold" : "bg-muted"}`}>{l}{n > 0 && <span className="ml-1 rounded-full bg-red-500 text-white px-1.5">{n}</span>}</button>)}</div>
      {msg && <p className="text-sm text-primary mb-2">{msg}</p>}
      {sec === "issues" && <>{!issues.length && <p className="text-sm text-foreground/60">No open complaints.</p>}{issues.map((o) => { const sl = sellerOf(o.sellerId); return (
        <div key={o.id} className="rounded-2xl border border-border p-3 mb-2 text-sm">
          <p className="font-semibold">{o.title} · ₹{o.total} · {o.method === "online" ? "PAID ONLINE" : "COD"}</p>
          <p className="text-xs text-foreground/60">Status: {o.status}{o.paymentId ? ` · Payment ${o.paymentId}` : ""}</p>
          <p className="mt-1 rounded-lg bg-amber-400/15 px-2 py-1.5">“{o.issue!.text}”</p>
          <p className="mt-2">Buyer: {o.buyerName} · <a className="underline" href={`tel:${o.buyerPhone}`}>{o.buyerPhone}</a></p>
          <p>Seller: {o.shopName} · {sl?.phone ? <a className="underline" href={`tel:${sl.phone}`}>{sl.phone}</a> : "—"}</p>
          <textarea value={note[o.id] || ""} onChange={(e) => setNote({ ...note, [o.id]: e.target.value })} rows={2} placeholder="Your note to both sides" className="w-full bg-muted rounded-xl px-3 py-2 mt-2 outline-none" />
          <div className="flex gap-2 mt-2 flex-wrap">
            <button onClick={async () => { await resolveIssue(o, note[o.id] || "Solved.", false).catch(() => setMsg("Failed")); [o.buyerId, o.sellerId].forEach((u) => pushTo(u, "✅ Order problem solved", `Admin solved the problem for "${o.title}".`, u === o.buyerId ? "/shop/orders" : "/shop/sell").catch(() => {})); load(); }} className="rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold">Mark solved</button>
            {o.method === "online" && <button onClick={async () => { if (confirm("Mark refunded? First refund the buyer in the Razorpay dashboard.")) { await resolveIssue(o, note[o.id] || "Refunded to the buyer.", true).catch(() => setMsg("Failed")); pushTo(o.buyerId, "💸 Refund", `Your payment for "${o.title}" is refunded.`, "/shop/orders").catch(() => {}); load(); } }} className="rounded-full bg-red-500 text-white px-3 py-1.5 text-xs font-semibold">Refunded</button>}
          </div></div>); })}</>}
      {sec === "sellers" && sellers.map((x) => (
        <div key={x.uid} className="rounded-2xl border border-border p-3 mb-2 text-sm">
          <p className="font-semibold">{x.shopName} <span className="text-xs text-foreground/50">· {x.status}</span></p><p className="text-xs">{x.ownerName} · {x.phone} · {x.city} · {x.category}</p><p className="text-xs text-foreground/70 mt-1">{x.about}</p>
          <div className="flex gap-2 mt-2">{x.status !== "approved" && <button onClick={async () => { await setSellerStatus(x.uid, "approved").catch(() => setMsg("Failed")); pushTo(x.uid, "🏪 Seller approved", "Your shop is approved. You can add products now.", "/shop/sell").catch(() => {}); load(); }} className="rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold">Approve</button>}{x.status !== "blocked" && <button onClick={async () => { const n = prompt("Reason (the seller will see it)") || ""; await setSellerStatus(x.uid, "blocked", n).catch(() => setMsg("Failed")); load(); }} className="rounded-full bg-red-500 text-white px-3 py-1.5 text-xs font-semibold">Block</button>}</div></div>))}
      {sec === "products" && prods.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border p-3 mb-2 text-sm flex gap-3"><img src={p.images[0]} alt="" className="w-14 h-14 rounded-lg object-cover" /><div className="flex-1 min-w-0"><p className="font-semibold truncate">{p.title}</p><p className="text-xs text-foreground/60">₹{p.price} · {p.shopName} · {p.status}</p>
          <button onClick={async () => { await updateProduct(p.id, { status: p.status === "removed" ? "active" : "removed" }).catch(() => setMsg("Failed")); load(); }} className="text-xs underline mt-1">{p.status === "removed" ? "Restore" : "Remove (rule break)"}</button></div></div>))}
      {sec === "orders" && orders.map((o) => <div key={o.id} className="rounded-2xl border border-border p-3 mb-2 text-xs"><p className="font-semibold text-sm">{o.title} × {o.qty} · ₹{o.total}</p><p>{o.buyerName} → {o.shopName} · {o.method} · {o.status}{o.issue ? ` · complaint ${o.issue.status}` : ""}</p></div>)}
      {sec === "payouts" && <>{!pays.length && <p className="text-sm text-foreground/60">No payout requests.</p>}{pays.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border p-3 mb-2 text-sm"><p className="font-semibold">{p.name} · ₹{p.amount}</p><p className="text-xs">UPI {p.upi} · {p.status}</p>
          {p.status === "pending" && <div className="flex gap-2 mt-2"><button onClick={async () => { await setShopPayout(p.id, "paid", "Paid").catch(() => setMsg("Failed")); pushTo(p.uid, "💸 Payout sent", `₹${p.amount} sent to ${p.upi}.`, "/shop/sell").catch(() => {}); load(); }} className="rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold">Mark paid</button><button onClick={async () => { await setShopPayout(p.id, "rejected", prompt("Reason") || "").catch(() => setMsg("Failed")); load(); }} className="rounded-full bg-red-500 text-white px-3 py-1.5 text-xs font-semibold">Reject</button></div>}</div>))}</>}
      {sec === "fee" && <div className="rounded-2xl border border-border p-3 text-sm"><p className="font-semibold">App fee on online orders (%)</p><p className="text-xs text-foreground/60 mb-2">0 = the seller keeps 100%. Applies to new online orders only. Cash-on-delivery orders have no fee.</p>
        <input value={fee} inputMode="decimal" onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, "").slice(0, 4))} className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <button onClick={async () => { await setFeePct(parseFloat(fee) || 0).then(() => setMsg("Saved.")).catch(() => setMsg("Failed")); load(); }} className="rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold mt-2">Save</button></div>}
    </div>
  );
}
