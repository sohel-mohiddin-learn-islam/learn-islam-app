import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { hostTickets } from "@/lib/tickets";
import { getScholar, shareOf } from "@/lib/events";
import { CREATOR_SHARE, MIN_PAYOUT, balanceOf, getMyPayouts, getTipsReceived, requestPayout, type Payout, type Tip } from "@/lib/tips";

export default function Earnings() {
  const { user } = useAuth();
  const [tips, setTips] = useState<Tip[]>([]);
  const [pays, setPays] = useState<Payout[]>([]);
  const [upi, setUpi] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => { if (!user) return; Promise.all([getTipsReceived(user.uid), hostTickets(user.uid).catch(() => []), getScholar(user.uid)]).then(([t, k, sc]) => setTips([...t, ...k.map((x) => ({ id: x.id, fromId: x.uid, fromName: `🎟 ${x.title}`, toId: user.uid, toName: "", amount: x.amount, creatorShare: Math.floor(x.amount * shareOf(sc)), paymentId: x.paymentId, createdAt: x.createdAt }) as Tip)].sort((a, b) => b.createdAt - a.createdAt))).catch(() => {}); getMyPayouts(user.uid).then(setPays).catch(() => {}); };
  useEffect(load, [user?.uid]);
  if (!user) return <p className="p-6">Please sign in.</p>;
  const bal = balanceOf(tips, pays);
  const total = tips.reduce((a, t) => a + t.creatorShare, 0);
  const ask = async () => {
    if (!/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())) return setMsg("Enter a valid UPI id, like name@upi.");
    setBusy(true); setMsg("");
    try { await requestPayout({ uid: user.uid, name: user.displayName || "User", amount: bal, upi: upi.trim() }); setMsg("Payout requested. It is sent to your UPI id after review."); load(); }
    catch { setMsg("Could not request the payout."); }
    setBusy(false);
  };
  const pill = (s: Payout["status"]) => s === "paid" ? "bg-emerald-400/15 text-emerald-300" : s === "pending" ? "bg-amber-400/15 text-amber-300" : "bg-red-400/15 text-red-300";
  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">My earnings</h1>
        </div>
        <div className="rounded-3xl p-5 mb-4 border border-white/10" style={{ background: "linear-gradient(135deg, rgba(16,185,129,.25), rgba(99,102,241,.18))" }}>
          <p className="text-xs uppercase tracking-wider text-white/60">Available balance</p>
          <p className="text-4xl font-bold mt-1">₹{bal}</p>
          <p className="text-sm text-white/60 mt-1">You keep {Math.round(CREATOR_SHARE * 100)}% of every tip · earned in total ₹{total} from {tips.length} tip{tips.length === 1 ? "" : "s"}</p>
        </div>
        {bal >= MIN_PAYOUT ? (
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-4 space-y-2">
            <p className="font-semibold">Withdraw ₹{bal}</p>
            <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="Your UPI id (name@upi)" className="w-full bg-white/10 rounded-xl px-3 py-2.5 outline-none" />
            <button disabled={busy} onClick={ask} className="w-full rounded-2xl py-3 font-bold text-black disabled:opacity-50" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Request payout</button>
          </div>
        ) : <p className="text-sm text-white/60 mb-4">You can withdraw once your balance reaches ₹{MIN_PAYOUT}.</p>}
        {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
        {pays.length > 0 && <>
          <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Payouts</p>
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10 mb-4">
            {pays.map((p) => <div key={p.id} className="flex items-center gap-2 px-4 py-2.5 text-sm"><span className="flex-1">₹{p.amount} · {new Date(p.createdAt).toLocaleDateString()}</span><span className={`rounded-full px-2.5 py-0.5 text-xs ${pill(p.status)}`}>{p.status}</span></div>)}
          </div>
        </>}
        <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Tips received</p>
        <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10">
          {tips.length === 0 && <p className="p-4 text-sm text-white/60">No tips yet. Share good content and they will come.</p>}
          {tips.map((t) => <div key={t.id} className="flex items-center gap-2 px-4 py-2.5 text-sm"><span className="flex-1 truncate">💚 {t.fromName}</span><span className="font-bold text-emerald-300">+₹{t.creatorShare}</span></div>)}
        </div>
      </div>
    </div>
  );
}
