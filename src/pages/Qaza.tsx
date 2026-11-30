import Shell, { Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";

const ITEMS = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"], ["witr", "Witr"], ["fast", "Fasts"]] as const;
type S = { owed: Record<string, number>; done: Record<string, number> };

/** Counts of missed prayers and fasts still to make up. */
export default function Qaza() {
  const [s, setS] = useLocal<S>("li_qaza", { owed: {}, done: {} });
  const owed = (k: string) => s.owed[k] || 0, done = (k: string) => s.done[k] || 0, left = (k: string) => Math.max(0, owed(k) - done(k));
  const bump = (k: string, f: "owed" | "done", d: number) => setS({ ...s, [f]: { ...s[f], [k]: Math.max(0, (s[f][k] || 0) + d) } });
  const setOwed = (k: string) => { const v = prompt("How many " + k + " are still to make up? (total owed)", String(owed(k))); if (v === null) return; setS({ ...s, owed: { ...s.owed, [k]: Math.max(0, parseInt(v) || 0) } }); };
  const totalOwed = ITEMS.reduce((a, [k]) => a + owed(k), 0), totalDone = ITEMS.reduce((a, [k]) => a + Math.min(done(k), owed(k)), 0);
  const pct = totalOwed ? Math.round((totalDone / totalOwed) * 100) : 0;
  return (
    <Shell title="Qaza tracker">
      <Hero><p className="text-2xl font-bold">Make up missed prayers and fasts</p><p className="text-sm text-white/70 mt-1">Allah loves consistency. Set how many you owe, then tap “Made up” each time you complete one.</p>
        <div className="h-2 rounded-full bg-white/15 mt-3 overflow-hidden"><div className="h-full" style={{ width: pct + "%", background: "linear-gradient(90deg,#34d399,#a3e635)" }} /></div><p className="text-xs text-white/60 mt-1">{totalDone} of {totalOwed} made up · {pct}%</p></Hero>
      {ITEMS.map(([k, label]) => (
        <Card key={k}>
          <div className="flex items-center gap-3">
            <div className="flex-1"><p className="font-semibold">{label}</p><p className="text-xs text-white/55">{left(k)} left · {Math.min(done(k), owed(k))} made up</p></div>
            <button onClick={() => setOwed(k)} className="text-xs rounded-full bg-white/10 px-3 py-1.5">Set owed ({owed(k)})</button>
            <button onClick={() => { if (left(k) > 0) { bump(k, "done", 1); try { navigator.vibrate?.(20); } catch { /* */ } } }} disabled={left(k) === 0} className="rounded-full px-4 py-2 font-bold text-black disabled:opacity-40" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Made up</button>
          </div>
          {done(k) > 0 && <button onClick={() => bump(k, "done", -1)} className="text-xs text-white/45 underline mt-2">Undo one</button>}
        </Card>
      ))}
      <p className="text-xs text-white/50 mt-2">Tip: a simple way is to pray one qaza with each fard prayer. Stored on this phone and included in your cloud backup.</p>
    </Shell>
  );
}
