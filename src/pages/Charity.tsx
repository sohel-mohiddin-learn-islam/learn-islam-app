import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { authedPost, checkPayment, hasPaymentServer, startBrowserPayment } from "@/lib/ads";
import { getCampaigns, saveDonation, type Campaign } from "@/lib/community";

const AMOUNTS = [50, 100, 500, 1000];
const PENDING = "li_pending_donation";

/** Verified charity campaigns. Donations are paid with Razorpay and passed on by the admin. */
export default function Charity() {
  const { user } = useAuth();
  const [list, setList] = useState<Campaign[] | null>(null), [pick, setPick] = useState<Campaign | null>(null), [amt, setAmt] = useState(100), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = () => getCampaigns().then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  const wait = async () => {
    const p = JSON.parse(localStorage.getItem(PENDING) || "null"); if (!p || !user) return;
    const until = Date.now() + 10 * 60000;
    while (Date.now() < until) {
      const r = await checkPayment(p.linkId).catch(() => null);
      if (r?.paid && r.paymentId) { const viaServer = await authedPost("/pay/confirm", { id: p.linkId }).then((x: any) => x?.ok === true).catch(() => false); if (!viaServer) await saveDonation({ campaignId: p.id, campaignTitle: p.title, donorId: user.uid, donorName: user.displayName || "Donor", amount: p.amount, paymentId: r.paymentId }); localStorage.removeItem(PENDING); return true; }
      if (r && (r.status === "expired" || r.status === "cancelled")) { localStorage.removeItem(PENDING); return false; }
      await new Promise((s) => setTimeout(s, 3000));
    }
    return false;
  };
  const donate = async () => {
    if (!user || !pick) return setMsg("Please sign in first."); if (!hasPaymentServer) return setMsg("Payments are not available right now.");
    setBusy(true); setMsg("");
    try { const linkId = await startBrowserPayment(amt, `Donation: ${pick.title}`, user.email, user.displayName, { kind: "donation", campaignId: pick.id, campaignTitle: pick.title, donorName: user.displayName || "Donor" }); localStorage.setItem(PENDING, JSON.stringify({ linkId, id: pick.id, title: pick.title, amount: amt })); const ok = await wait(); setMsg(ok ? "Jazakallahu khayran! Your donation was received. May Allah accept it." : "We did not receive the payment."); if (ok) setPick(null); }
    catch (e: any) { setMsg(e?.message || "Could not start the payment."); }
    setBusy(false);
  };
  return (
    <Shell title="Charity (Sadaqah)">
      <Hero><p className="text-2xl font-bold">Give for the sake of Allah</p><p className="text-sm text-white/70 mt-1">Every campaign here is checked by the Learn Islam team before it is listed. Donations are collected by Learn Islam and passed to the organisation named on the campaign.</p></Hero>
      {list === null && <p className="text-white/60">Loading…</p>}
      {list?.length === 0 && <Card className="text-center"><p className="text-4xl">🤲</p><p className="font-semibold mt-1">No campaigns right now</p></Card>}
      {list?.map((c) => { const pct = Math.min(100, Math.round((c.raised / c.goal) * 100)); return (
        <Card key={c.id}><p className="font-bold text-lg">{c.title}</p><p className="text-xs text-white/50">by {c.orgName}</p><p className="text-sm text-white/75 mt-2 whitespace-pre-wrap">{c.story}</p>
          <div className="h-2.5 rounded-full bg-white/10 mt-3 overflow-hidden"><div className="h-full" style={{ width: pct + "%", background: "linear-gradient(90deg,#34d399,#a3e635)" }} /></div>
          <p className="text-sm mt-1"><b>₹{c.raised.toLocaleString("en-IN")}</b> <span className="text-white/55">raised of ₹{c.goal.toLocaleString("en-IN")} · {pct}%</span></p>
          {c.status === "active" ? <Btn onClick={() => { setPick(c); setMsg(""); }} className="w-full mt-3">Donate</Btn> : <p className="text-sm text-white/50 mt-3">This campaign is closed. Thank you!</p>}</Card>); })}
      {pick && (
        <div className="fixed inset-0 z-[9500] bg-black/60 flex items-end" onClick={busy ? undefined : () => setPick(null)}>
          <div className="w-full max-w-lg mx-auto rounded-t-3xl p-5 pb-8" style={{ background: "#0a1b2e" }} onClick={(e) => e.stopPropagation()}>
            <p className="font-bold text-lg">{pick.title}</p>
            <div className="grid grid-cols-4 gap-2 my-3">{AMOUNTS.map((a) => <button key={a} onClick={() => setAmt(a)} className={`rounded-xl py-3 font-semibold border ${amt === a ? "border-emerald-400 bg-emerald-400/15" : "border-white/15"}`}>₹{a}</button>)}</div>
            <Btn disabled={busy} onClick={donate} className="w-full">{busy ? "Waiting for payment…" : `Donate ₹${amt}`}</Btn>
            {msg && <p className="text-sm text-white/80 mt-2">{msg}</p>}<p className="text-xs text-white/45 mt-2">Donations are not refundable. Keep your payment receipt.</p>
          </div>
        </div>)}
      {!pick && msg && <p className="rounded-xl bg-emerald-400/15 text-emerald-200 text-sm px-3 py-2">{msg}</p>}
    </Shell>
  );
}
