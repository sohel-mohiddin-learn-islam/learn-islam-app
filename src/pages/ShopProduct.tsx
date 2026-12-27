import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { getProduct, getFeePct, getSeller, placeCod, reportProduct, startShopPay, type Product, type Seller } from "@/lib/shop";

export default function ShopProduct() {
  const [, p] = useRoute("/shop/p/:id");
  const { user } = useAuth();
  const [it, setIt] = useState<Product | null | undefined>(undefined), [seller, setSeller] = useState<Seller | null>(null), [img, setImg] = useState(0);
  const [buy, setBuy] = useState(false), [qty, setQty] = useState(1), [phone, setPhone] = useState(""), [addr, setAddr] = useState(""), [method, setMethod] = useState<"cod" | "online">("cod");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [done, setDone] = useState(false);
  useEffect(() => { if (p?.id) getProduct(p.id).then((x) => { setIt(x); if (x) { getSeller(x.sellerId).then(setSeller); setMethod(x.cod ? "cod" : "online"); } }); }, [p?.id]);
  if (it === undefined) return <Shell title="Product"><p className="text-sm text-white/60">Loading…</p></Shell>;
  if (!it || it.status !== "active") return <Shell title="Product"><Card><p>This product is not available.</p></Card></Shell>;
  const out = it.stock !== undefined && it.stock <= 0;
  const total = it.price * qty + it.delivery;
  const order = async () => {
    if (!user) return setMsg("Please sign in first.");
    if (user.uid === it.sellerId) return setMsg("You cannot buy your own product.");
    if (!/^[0-9+ ]{10,15}$/.test(phone.trim())) return setMsg("Enter a valid phone number.");
    if (addr.trim().length < 10) return setMsg("Enter your full delivery address.");
    setBusy(true); setMsg("");
    try {
      if (method === "cod") { await placeCod({ uid: user.uid, name: user.displayName || "Buyer" }, it, qty, phone.trim(), addr.trim()); setDone(true); }
      else { await startShopPay(user, it, qty, phone.trim(), addr.trim()); setMsg("Complete the payment in the browser, then come back here. Your order is saved automatically."); }
    } catch (e: any) { setMsg(e?.message || "Could not place the order."); }
    setBusy(false);
  };
  return (
    <Shell title={it.title}>
      <div className="rounded-2xl overflow-hidden bg-black/30 aspect-square mb-2">{it.images[img] ? <img loading="lazy" decoding="async" src={it.images[img]} alt="" className="w-full h-full object-contain" /> : <div className="w-full h-full flex items-center justify-center text-6xl">🛍️</div>}</div>
      {it.images.length > 1 && <div className="flex gap-2 mb-3">{it.images.map((u, i) => <img loading="lazy" decoding="async" key={u} src={u} alt="" onClick={() => setImg(i)} className={`w-14 h-14 rounded-lg object-cover ${i === img ? "ring-2 ring-emerald-400" : "opacity-70"}`} />)}</div>}
      <p className="text-2xl font-bold">₹{it.price}{it.mrp && it.mrp > it.price ? <span className="text-sm text-white/40 line-through ml-2">₹{it.mrp}</span> : null}</p>
      <p className="text-xs text-white/60 mb-3">{it.delivery ? `Delivery ₹${it.delivery}` : "Free delivery"} · {it.category}{out ? " · Out of stock" : ""}</p>
      <Card><p className="text-sm whitespace-pre-wrap">{it.desc || "No description."}</p></Card>
      <Card><p className="text-xs text-white/50">Sold by</p><p className="font-bold">{seller?.shopName || it.shopName} {it.city && <span className="text-xs text-white/50 font-normal">· {it.city}</span>}</p>
        {seller?.phone && <a href={`https://wa.me/${seller.phone.replace(/\D/g, "").replace(/^0/, "91")}`} target="_blank" rel="noreferrer" className="text-sm text-emerald-300 underline">💬 Chat on WhatsApp</a>}</Card>
      <p className="text-[11px] text-amber-200/90 rounded-xl bg-amber-400/10 px-3 py-2 mb-3">🔒 For your safety: pay only inside the app or in cash on delivery. Never send money to a personal account, and never share an OTP or card details.</p>
      {done ? <Card><p className="font-bold">✅ Order placed</p><p className="text-sm text-white/70 mt-1">The seller will contact you. You pay cash when it arrives. Track it in Shop → My orders.</p></Card>
        : !buy ? <Btn disabled={out} onClick={() => setBuy(true)} className="w-full" style={{ background: "linear-gradient(90deg,#34d399,#38bdf8)" }}>{out ? "Out of stock" : "Buy now"}</Btn>
        : <Card><div className="space-y-2">
          <div className="flex items-center gap-3"><p className="text-sm flex-1">Quantity</p><button onClick={() => setQty(Math.max(1, qty - 1))} className="w-9 h-9 rounded-full bg-white/10 text-lg">−</button><b className="w-6 text-center">{qty}</b><button onClick={() => setQty(Math.min(it.stock ?? 20, Math.min(20, qty + 1)))} className="w-9 h-9 rounded-full bg-white/10 text-lg">+</button></div>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="Your phone number" className={inputCls} />
          <textarea value={addr} onChange={(e) => setAddr(e.target.value)} rows={3} placeholder="Full delivery address with pincode" className={inputCls} />
          <div className="flex gap-2">{it.cod && <button onClick={() => setMethod("cod")} className={`flex-1 rounded-xl py-2.5 text-sm ${method === "cod" ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>💵 Cash on delivery</button>}{it.online && <button onClick={() => setMethod("online")} className={`flex-1 rounded-xl py-2.5 text-sm ${method === "online" ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>💳 Pay online</button>}</div>
          <p className="text-sm">Total: <b>₹{total}</b> <span className="text-white/50 text-xs">({qty} × ₹{it.price}{it.delivery ? ` + ₹${it.delivery} delivery` : ""})</span></p>
          {method === "online" && <p className="text-[11px] text-white/50">If you pay online and do not receive the product, use "Report a problem" in My orders. The admin will talk to the seller and solve it.</p>}
          {msg && <p className="text-sm text-amber-300">{msg}</p>}
          <Btn disabled={busy} onClick={order} className="w-full" style={{ background: "linear-gradient(90deg,#34d399,#38bdf8)" }}>{busy ? "Please wait…" : method === "cod" ? "Place order" : `Pay ₹${total}`}</Btn>
        </div></Card>}
      {!!user && user.uid !== it.sellerId && <button onClick={async () => { const r = prompt("Why are you reporting this product? (fake, banned item, cheating…)"); if (r && r.trim().length >= 5) { await reportProduct(user.uid, it.id, r.trim()).then(() => setMsg("Reported to the admin. Thank you.")).catch(() => setMsg("Could not send.")); } }} className="text-xs underline text-white/50 mt-3">🚩 Report this product</button>}
      {!buy && msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
    </Shell>
  );
}
