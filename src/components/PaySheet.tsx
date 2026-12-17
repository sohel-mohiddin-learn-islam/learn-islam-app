import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { looksIndian, quoteTicket, startTicket, type Quote } from "@/lib/tickets";
import { getPkConfig, hostOf, myPkFor, pkrFor, submitPk, type PkConfig, type PkPayment } from "@/lib/pkpay";
import { uploadImage } from "@/lib/posts";

export type PayTarget = { kind: "event" | "class" | "book"; id: string; title: string };

/** Asks how the buyer wants to pay: in rupees (India) or in dollars with an international card (anywhere in the world). */
export default function PaySheet({ target, onClose, onStarted }: { target: PayTarget; onClose: () => void; onStarted: (msg: string) => void }) {
  const { user } = useAuth();
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem("li_pay_phone") || ""; } catch { return ""; } });
  const [q, setQ] = useState<Quote | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), indian = looksIndian();
  const [pk, setPk] = useState<PkConfig | null>(null), [mine, setMine] = useState<PkPayment[]>([]), [step, setStep] = useState<"pick" | "pk">("pick"), [f, setF] = useState({ method: "", trx: "", note: "" }), [proof, setProof] = useState<File | null>(null), [sent, setSent] = useState(false);
  useEffect(() => { getPkConfig().then((c) => { setPk(c); if (c.methods[0]) setF((v) => ({ ...v, method: c.methods[0].name })); }); if (user) myPkFor(user.uid, target.id).then(setMine); }, [target.id, user?.uid]);
  const sendPk = async () => {
    if (!user || !q || !pk) return;
    if (f.trx.trim().length < 4) return setErr("Enter the transaction ID (TID) from your payment message.");
    setBusy(true); setErr("");
    try {
      const proofUrl = proof ? await uploadImage(proof).catch(() => "") : "";
      await submitPk({ uid: user.uid, name: user.displayName || "Student", kind: target.kind, targetId: target.id, title: target.title, hostId: await hostOf(target.kind, target.id), priceInr: q.inr, amountPkr: pkrFor(q.inr, pk.pkrPerInr), method: f.method, trxId: f.trx.trim().slice(0, 40), note: f.note.trim().slice(0, 200), ...(proofUrl ? { proofUrl } : {}) });
      setSent(true); onStarted("Payment request sent. The admin will check it and unlock it. You will get a notification.");
    } catch { setErr("Could not send. Check your internet and try again."); }
    setBusy(false);
  };
  const copy = (t: string) => { navigator.clipboard?.writeText(t).catch(() => {}); };
  useEffect(() => { quoteTicket(target.kind, target.id).then(setQ).catch((e) => setErr(e?.message || "Could not get the price.")); }, [target.id]);
  const pay = async (cur: "INR" | "USD") => {
    if (!user || !q) return;
    const contact = phone.replace(/[^\d+]/g, "");
    if (cur === "USD" && !/^\+\d{8,15}$/.test(contact)) return setErr("International payments need your mobile number with the country code, for example +92 300 1234567.");
    setBusy(true); setErr("");
    try { if (cur === "USD") { try { localStorage.setItem("li_pay_phone", phone); } catch { /* ignore */ } } await startTicket(user, target.kind, target.id, target.title, q.inr, cur, cur === "USD" ? contact : ""); onStarted("Complete the payment in the browser, then come back here. It unlocks by itself."); onClose(); }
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
        {mine[0]?.status === "pending" && <p className="mt-3 rounded-xl bg-amber-400/15 text-amber-200 text-sm px-3 py-2">⏳ Your Pakistan payment is waiting for the admin to check (TID {mine[0].trxId}).</p>}
        {mine[0]?.status === "rejected" && <p className="mt-3 rounded-xl bg-red-400/15 text-red-200 text-sm px-3 py-2">Last request was not approved{mine[0].reason ? `: ${mine[0].reason}` : ""}. You can send it again.</p>}
        {step === "pk" && pk ? (sent ? <div className="mt-4 text-center"><p className="text-4xl">✅</p><p className="font-bold mt-2">Request sent</p><p className="text-sm text-white/65 mt-1">The admin will check your payment and unlock it. You will get a notification.</p><button onClick={onClose} className="w-full mt-4 rounded-2xl bg-white text-black font-bold py-2.5">Done</button></div> : <div className="mt-3 space-y-2">
          <p className="text-sm">Send exactly <b className="text-emerald-300">Rs {q ? pkrFor(q.inr, pk.pkrPerInr) : "…"}</b> to one of these accounts:</p>
          {pk.methods.map((m) => <div key={m.name} className={`rounded-xl border p-3 ${f.method === m.name ? "border-emerald-400 bg-emerald-400/10" : "border-white/15"}`} onClick={() => setF({ ...f, method: m.name })}><p className="font-bold text-sm">{m.name}</p><p className="text-xs text-white/60">{m.title}</p><div className="flex items-center gap-2 mt-1"><span className="font-mono font-bold tracking-wide">{m.number}</span><button onClick={(e) => { e.stopPropagation(); copy(m.number); }} className="text-xs underline">Copy</button></div></div>)}
          {pk.note && <p className="text-xs text-white/55">{pk.note}</p>}
          <p className="text-xs text-white/60 pt-1">After paying, enter the transaction ID (TID) from the confirmation message:</p>
          <input value={f.trx} onChange={(e) => setF({ ...f, trx: e.target.value })} placeholder="Transaction ID (TID)" className="w-full bg-white/10 rounded-xl px-3 py-2.5 text-sm outline-none placeholder:text-white/40" />
          <label className="block rounded-xl border border-dashed border-white/25 px-3 py-2.5 text-xs text-center cursor-pointer text-white/70"><input type="file" accept="image/*" className="hidden" onChange={(e) => setProof(e.target.files?.[0] || null)} />{proof ? `📎 ${proof.name}` : "📎 Add a screenshot of the payment (optional, helps approval)"}</label>
          <button disabled={busy} onClick={sendPk} className="w-full rounded-2xl bg-emerald-400 text-black font-bold py-3 disabled:opacity-50">{busy ? "Sending…" : "I have paid, send for approval"}</button>
          <button onClick={() => setStep("pick")} className="w-full text-xs underline text-white/50">← Other ways to pay</button></div>)
        : <div className="mt-3 space-y-2">{indian ? <><Opt cur="INR" main /><Opt cur="USD" main={false} /></> : <><Opt cur="USD" main /><Opt cur="INR" main={false} /></>}
          {pk?.enabled && pk.methods.length > 0 && <button onClick={() => { setErr(""); setStep("pk"); }} className="w-full rounded-2xl px-4 py-3.5 text-left border border-white/15 bg-white/5"><p className="font-bold">🇵🇰 Pay in Pakistan{q ? ` · Rs ${pkrFor(q.inr, pk.pkrPerInr)}` : ""}</p><p className="text-xs text-white/60 mt-0.5">Easypaisa, JazzCash or bank transfer (admin approves)</p></button>}</div>}
        {step === "pick" && <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="Mobile number with country code (for $ payment), e.g. +92 300 1234567" className="w-full mt-3 bg-white/10 rounded-xl px-3 py-2.5 text-sm outline-none placeholder:text-white/40" />}
        {step === "pick" && !indian && <p className="text-xs text-white/50 mt-3">Outside India? Use the dollar option with a card that is allowed for online international payments (your bank app can switch this on).</p>}
        {err && <p className="text-sm text-amber-300 mt-3">{err}</p>}
        <button onClick={onClose} className="w-full mt-3 rounded-2xl bg-white/10 py-2.5 text-sm">Cancel</button>
      </div>
    </div>
  );
}
