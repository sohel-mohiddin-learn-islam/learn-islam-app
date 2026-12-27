import { useEffect, useState } from "react";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { cancelOrder, confirmReceived, myOrders, reportIssue, type Order } from "@/lib/shop";

export default function ShopOrders() {
  const { user } = useAuth();
  const [list, setList] = useState<Order[] | null>(null), [rep, setRep] = useState(""), [txt, setTxt] = useState(""), [msg, setMsg] = useState("");
  const load = () => user && myOrders(user.uid).then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, [user?.uid]);
  if (!user) return <Shell title="My orders"><p>Please sign in.</p></Shell>;
  const send = async (id: string) => { if (txt.trim().length < 10) return setMsg("Please describe the problem (at least 10 letters)."); await reportIssue(id, txt.trim()).catch(() => setMsg("Could not send.")); setRep(""); setTxt(""); setMsg("Sent to the admin. They will speak with the seller and you."); load(); };
  return (
    <Shell title="My orders">
      {msg && <p className="rounded-xl bg-emerald-500/20 text-sm px-3 py-2 mb-3">{msg}</p>}
      {list === null && <p className="text-sm text-white/60">Loading…</p>}
      {list && !list.length && <Card><p className="text-sm text-white/60">No orders yet.</p></Card>}
      {list?.map((o) => (
        <Card key={o.id}>
          <div className="flex gap-3">{o.image ? <img loading="lazy" decoding="async" src={o.image} alt="" className="w-16 h-16 rounded-lg object-cover" /> : <div className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center text-2xl">🛍️</div>}
            <div className="flex-1 min-w-0"><p className="font-semibold truncate">{o.title}</p><p className="text-xs text-white/60">{o.qty} × ₹{o.unit} · Total ₹{o.total} · {o.method === "cod" ? "Cash on delivery" : "Paid online"}</p><p className="text-xs text-white/50">{o.shopName} · {new Date(o.createdAt).toLocaleDateString()}</p></div>
            <span className="self-start rounded-full bg-white/10 text-xs px-2.5 py-1 capitalize">{o.status}</span></div>
          {o.note && <p className="text-xs text-white/60 mt-2">Seller note: {o.note}</p>}
          {o.issue && <p className={`text-xs mt-2 rounded-lg px-2.5 py-2 ${o.issue.status === "open" ? "bg-amber-400/15 text-amber-200" : "bg-emerald-400/15 text-emerald-200"}`}>{o.issue.status === "open" ? "⏳ Problem reported. The admin is checking." : "✅ Solved by admin."} {o.issue.note && `Admin: ${o.issue.note}`}</p>}
          <div className="flex gap-2 mt-2">
            {o.method === "cod" && o.status === "placed" && <button onClick={async () => { await cancelOrder(o.id).catch(() => {}); load(); }} className="text-xs underline text-white/70">Cancel order</button>}
            {o.method === "online" && (o.status === "delivered" || o.status === "shipped") && !o.buyerConfirmed && <button onClick={async () => { await confirmReceived(o.id).catch(() => setMsg("Could not confirm.")); load(); }} className="text-xs rounded-full bg-emerald-400 text-black font-bold px-3 py-1">✅ I received it</button>}
            {!o.issue && o.status !== "cancelled" && o.status !== "refunded" && <button onClick={() => setRep(rep === o.id ? "" : o.id)} className="text-xs underline text-amber-300">⚠️ Report a problem</button>}
          </div>
          {rep === o.id && <div className="mt-2 space-y-2"><textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} placeholder="e.g. I paid online but did not receive the product" className={inputCls} /><Btn onClick={() => send(o.id)} className="w-full bg-amber-400">Send to admin</Btn></div>}
        </Card>
      ))}
    </Shell>
  );
}
