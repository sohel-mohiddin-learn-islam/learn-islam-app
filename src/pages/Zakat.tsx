import { useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { scheduleNote, cancelNote } from "@/lib/notify";

const NISAB_GOLD_G = 87.48, NISAB_SILVER_G = 612.36;
type F = { cash: string; gold: string; silver: string; invest: string; business: string; owed: string; debts: string; goldPrice: string; silverPrice: string; basis: "silver" | "gold"; due: string };
const EMPTY: F = { cash: "", gold: "", silver: "", invest: "", business: "", owed: "", debts: "", goldPrice: "", silverPrice: "", basis: "silver", due: "" };
const n = (s: string) => Math.max(0, parseFloat(s) || 0);
const inr = (x: number) => "₹" + Math.round(x).toLocaleString("en-IN");

export default function Zakat() {
  const [f, setF] = useLocal<F>("li_zakat", EMPTY);
  const [msg, setMsg] = useState("");
  const set = (k: keyof F, v: string) => setF({ ...f, [k]: v });
  const gp = n(f.goldPrice), sp = n(f.silverPrice);
  const assets = n(f.cash) + n(f.invest) + n(f.business) + n(f.owed) + n(f.gold) * gp + n(f.silver) * sp;
  const net = Math.max(0, assets - n(f.debts));
  const nisab = f.basis === "silver" ? NISAB_SILVER_G * sp : NISAB_GOLD_G * gp;
  const ready = nisab > 0;
  const due = ready && net >= nisab;
  const zakat = due ? net * 0.025 : 0;
  const remind = async () => {
    if (!f.due) return setMsg("Pick the date your zakat year ends.");
    const d = new Date(f.due + "T09:00:00"); d.setDate(d.getDate() - 7);
    if (d.getTime() < Date.now()) d.setFullYear(d.getFullYear() + 1);
    const ok = await scheduleNote(9101, "Zakat reminder 🌙", "Your zakat date is in 7 days. Open the calculator and update your numbers.", d);
    setMsg(ok ? "Reminder set 7 days before your zakat date." : "Could not set the reminder. Allow notifications in the app.");
  };
  const row = (k: keyof F, label: string, ph = "0") => (
    <label className="block mb-2"><span className="text-xs text-white/60">{label}</span><input inputMode="decimal" value={f[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} className={inputCls} /></label>
  );
  return (
    <Shell title="Zakat calculator">
      <Hero><p className="text-2xl font-bold">Zakat is 2.5% of your savings</p><p className="text-sm text-white/70 mt-1">When your wealth stays above the nisab for one lunar year. This is a guide; for special cases ask a scholar.</p></Hero>
      <Card>
        <p className="font-semibold mb-2">Today's metal prices (per gram)</p>
        <div className="grid grid-cols-2 gap-2">{row("goldPrice", "Gold ₹ / gram (24k)")}{row("silverPrice", "Silver ₹ / gram")}</div>
        <p className="text-xs text-white/50">Check a jeweller or a rates site and type today's price. We do not guess it.</p>
        <p className="text-xs text-white/60 mt-3 mb-1">Nisab based on</p>
        <div className="flex gap-2">{(["silver", "gold"] as const).map((b) => <button key={b} onClick={() => set("basis", b)} className={`flex-1 rounded-full py-2 text-sm ${f.basis === b ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{b === "silver" ? "Silver (612.36 g)" : "Gold (87.48 g)"}</button>)}</div>
        <p className="text-xs text-white/50 mt-1">Silver is the lower, more cautious nisab and is commonly used today.</p>
      </Card>
      <Card>
        <p className="font-semibold mb-2">What you own</p>
        {row("cash", "Cash, bank and savings (₹)")}{row("gold", "Gold you own (grams)")}{row("silver", "Silver you own (grams)")}{row("invest", "Shares, funds, other investments (₹)")}{row("business", "Business stock for sale (₹)")}{row("owed", "Money others owe you and will repay (₹)")}
        <p className="font-semibold mt-3 mb-2">What you owe</p>
        {row("debts", "Debts due now (₹)")}
      </Card>
      <Card className={due ? "border-emerald-400/50" : ""}>
        <p className="text-sm text-white/60">Your zakatable wealth</p><p className="text-2xl font-bold">{inr(net)}</p>
        {!ready ? <p className="text-sm text-amber-300 mt-1">Enter today's gold or silver price to see the nisab.</p> : <p className="text-sm text-white/60 mt-1">Nisab: {inr(nisab)}</p>}
        {ready && (due ? <><p className="mt-3 text-sm text-white/70">Zakat due (2.5%)</p><p className="text-4xl font-bold text-emerald-300">{inr(zakat)}</p></> : <p className="mt-3 text-white/80">Below the nisab, so zakat is not due now. Alhamdulillah. Sadaqah is always welcome.</p>)}
      </Card>
      <Card>
        <p className="font-semibold mb-2">Yearly reminder</p>
        <input type="date" value={f.due} onChange={(e) => set("due", e.target.value)} className={inputCls} />
        <div className="flex gap-2 mt-2"><Btn onClick={remind} className="flex-1">Remind me</Btn><button onClick={() => { cancelNote(9101); setMsg("Reminder removed."); }} className="rounded-2xl bg-white/10 px-4">Remove</button></div>
        {msg && <p className="text-sm text-white/70 mt-2">{msg}</p>}
      </Card>
      <button onClick={() => setF(EMPTY)} className="text-xs text-white/50 underline">Clear all numbers</button>
    </Shell>
  );
}
