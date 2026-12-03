import { useState } from "react";
import Shell, { Card, Hero, inputCls } from "@/components/Shell";
import { computeFaraid, netEstate, type Heirs } from "@/lib/faraid";

const EMPTY: Heirs = { husband: 0, wives: 0, sons: 0, daughters: 0, father: 0, mother: 0, brothers: 0, sisters: 0 };
const num = (s: string) => Math.max(0, parseFloat(s) || 0);
const inr = (x: number) => "₹" + Math.round(x).toLocaleString("en-IN");

/** Inheritance (faraid) calculator for common families. */
export default function Inheritance() {
  const [sex, setSex] = useState<"m" | "f">("m");
  const [h, setH] = useState<Heirs>(EMPTY);
  const [est, setEst] = useState({ estate: "", funeral: "", debts: "", will: "" });
  const set = (k: keyof Heirs, v: number) => setH({ ...h, [k]: Math.max(0, v) });
  const Step = ({ k, label, max }: { k: keyof Heirs; label: string; max?: number }) => (
    <div className="flex items-center py-2 border-b border-white/10 last:border-0"><span className="flex-1">{label}</span>
      <button onClick={() => set(k, h[k] - 1)} className="w-9 h-9 rounded-full bg-white/10 text-xl">−</button><span className="w-10 text-center font-bold">{h[k]}</span><button onClick={() => set(k, max !== undefined ? Math.min(max, h[k] + 1) : h[k] + 1)} className="w-9 h-9 rounded-full bg-white/10 text-xl">+</button></div>);
  const r = computeFaraid(h);
  const ne = netEstate(num(est.estate), num(est.funeral), num(est.debts), num(est.will));
  const any = r.shares.length > 0;
  return (
    <Shell title="Inheritance (faraid)">
      <Hero><p className="text-2xl font-bold">Share an estate by the Qur'an</p><p className="text-sm text-white/70 mt-1">Covers spouse, children, parents and full siblings. Grandparents, grandchildren, half-siblings, uncles and other cases are not included. This is a guide only: please confirm with a scholar or a qualified faraid expert before dividing property.</p></Hero>
      <Card><p className="font-semibold mb-2">The person who passed away was</p><div className="flex gap-2">{([["m", "A man"], ["f", "A woman"]] as const).map(([k, l]) => <button key={k} onClick={() => { setSex(k); setH(k === "m" ? { ...h, husband: 0 } : { ...h, wives: 0 }); }} className={`flex-1 rounded-full py-2 text-sm ${sex === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div></Card>
      <Card><p className="font-semibold mb-1">Living heirs</p>
        {sex === "f" ? <Step k="husband" label="Husband" max={1} /> : <Step k="wives" label="Wives" max={4} />}
        <Step k="sons" label="Sons" /><Step k="daughters" label="Daughters" /><Step k="father" label="Father" max={1} /><Step k="mother" label="Mother" max={1} /><Step k="brothers" label="Full brothers" /><Step k="sisters" label="Full sisters" /></Card>
      <Card><p className="font-semibold mb-2">The estate (optional)</p>
        {([["estate", "Total property and money (₹)"], ["funeral", "Funeral costs (₹)"], ["debts", "Debts to pay first (₹)"], ["will", "Will for non-heirs (₹, at most ⅓)"]] as const).map(([k, l]) => <label key={k} className="block mb-2"><span className="text-xs text-white/60">{l}</span><input inputMode="decimal" value={est[k]} onChange={(e) => setEst({ ...est, [k]: e.target.value })} placeholder="0" className={inputCls} /></label>)}
        {num(est.estate) > 0 && <p className="text-sm text-white/75">To be shared among the heirs: <b>{inr(ne.net)}</b>{ne.will > 0 ? ` (after a will of ${inr(ne.will)})` : ""}</p>}</Card>
      {!any && <p className="text-white/60 text-center py-4">Add the living heirs above to see the shares.</p>}
      {any && <Card className="border-emerald-400/40"><p className="font-semibold mb-2">Shares</p>
        {r.shares.map((s) => { const pct = (s.num / s.den) * 100; return (
          <div key={s.key} className="py-2.5 border-b border-white/10 last:border-0"><div className="flex items-center"><span className="flex-1 font-medium">{s.label}{s.count > 1 ? ` (${s.count})` : ""}</span><span className="font-bold text-emerald-300">{s.num}/{s.den} · {pct.toFixed(2)}%</span></div>
            {num(est.estate) > 0 && <p className="text-sm">{inr((ne.net * s.num) / s.den)}{s.count > 1 ? ` in total, ${inr((ne.net * s.num) / s.den / s.count)} each` : ""}</p>}
            {s.note && <p className="text-xs text-white/50">{s.note}</p>}</div>); })}
        {r.blocked.map((b) => <p key={b} className="text-xs text-amber-300 mt-1">{b}</p>)}{r.notes.map((n) => <p key={n} className="text-xs text-white/60 mt-1">{n}</p>)}</Card>}
    </Shell>
  );
}
