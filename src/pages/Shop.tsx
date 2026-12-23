import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import Shell, { Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { SHOP_CATS, checkPendingShop, getPendingShop, listProducts, sellerNewOrders, type Product } from "@/lib/shop";

/** Marketplace: browse products from approved sellers. */
export default function Shop() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [items, setItems] = useState<Product[] | null>(null), [q, setQ] = useState(""), [cat, setCat] = useState(""), [msg, setMsg] = useState(""), [newOrders, setNewOrders] = useState(0);
  useEffect(() => { if (user) sellerNewOrders(user.uid).then(setNewOrders); }, [user?.uid]);
  useEffect(() => { listProducts().then(setItems).catch(() => setItems([])); }, []);
  useEffect(() => {
    if (!user || !getPendingShop()) return;
    let n = 0;
    const t = setInterval(async () => { n++; const r = await checkPendingShop().catch(() => "wait" as const); if (r === "paid") { clearInterval(t); setMsg("✅ Payment received. Your order is placed. See My orders."); } else if (r === "failed" || r === "none" || n > 60) clearInterval(t); }, 4000);
    return () => clearInterval(t);
  }, [user?.uid]);
  const shown = useMemo(() => (items || []).filter((p) => (!cat || p.category === cat) && (!q.trim() || (p.title + " " + p.shopName + " " + p.city).toLowerCase().includes(q.trim().toLowerCase()))), [items, q, cat]);
  return (
    <Shell title="Shop">
      <Hero><p className="text-2xl font-bold">🛍️ Shop</p><p className="text-sm text-white/70 mt-1">Buy from approved sellers, or start your own business here.</p>
        <div className="flex gap-2 flex-wrap mt-3"><button onClick={() => go("/shop/orders")} className="rounded-full bg-white/15 font-bold text-sm px-4 py-2">📦 My orders</button><button onClick={() => go("/shop/sell")} className="rounded-full bg-amber-400 text-black font-bold text-sm px-4 py-2">🏪 {newOrders > 0 ? "My shop" : "Start selling"}{newOrders > 0 && <span className="ml-2 rounded-full bg-red-500 text-white text-xs px-2 py-0.5">{newOrders} new order{newOrders > 1 ? "s" : ""}</span>}</button></div></Hero>
      {msg && <p className="rounded-xl bg-emerald-500/20 text-sm px-3 py-2 mb-3">{msg}</p>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, shops, cities" className={inputCls + " mb-2"} />
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">{["", ...SHOP_CATS].map((c) => <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${cat === c ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{c || "All"}</button>)}</div>
      {items === null && <p className="text-sm text-white/60">Loading…</p>}
      {items && !shown.length && <Card><p className="text-sm text-white/60">No products yet. Be the first seller!</p></Card>}
      <div className="grid grid-cols-2 gap-2">{shown.map((p) => (
        <Link key={p.id} href={`/shop/p/${p.id}`}><div className="rounded-2xl bg-white/[0.06] border border-white/10 overflow-hidden active:scale-[.98]">
          <div className="aspect-square bg-black/30">{p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl">🛍️</div>}</div>
          <div className="p-2.5"><p className="text-sm font-semibold line-clamp-2">{p.title}</p><p className="font-bold mt-1">₹{p.price}{p.mrp && p.mrp > p.price ? <span className="text-xs text-white/40 line-through ml-1.5">₹{p.mrp}</span> : null}</p><p className="text-[11px] text-white/50 truncate">{p.shopName}{p.city ? ` · ${p.city}` : ""}</p></div>
        </div></Link>
      ))}</div>
    </Shell>
  );
}
