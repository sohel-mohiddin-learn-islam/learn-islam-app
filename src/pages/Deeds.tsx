import { useMemo, useState } from "react";
import { HABIT_BADGES, dayKey, doneOn, dayKept, getHabits, saveHabits, streaks, type HabitStore } from "@/lib/habits";

export default function Deeds() {
  const [h, setH] = useState<HabitStore>(() => getHabits());
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState("");
  const today = dayKey();
  const persist = (n: HabitStore) => { saveHabits(n); setH(n); };
  const done = doneOn(h, today);
  const on = h.goals.filter((g) => g.on);
  const pct = on.length ? Math.round((on.filter((g) => done.includes(g.id)).length / on.length) * 100) : 0;
  const st = useMemo(() => streaks(h), [h]);

  const toggle = (id: string) => {
    const g = h.goals.find((x) => x.id === id);
    if (g?.auto) return; // counted from the tasbih
    const list = new Set(h.log[today] || []);
    list.has(id) ? list.delete(id) : list.add(id);
    try { navigator.vibrate?.(15); } catch { /* ignore */ }
    persist({ ...h, log: { ...h.log, [today]: Array.from(list) } });
  };
  const addGoal = () => {
    const n = name.trim(); if (!n) return;
    persist({ ...h, goals: [...h.goals, { id: "c" + Date.now(), name: n.slice(0, 40), icon: "✅", on: true }] });
    setName("");
  };
  const cal = Array.from({ length: 35 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (34 - i)); const k = dayKey(d); return { k, d, kept: dayKept(h, k), some: doneOn(h, k).length > 0 }; });
  const R = 52, C = 2 * Math.PI * R;

  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">Daily Deeds</h1>
          <button onClick={() => setEdit((e) => !e)} className="ml-auto rounded-full bg-white/10 px-3 py-1.5 text-sm">{edit ? "Done" : "⚙️ Goals"}</button>
        </div>

        <div className="rounded-3xl p-5 mb-4 border border-white/10 flex items-center gap-5" style={{ background: "linear-gradient(135deg, rgba(16,185,129,.25), rgba(99,102,241,.18))" }}>
          <div className="relative w-28 h-28 shrink-0">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" />
              <circle cx="60" cy="60" r={R} fill="none" stroke="#34d399" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} className="transition-all duration-500" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-extrabold">{pct}%</span><span className="text-[10px] text-white/60">today</span></div>
          </div>
          <div className="flex-1">
            <p className="text-3xl font-extrabold">🔥 {st.current}<span className="text-base font-medium text-white/70"> day streak</span></p>
            <p className="text-sm text-white/65 mt-1">Best: {st.best} days · Perfect days: {st.perfect}</p>
            <p className="text-xs text-white/50 mt-2">Finish 80% of your goals to keep the streak.</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10 overflow-hidden mb-4">
          {(edit ? h.goals : on).map((g) => {
            const isDone = done.includes(g.id);
            return edit ? (
              <button key={g.id} onClick={() => persist({ ...h, goals: h.goals.map((x) => (x.id === g.id ? { ...x, on: !x.on } : x)) })} className="w-full flex items-center gap-3 px-4 py-3 text-left">
                <span className="w-8 text-center text-xl">{g.icon}</span><span className="flex-1">{g.name}</span>
                <span className={`w-11 h-6 rounded-full p-0.5 ${g.on ? "bg-emerald-400" : "bg-white/20"}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${g.on ? "translate-x-5" : ""}`} /></span>
                {g.id.startsWith("c") && <span onClick={(e) => { e.stopPropagation(); persist({ ...h, goals: h.goals.filter((x) => x.id !== g.id) }); }} className="text-white/50 pl-1">🗑</span>}
              </button>
            ) : (
              <button key={g.id} onClick={() => toggle(g.id)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
                <span className="w-8 text-center text-xl">{g.icon}</span>
                <span className={`flex-1 ${isDone ? "line-through text-white/50" : ""}`}>{g.name}{g.auto && !isDone && <span className="block text-xs text-white/40 no-underline">Counts automatically from Tasbih</span>}</span>
                <span className={`w-7 h-7 rounded-full flex items-center justify-center border ${isDone ? "bg-emerald-400 border-emerald-300 text-black" : "border-white/30"}`}>{isDone ? "✓" : ""}</span>
              </button>
            );
          })}
          {!edit && on.length === 0 && <p className="p-4 text-white/60 text-sm">No goals yet. Tap ⚙️ Goals to choose some.</p>}
        </div>

        {edit && (
          <div className="flex gap-2 mb-4">
            <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addGoal()} maxLength={40} placeholder="Add your own goal…" className="flex-1 min-w-0 rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 outline-none placeholder:text-white/35" />
            <button onClick={addGoal} className="rounded-xl bg-emerald-400 text-black font-bold px-5">Add</button>
          </div>
        )}

        <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Last 5 weeks</p>
        <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-4">
          <div className="grid grid-cols-7 gap-1.5">
            {cal.map((c) => (
              <div key={c.k} title={c.k} className={`aspect-square rounded-lg flex items-center justify-center text-[10px] ${c.k === today ? "ring-2 ring-white" : ""} ${c.kept ? "bg-emerald-400 text-black font-bold" : c.some ? "bg-emerald-400/30" : "bg-white/10 text-white/40"}`}>{c.d.getDate()}</div>
            ))}
          </div>
          <p className="text-[11px] text-white/45 mt-3">🟩 goal reached · lighter = some done</p>
        </div>

        <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Badges</p>
        <div className="grid grid-cols-3 gap-2">
          {HABIT_BADGES.map((b) => { const got = b.need(st); return (
            <div key={b.id} className={`rounded-2xl border p-3 text-center ${got ? "bg-white/[0.08] border-emerald-400/40" : "bg-white/[0.03] border-white/10 opacity-50"}`}>
              <div className={`text-3xl ${got ? "" : "grayscale"}`}>{b.icon}</div><p className="text-[11px] mt-1">{b.name}</p>
            </div>
          ); })}
        </div>
        <p className="text-[11px] text-center text-white/40 mt-5">Your deeds are saved on this phone.</p>
      </div>
    </div>
  );
}
