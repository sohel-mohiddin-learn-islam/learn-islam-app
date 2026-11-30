import { useState } from "react";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";

const TASKS = [["fast", "Fasted", "🌙"], ["taraweeh", "Taraweeh", "🕌"], ["quran", "Qur'an portion", "📖"], ["charity", "Charity", "💝"], ["dua", "Dua at iftar", "🤲"]] as const;
type S = { start: string; log: Record<string, string[]>; nights: string[] };
const ODD = [21, 23, 25, 27, 29];

/** 30-day Ramadan planner with a Laylatul Qadr checklist. */
export default function Ramadan() {
  const [s, setS] = useLocal<S>("li_ramadan", { start: "", log: {}, nights: [] });
  const [sel, setSel] = useState<number | null>(null);
  const dayNo = s.start ? Math.floor((Date.now() - new Date(s.start + "T00:00:00").getTime()) / 86400000) + 1 : 0;
  const today = dayNo >= 1 && dayNo <= 30 ? dayNo : 0;
  const cur = sel ?? (today || 1);
  const has = (d: number, k: string) => (s.log[d] || []).includes(k);
  const tog = (d: number, k: string) => { const set = new Set(s.log[d] || []); set.has(k) ? set.delete(k) : set.add(k); setS({ ...s, log: { ...s.log, [d]: Array.from(set) } }); try { navigator.vibrate?.(15); } catch { /* */ } };
  const fasts = Object.keys(s.log).filter((d) => has(+d, "fast")).length;
  const khatam = Object.keys(s.log).filter((d) => has(+d, "quran")).length;
  return (
    <Shell title="Ramadan planner">
      <Hero><p className="text-2xl font-bold">Ramadan Mubarak 🌙</p>
        {s.start ? <p className="text-sm text-white/70 mt-1">{today ? `Day ${today} of 30` : dayNo > 30 ? "Ramadan has ended. Eid Mubarak!" : "Starts soon"} · {fasts} fasts · {khatam} Qur'an days</p> : <p className="text-sm text-white/70 mt-1">Set the first day of Ramadan to begin.</p>}
        <input type="date" value={s.start} onChange={(e) => setS({ ...s, start: e.target.value })} className="mt-3 w-full bg-white/10 rounded-xl px-3 py-2.5 outline-none" aria-label="First day of Ramadan" /></Hero>
      <div className="grid grid-cols-6 gap-1.5 mb-3">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => { const n = (s.log[d] || []).length; return <button key={d} onClick={() => setSel(d)} className={`aspect-square rounded-xl text-sm font-semibold border ${cur === d ? "border-white" : "border-transparent"} ${n >= 4 ? "bg-emerald-400 text-black" : n > 0 ? "bg-emerald-400/30" : d === today ? "bg-amber-400/30" : "bg-white/10"}`}>{d}</button>; })}
      </div>
      <Card>
        <p className="font-semibold mb-2">Day {cur}</p>
        {TASKS.map(([k, label, icon]) => <button key={k} onClick={() => tog(cur, k)} className="w-full flex items-center gap-3 py-2.5 border-b border-white/10 last:border-0"><span className={`w-7 h-7 rounded-full flex items-center justify-center ${has(cur, k) ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{has(cur, k) ? "✓" : icon}</span><span className={has(cur, k) ? "line-through text-white/50" : ""}>{label}</span></button>)}
      </Card>
      <Card>
        <p className="font-semibold">Laylatul Qadr nights</p><p className="text-xs text-white/55 mb-2">Seek it in the odd nights of the last ten. Tick the nights you stood in prayer.</p>
        <div className="flex gap-2 flex-wrap">{ODD.map((n) => { const on = s.nights.includes(String(n)); return <button key={n} onClick={() => setS({ ...s, nights: on ? s.nights.filter((x) => x !== String(n)) : [...s.nights, String(n)] })} className={`rounded-full px-4 py-2 ${on ? "bg-amber-400 text-black font-semibold" : "bg-white/10"}`}>{n}th ✦</button>; })}</div>
        <p className="text-sm text-white/70 mt-3">Dua: <span dir="rtl" className="font-serif">اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي</span></p>
      </Card>
    </Shell>
  );
}
