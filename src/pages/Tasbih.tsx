import PageHero from "@/components/PageHero";
import { useState } from "react";
import { DHIKR, dayKey, getTasbih, saveTasbih, type TasbihStore } from "@/lib/habits";

export default function Tasbih() {
  const [t, setT] = useState<TasbihStore>(() => getTasbih());
  const [vibrate, setVibrate] = useState(true);
  const cur = DHIKR.find((d) => d.id === t.dhikr) || DHIKR[0];
  const [target, setTarget] = useState(cur.target);
  const count = t.counts[cur.id] || 0;
  const today = t.days[dayKey()] || 0;

  const update = (fn: (x: TasbihStore) => TasbihStore) => setT((x) => { const n = fn(x); saveTasbih(n); return n; });
  const buzz = (p: number | number[]) => { if (vibrate && navigator.vibrate) navigator.vibrate(p); };

  const increment = () => {
    const next = count + 1;
    buzz(next % target === 0 ? [80, 40, 80] : 25);
    update((x) => ({ ...x, counts: { ...x.counts, [cur.id]: next }, days: { ...x.days, [dayKey()]: (x.days[dayKey()] || 0) + 1 }, lifetime: x.lifetime + 1 }));
  };
  const reset = () => { buzz([50, 30, 50]); update((x) => ({ ...x, counts: { ...x.counts, [cur.id]: 0 } })); };
  const pick = (id: string) => { const d = DHIKR.find((x) => x.id === id)!; setTarget(d.target); update((x) => ({ ...x, dhikr: id })); };

  const percentage = Math.min(((count % target || (count > 0 ? target : 0)) / target) * 100, 100);
  const completed = Math.floor(count / target);
  // last 7 days
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { k: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2), n: t.days[dayKey(d)] || 0 }; });
  const max = Math.max(100, ...week.map((w) => w.n));

  return (
    <div className="min-h-full bg-background flex flex-col items-center px-4 py-8">
      <PageHero tone="teal" title="Tasbih" arabic="سبحان الله" subtitle="Count your dhikr with a tap." className="w-full max-w-lg" />

      <div className="grid grid-cols-3 gap-2 w-full max-w-sm mb-5 text-center">
        <div className="rounded-xl bg-card border border-border py-2"><p className="text-xl font-bold text-primary">{today}</p><p className="text-[11px] text-muted-foreground">Today</p></div>
        <div className="rounded-xl bg-card border border-border py-2"><p className="text-xl font-bold text-primary">{t.lifetime}</p><p className="text-[11px] text-muted-foreground">All time</p></div>
        <div className="rounded-xl bg-card border border-border py-2"><p className="text-xl font-bold text-primary">{completed}</p><p className="text-[11px] text-muted-foreground">Rounds</p></div>
      </div>

      <div className="flex gap-2 overflow-x-auto w-full max-w-sm pb-2 mb-3">
        {DHIKR.map((d) => (
          <button key={d.id} onClick={() => pick(d.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-sm ${d.id === cur.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{d.en}</button>
        ))}
      </div>
      <p className="font-serif text-2xl text-foreground mb-3" dir="rtl">{cur.ar}</p>

      <div className="flex gap-3 mb-6">
        {[33, 99, 100].map((x) => (
          <button key={x} onClick={() => setTarget(x)} className={`px-4 py-2 rounded-full font-serif text-sm ${target === x ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{x}</button>
        ))}
      </div>

      <div className="relative w-64 h-64 mb-4 select-none" onClick={increment}>
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted" />
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={`${2 * Math.PI * 45}`} strokeDashoffset={`${2 * Math.PI * 45 * (1 - percentage / 100)}`} className="text-primary transition-all duration-200" strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-bold font-serif text-primary">{count % target || (count > 0 ? target : 0)}</span>
          <span className="text-muted-foreground text-sm mt-1">of {target}</span>
          {completed > 0 && <span className="text-secondary text-xs mt-1">✓ {completed}x completed</span>}
        </div>
      </div>
      <p className="text-muted-foreground text-sm mb-4">Tap the circle to count</p>

      <div className="flex items-center gap-4 mb-6">
        <button onClick={reset} className="px-6 py-2.5 bg-muted text-muted-foreground rounded-full font-serif">Reset</button>
        <button onClick={() => setVibrate((v) => !v)} className={`px-6 py-2.5 rounded-full font-serif ${vibrate ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{vibrate ? "📳 Vibration on" : "Vibration off"}</button>
      </div>

      <div className="w-full max-w-sm rounded-2xl bg-card border border-border p-4">
        <p className="text-sm font-semibold mb-3">Last 7 days</p>
        <div className="flex items-end justify-between gap-2 h-24">
          {week.map((w) => (
            <div key={w.k} className="flex-1 flex flex-col items-center justify-end h-full">
              <span className="text-[10px] text-muted-foreground mb-1">{w.n || ""}</span>
              <div className="w-full rounded-t bg-primary/80" style={{ height: `${Math.max(4, (w.n / max) * 100)}%`, opacity: w.n ? 1 : 0.2 }} />
              <span className="text-[10px] text-muted-foreground mt-1">{w.label}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">100 dhikr in a day also ticks your Daily Deeds goal.</p>
      </div>
    </div>
  );
}
