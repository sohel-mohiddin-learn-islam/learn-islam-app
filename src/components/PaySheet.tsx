import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { looksIndian, quoteTicket, startTicket, type Quote } from "@/lib/tickets";

export type PayTarget = { kind: "event" | "class" | "book"; id: string; title: string };

/** Asks how the buyer wants to pay: in rupees (India) or in dollars with an international card (anywhere in the world). */
export default function PaySheet({ target, onClose, onStarted }: { target: PayTarget; onClose: () => void; onStarted: (msg: string) => void }) {
  const { user } = useAuth();
  const [q, setQ] = useState<Quote | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), indian = looksIndian();
  useEffect(() => { quoteTicket(target.kind, target.id).then(setQ).catch((e) => setErr(e?.message || "Could not get the price.")); }, [target.id]);
  const pay = async (cur: "INR" | "USD") => {
    if (!user || !q) return;
    setBusy(true); setErr("");
    try { await startTicket(user, target.kind, target.id, target.title, q.inr, cur); onStarted("Complete the payment in the browser, then come back here. It unlocks by itself."); onClose(); }
    catch (e: any) { setErr(e?.message || "Could not start the payment."); }
    setBusy(false);
  };
  const Opt = ({ cur, main }: { cur: "INR" | "USD"; main: boolean }) => (
    <button disabled={busy || !q} onClick={() => pay(cur)} className={`w-full rounded-2xl px-4 py-3.5 text-left border ${main ? "border-emerald-400 bg-emerald-400/15" : "border-white/15 bg-white/5"} disabled:opacity-50`}>
      <p className="font-bold">{cur === "INR" ? `🇮🇳 Pay ₹${q?.inr ?? "…"}` : `🌍 Pay $${q && typeof q.usd === "number" ? q.usd.toFixed(2) : "…"}`}{main && <span className="ml-2 text-[10px] rounded-full bg-emerald-400 text-black px-2 py-0.5">suggested</span>}</p>
      <p className="text-xs text-white/60 mt-0.5">{cur === "INR" ? "UPI, cards, netbanking (India)" : "International Visa / Mastercard, from any country"}</p>
    </button>
  );
  return (
    <div className="fixed inset-0 z-[95] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl bg-[#1a2234] border border-white/15 p-5 text-white" onClick={(e) => e.stopPropagation()}>
        <p className="text-lg font-bold">Choose how to pay</p><p className="text-xs text-white/55 truncate">{target.title}</p>
        <div className="mt-3 space-y-2">{indian ? <><Opt cur="INR" main /><Opt cur="USD" main={false} /></> : <><Opt cur="USD" main /><Opt cur="INR" main={false} /></>}</div>
        {!indian && <p className="text-xs text-white/50 mt-3">Outside India? Use the dollar option with a card that is allowed for online international payments (your bank app can switch this on).</p>}
        {err && <p className="text-sm text-amber-300 mt-3">{err}</p>}
        <button onClick={onClose} className="w-full mt-3 rounded-2xl bg-white/10 py-2.5 text-sm">Cancel</button>
      </div>
    </div>
  );
}
