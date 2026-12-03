import { useState } from "react";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { dayKey } from "@/lib/habits";

const P = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]] as const;
type Day = Partial<Record<(typeof P)[number][0], 1 | 2>> & { q?: boolean }; // 1 = prayed, 2 = in congregation, q = missed ones already sent to Qaza
type Store = Record<string, Day>;
const done = (d?: Day) => (d ? P.filter(([k]) => d[k]).length : 0);

/** Tick the five prayers every day, with a streak and a month view. */
export default function PrayerTracker() {
  const [s, setS] = useLocal<Store>("li_prayers", {});
  const [sel, setSel] = useState(dayKey());
  const [msg, setMsg] = useState("");
  const [qaza, setQaza] = useLocal<{ owed: Record<string, number>; done: Record<string, number> }>("li_qaza", { owed: {}, done: {} });
  const today = dayKey();
  const cur = s[sel] || {};
  const cycle = (k: (typeof P)[number][0]) => { const v = cur[k]; const n = !v ? 1 : v === 1 ? 2 : undefined; const d = { ...cur }; if (n) d[k] = n as 1 | 2; else delete d[k]; setS({ ...s, [sel]: d }); try { navigator.vibrate?.(15); } catch { /* */ } };
  // streak: consecutive complete days ending today (today may still be in progress)
  const key = (n: number) => dayKey(new Date(Date.now() - n * 86400000));
  let streak = 0; for (let i = done(s[today]) === 5 ? 0 : 1; i < 4000; i++) { if (done(s[key(i)]) === 5) streak++; else break; }
  let best = 0, run = 0; Object.keys(s).sort().forEach((d, i, a) => { const prev = i ? new Date(a[i - 1]).getTime() : 0; if (done(s[d]) === 5) { run = i && new Date(d).getTime() - prev === 86400000 && done(s[a[i - 1]]) === 5 ? run + 1 : 1; best = Math.max(best, run); } else run = 0; });
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), dim = new Date(y, m + 1, 0).getDate();
  const monthKeys = Array.from({ length: dim }, (_, i) => dayKey(new Date(y, m, i + 1)));
  const passed = monthKeys.filter((k) => k <= today);
  const monthPrayed = passed.reduce((a, k) => a + done(s[k]), 0);
  const pct = passed.length ? Math.round((monthPrayed / (passed.length * 5)) * 100) : 0;
  const missed = P.filter(([k]) => !cur[k]);
  const sendQaza = () => {
    if (cur.q || sel >= today || missed.length === 0) return;
    const owed = { ...qaza.owed }; for (const [k] of missed) owed[k] = (owed[k] || 0) + 1;
    setQaza({ ...qaza, owed }); setS({ ...s, [sel]: { ...cur, q: true } }); setMsg(`${missed.length} missed prayer${missed.length > 1 ? "s" : ""} added to your Qaza tracker.`);
  };
  return (
    <Shell title="Prayer tracker">
      <Hero><div className="flex items-center gap-4"><div className="flex-1"><p className="text-3xl font-bold">🔥 {streak}</p><p className="text-sm text-white/70">day streak · best {best}</p></div><div className="text-right"><p className="text-3xl font-bold">{pct}%</p><p className="text-sm text-white/70">this month</p></div></div></Hero>
      <Card>
        <p className="font-semibold mb-1">{sel === today ? "Today" : new Date(sel + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
        <p className="text-xs text-white/50 mb-2">Tap once for “prayed”, twice for “in congregation”, again to clear.</p>
        {P.map(([k, label]) => <button key={k} onClick={() => cycle(k)} className="w-full flex items-center gap-3 py-3 border-b border-white/10 last:border-0"><span className={`w-9 h-9 rounded-full flex items-center justify-center text-lg ${cur[k] === 2 ? "bg-amber-400 text-black" : cur[k] ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{cur[k] === 2 ? "👥" : cur[k] ? "✓" : ""}</span><span className="flex-1 text-left">{label}</span><span className="text-xs text-white/50">{cur[k] === 2 ? "In congregation" : cur[k] ? "Prayed" : ""}</span></button>)}
        {sel < today && missed.length > 0 && !cur.q && <button onClick={sendQaza} className="w-full mt-3 rounded-xl bg-white/10 py-2.5 text-sm">Add {missed.length} missed to my Qaza tracker</button>}
        {msg && <p className="text-sm text-emerald-300 mt-2">{msg}</p>}
      </Card>
      <Card>
        <p className="font-semibold mb-2">{now.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
        <div className="grid grid-cols-7 gap-1.5">{monthKeys.map((k, i) => { const n = done(s[k]); const future = k > today; return <button key={k} disabled={future} onClick={() => { setSel(k); setMsg(""); }} className={`aspect-square rounded-lg text-xs font-semibold border ${sel === k ? "border-white" : "border-transparent"} ${future ? "bg-white/[0.03] text-white/25" : n === 5 ? "bg-emerald-400 text-black" : n > 0 ? "bg-emerald-400/35" : "bg-white/10"}`}>{i + 1}</button>; })}</div>
      </Card>
    </Shell>
  );
}
