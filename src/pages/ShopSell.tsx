import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { uploadImage } from "@/lib/posts";
import { SHOP_CATS, addProduct, applySeller, balanceShop, deleteProduct, earned, getFeePct, holding, HOLD_DAYS, getSeller, myProducts, myShopPayouts, requestShopPayout, sellerOrders, setOrderStatus, updateProduct, type Order, type Product, type Seller, type ShopPayout } from "@/lib/shop";

const MIN_PAYOUT = 100;
const NEXT: Record<string, Order["status"][]> = { placed: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered"] };

/** Start your own business: apply, wait for approval, then list products and manage orders. */
export default function ShopSell() {
  const { user } = useAuth();
  const [s, setS] = useState<Seller | null | undefined>(undefined);
  const load = () => user && getSeller(user.uid).then(setS);
  useEffect(() => { if (user) load(); }, [user?.uid]);
  if (!user) return <Shell title="Start selling"><p>Please sign in.</p></Shell>;
  if (s === undefined) return <Shell title="Start selling"><p className="text-sm text-white/60">Loading…</p></Shell>;
  if (!s) return <Apply onDone={load} />;
  if (s.status === "pending") return <Shell title="Start selling"><Card><p className="font-bold">⏳ Application sent</p><p className="text-sm text-white/70 mt-1">The admin will check your shop "{s.shopName}" and approve it. You will see it here.</p></Card></Shell>;
  if (s.status === "blocked") return <Shell title="Start selling"><Card><p className="font-bold">Seller account blocked</p><p className="text-sm text-white/70 mt-1">{s.note || "Please contact the admin."}</p></Card></Shell>;
  return <Dashboard s={s} uid={user.uid} name={user.displayName || ""} />;
}

function Apply({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const [f, setF] = useState({ shopName: "", ownerName: user?.displayName || "", phone: "", city: "", about: "", category: SHOP_CATS[0] }), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const send = async () => {
    if (f.shopName.trim().length < 3) return setMsg("Enter your shop / business name.");
    if (!/^[0-9+ ]{10,15}$/.test(f.phone.trim())) return setMsg("Enter a valid phone number.");
    if (!f.city.trim()) return setMsg("Enter your city.");
    setBusy(true);
    try { await applySeller(user!.uid, { ...f, shopName: f.shopName.trim().slice(0, 50), ownerName: f.ownerName.trim().slice(0, 50), phone: f.phone.trim(), city: f.city.trim().slice(0, 40), about: f.about.trim().slice(0, 300) }); onDone(); } catch { setMsg("Could not send. Try again."); }
    setBusy(false);
  };
  return (
    <Shell title="Start your business">
      <Hero><p className="text-xl font-bold">🏪 Become a seller</p><p className="text-sm text-white/70 mt-1">Tell us about your business. The admin approves sellers before they can list products.</p></Hero>
      <Card><div className="space-y-2">
        <input value={f.shopName} onChange={(e) => setF({ ...f, shopName: e.target.value })} placeholder="Shop / business name" className={inputCls} />
        <input value={f.ownerName} onChange={(e) => setF({ ...f, ownerName: e.target.value })} placeholder="Your name" className={inputCls} />
        <input value={f.phone} inputMode="tel" onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone / WhatsApp number" className={inputCls} />
        <p className="text-[11px] text-white/50">Buyers will see this number so they can contact you.</p>
        <input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="City" className={inputCls} />
        <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputCls}>{SHOP_CATS.map((c) => <option key={c} className="text-black">{c}</option>)}</select>
        <textarea value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} rows={3} placeholder="What do you sell? (short)" className={inputCls} />
        {msg && <p className="text-sm text-amber-300">{msg}</p>}
        <Btn disabled={busy} onClick={send} className="w-full" style={{ background: "linear-gradient(90deg,#fbbf24,#34d399)" }}>{busy ? "Sending…" : "Send application"}</Btn>
      </div></Card>
    </Shell>
  );
}

const blank = { title: "", desc: "", price: "", mrp: "", category: SHOP_CATS[0], stock: "", delivery: "0", cod: true, online: true, images: [] as string[] };

function Dashboard({ s, uid, name }: { s: Seller; uid: string; name: string }) {
  const [tab, setTab] = useState<"products" | "orders" | "money">("products");
  const [prods, setProds] = useState<Product[]>([]), [orders, setOrders] = useState<Order[]>([]), [pays, setPays] = useState<ShopPayout[]>([]), [fee, setFee] = useState(0);
  const [f, setF] = useState(blank), [edit, setEdit] = useState(""), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [upi, setUpi] = useState("");
  const load = () => { myProducts(uid).then(setProds).catch(() => {}); sellerOrders(uid).then(setOrders).catch(() => {}); myShopPayouts(uid).then(setPays).catch(() => {}); };
  useEffect(() => { load(); getFeePct().then(setFee); }, [uid]);
  const pick = async (files: FileList | null) => {
    if (!files) return; setBusy(true); setMsg("");
    try { const urls: string[] = []; for (const file of Array.from(files).slice(0, 4 - f.images.length)) { if (file.size > 8e6) { setMsg("Each picture must be under 8 MB."); continue; } urls.push(await uploadImage(file)); } setF((x) => ({ ...x, images: [...x.images, ...urls].slice(0, 4) })); } catch (e: any) { setMsg(e?.message || "Upload failed."); }
    setBusy(false);
  };
  const save = async () => {
    const price = parseInt(f.price), mrp = parseInt(f.mrp) || 0, delivery = parseInt(f.delivery) || 0;
    if (f.title.trim().length < 3) return setMsg("Enter the product name.");
    if (!(price >= 1 && price <= 500000)) return setMsg("Enter a price in rupees.");
    if (!f.images.length) return setMsg("Add at least one picture.");
    if (!f.cod && !f.online) return setMsg("Choose at least one payment method.");
    setBusy(true); setMsg("");
    const data: any = { sellerId: uid, shopName: s.shopName, title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 1500), price, category: f.category, images: f.images, delivery: Math.min(5000, Math.max(0, delivery)), cod: f.cod, online: f.online, city: s.city, status: "active", ...(mrp > price ? { mrp } : {}), ...(f.stock !== "" ? { stock: Math.max(0, parseInt(f.stock) || 0) } : {}) };
    try { if (edit) { const { sellerId, shopName, city, ...rest } = data; await updateProduct(edit, { ...rest, mrp: mrp > price ? mrp : 0 }); } else await addProduct(data); setF(blank); setEdit(""); setOpen(false); load(); } catch { setMsg("Could not save. Check your internet."); }
    setBusy(false);
  };
  const editP = (p: Product) => { setF({ title: p.title, desc: p.desc, price: String(p.price), mrp: p.mrp ? String(p.mrp) : "", category: p.category, stock: p.stock === undefined ? "" : String(p.stock), delivery: String(p.delivery), cod: p.cod, online: p.online, images: p.images }); setEdit(p.id); setOpen(true); };
  const bal = balanceShop(orders, pays);
  return (
    <Shell title={s.shopName}>
      <div className="flex gap-1.5 mb-3">{([["products", "🛍️ Products"], ["orders", `📦 Orders ${orders.filter((o) => o.status === "placed").length || ""}`], ["money", "💰 Money"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm ${tab === k ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{l}</button>)}</div>
      {msg && <p className="text-sm text-amber-300 mb-2">{msg}</p>}
      {tab === "products" && <>
        {!open ? <Btn onClick={() => { setF(blank); setEdit(""); setOpen(true); }} className="w-full mb-3" style={{ background: "linear-gradient(90deg,#34d399,#38bdf8)" }}>+ Add product</Btn> : <Card><div className="space-y-2">
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Product name" className={inputCls} />
          <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="Description (size, material, details)" className={inputCls} />
          <div className="flex gap-2"><input value={f.price} inputMode="numeric" onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="Price ₹" className={inputCls} /><input value={f.mrp} inputMode="numeric" onChange={(e) => setF({ ...f, mrp: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="MRP ₹ (optional)" className={inputCls} /></div>
          <div className="flex gap-2"><input value={f.delivery} inputMode="numeric" onChange={(e) => setF({ ...f, delivery: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Delivery ₹ (0 = free)" className={inputCls} /><input value={f.stock} inputMode="numeric" onChange={(e) => setF({ ...f, stock: e.target.value.replace(/\D/g, "").slice(0, 5) })} placeholder="Stock (optional)" className={inputCls} /></div>
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputCls}>{SHOP_CATS.map((c) => <option key={c} className="text-black">{c}</option>)}</select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.cod} onChange={(e) => setF({ ...f, cod: e.target.checked })} /> Cash on delivery</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.online} onChange={(e) => setF({ ...f, online: e.target.checked })} /> Online payment {fee > 0 && <span className="text-xs text-white/50">(app fee {fee}%)</span>}</label>
          <div className="flex gap-2 flex-wrap">{f.images.map((u) => <div key={u} className="relative"><img loading="lazy" decoding="async" src={u} alt="" className="w-16 h-16 rounded-lg object-cover" /><button onClick={() => setF({ ...f, images: f.images.filter((x) => x !== u) })} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-xs">×</button></div>)}
            {f.images.length < 4 && <label className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center text-2xl cursor-pointer">＋<input type="file" accept="image/*" multiple className="hidden" onChange={(e) => pick(e.target.files)} /></label>}</div>
          <div className="flex gap-2"><Btn disabled={busy} onClick={save} className="flex-1 bg-emerald-400">{busy ? "Please wait…" : edit ? "Save changes" : "Publish"}</Btn><Btn onClick={() => { setOpen(false); setEdit(""); }} className="bg-white/10 !text-white">Cancel</Btn></div>
        </div></Card>}
        {prods.map((p) => <Card key={p.id}><div className="flex gap-3"><img loading="lazy" decoding="async" src={p.images[0]} alt="" className="w-16 h-16 rounded-lg object-cover" /><div className="flex-1 min-w-0"><p className="font-semibold truncate">{p.title}</p><p className="text-sm">₹{p.price} <span className="text-xs text-white/50">· {p.status}{p.stock !== undefined ? ` · stock ${p.stock}` : ""}</span></p>
          <div className="flex gap-3 text-xs mt-1">{p.status !== "removed" && <><button onClick={() => editP(p)} className="underline">Edit</button><button onClick={async () => { await updateProduct(p.id, { status: p.status === "active" ? "hidden" : "active" }).catch(() => {}); load(); }} className="underline">{p.status === "active" ? "Hide" : "Show"}</button></>}<button onClick={async () => { if (confirm("Delete this product?")) { await deleteProduct(p.id).catch(() => {}); load(); } }} className="underline text-red-300">Delete</button></div>
          {p.status === "removed" && <p className="text-xs text-red-300 mt-1">Removed by the admin.</p>}</div></div></Card>)}
        {!prods.length && !open && <p className="text-sm text-white/60">No products yet. Add your first one.</p>}
      </>}
      {tab === "orders" && <>
        {!orders.length && <p className="text-sm text-white/60">No orders yet.</p>}
        {orders.map((o) => <Card key={o.id}>
          <p className="font-semibold">{o.qty} × {o.title}</p><p className="text-xs text-white/60">Total ₹{o.total} · {o.method === "cod" ? "Collect cash on delivery" : "Paid online ✅"} · {new Date(o.createdAt).toLocaleDateString()}</p>
          <p className="text-sm mt-2">{o.buyerName} · <a href={`tel:${o.buyerPhone}`} className="underline text-emerald-300">{o.buyerPhone}</a></p><p className="text-xs text-white/70 whitespace-pre-wrap">{o.address}</p>
          {o.issue && <p className={`text-xs mt-2 rounded-lg px-2.5 py-2 ${o.issue.status === "open" ? "bg-amber-400/15 text-amber-200" : "bg-emerald-400/15 text-emerald-200"}`}>{o.issue.status === "open" ? "⚠️ Buyer reported a problem. The admin may contact you." : "✅ Problem solved."}</p>}
          <div className="flex gap-2 flex-wrap mt-2 items-center"><span className="rounded-full bg-white/10 text-xs px-2.5 py-1 capitalize">{o.status}</span>{(NEXT[o.status] || []).map((n) => <button key={n} onClick={async () => { const note = n === "shipped" ? prompt("Tracking / courier note (optional)") || "" : ""; await setOrderStatus(o, n, note).catch(() => setMsg("Could not update.")); load(); }} className="rounded-full bg-emerald-400 text-black text-xs font-bold px-3 py-1 capitalize">Mark {n}</button>)}</div>
        </Card>)}
      </>}
      {tab === "money" && <>
        <Card><p className="text-xs text-white/50">Available to withdraw (online orders delivered{fee > 0 ? `, after ${fee}% app fee` : ""})</p><p className="text-3xl font-bold">₹{Math.max(0, bal)}</p>
          <p className="text-xs text-amber-200 mt-1">⏳ On hold: ₹{holding(orders)} (released when the buyer taps "I received it", or {HOLD_DAYS} days after delivery).</p>
          <p className="text-xs text-white/50 mt-1">Cash-on-delivery money you collect yourself. It is not counted here.</p>
          <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="Your UPI ID" className={inputCls + " mt-3"} />
          <Btn disabled={bal < MIN_PAYOUT || !/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())} onClick={async () => { await requestShopPayout({ uid, name: s.shopName, amount: bal, upi: upi.trim() }).then(() => setMsg("Payout requested. The admin will pay your UPI.")).catch(() => setMsg("Could not request.")); load(); }} className="w-full mt-2 bg-emerald-400">Withdraw ₹{Math.max(0, bal)} (min ₹{MIN_PAYOUT})</Btn></Card>
        {pays.map((p) => <Card key={p.id}><p className="text-sm">₹{p.amount} · {p.upi} · <b className="capitalize">{p.status}</b></p>{p.note && <p className="text-xs text-white/60">{p.note}</p>}</Card>)}
        <p className="text-xs text-white/40">Total earned online: ₹{earned(orders)} · {name}</p>
      </>}
    </Shell>
  );
}
