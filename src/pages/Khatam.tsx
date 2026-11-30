import { useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { dayKey } from "@/lib/habits";
import { cancelNote, scheduleNote } from "@/lib/notify";

const PAGES = 604;
type P = { days: number; start: string; page: number; log: Record<string, number>; hour: number; remind: boolean } | null;

/** Finish the Qur'an in 30, 60 or 90 days (604 pages of the Madani mushaf). */
export default function Khatam() {
  const [p, setP] = useLocal<P>("li_khatam", null);
  const [read, setRead] = useState("");
  const [msg, setMsg] = useState("");
  const begin = (days: number) => setP({ days, start: dayKey(), page: 0, log: {}, hour: 5, remind: false });
  if (!p) return (
    <Shell title="Qur'an reading plan">
      <Hero><p className="text-2xl font-bold">Complete the Qur'an</p><p className="text-sm text-white/70 mt-1">Pick a goal and get a small portion each day.</p></Hero>
      {[[30, "1 month", "about 20 pages a day"], [60, "2 months", "about 10 pages a day"], [90, "3 months", "about 7 pages a day"]].map(([d, l, s]) => (
        <button key={d as number} onClick={() => begin(d as number)} className="w-full text-left rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-3"><p className="font-bold text-lg">{l}</p><p className="text-sm text-white/60">{s}</p></button>
      ))}
    </Shell>
  );
  const daysPassed = Math.max(0, Math.floor((new Date(dayKey()).getTime() - new Date(p.start).getTime()) / 86400000));
  const perDay = Math.ceil(PAGES / p.days);
  const shouldBe = Math.min(PAGES, perDay * (daysPassed + 1));
  const behind = Math.max(0, shouldBe - p.page);
  const todayRead = p.log[dayKey()] || 0;
  const left = PAGES - p.page;
  const remainingDays = Math.max(1, Math.ceil(left / Math.max(1, todayRead || perDay)));
  const finish = new Date(Date.now() + remainingDays * 86400000);
  const record = (pages: number) => { if (pages <= 0) return; const np = Math.min(PAGES, p.page + pages); setP({ ...p, page: np, log: { ...p.log, [dayKey()]: todayRead + (np - p.page) } }); setRead(""); try { navigator.vibrate?.(25); } catch { /* */ } };
  const toggleRemind = async () => {
    if (p.remind) { cancelNote(9102); setP({ ...p, remind: false }); return; }
    const d = new Date(); d.setHours(p.hour, 0, 0, 0);
    const ok = await scheduleNote(9102, "Qur'an time 📖", `Today's portion: about ${perDay} pages. Even a little counts.`, d, true);
    setMsg(ok ? "" : "Could not set the reminder. Allow notifications in the app."); if (ok) setP({ ...p, remind: true });
  };
  return (
    <Shell title="Qur'an reading plan">
      <Hero>
        <p className="text-xs uppercase tracking-wider text-white/60">{p.days}-day plan · day {Math.min(p.days, daysPassed + 1)}</p>
        <p className="text-4xl font-bold mt-1">{Math.round((p.page / PAGES) * 100)}%</p>
        <div className="h-2 rounded-full bg-white/15 mt-2 overflow-hidden"><div className="h-full" style={{ width: (p.page / PAGES) * 100 + "%", background: "linear-gradient(90deg,#34d399,#a3e635)" }} /></div>
        <p className="text-sm text-white/70 mt-2">Page {p.page} of {PAGES}{p.page >= PAGES ? " · Khatam, mashaAllah! 🎉" : ` · finish around ${finish.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}</p>
      </Hero>
      {p.page < PAGES && <Card>
        <p className="font-semibold">Today: read pages {p.page + 1} to {Math.min(PAGES, p.page + Math.max(1, perDay - todayRead))}</p>
        <p className="text-sm text-white/60 mt-1">{todayRead} pages read today{behind > perDay ? ` · ${behind} pages behind plan, you can catch up slowly` : ""}</p>
        <div className="flex gap-2 mt-3"><Btn onClick={() => record(Math.max(1, perDay - todayRead))} className="flex-1">✓ Finished today's portion</Btn></div>
        <div className="flex gap-2 mt-2"><input inputMode="numeric" value={read} onChange={(e) => setRead(e.target.value)} placeholder="Pages I read" className={inputCls} /><button onClick={() => record(parseInt(read) || 0)} className="rounded-xl bg-white/10 px-4">Add</button></div>
        <Link href="/surahs" className="block text-center text-sm underline text-white/70 mt-3">Open the Qur'an</Link>
      </Card>}
      <Card>
        <div className="flex items-center gap-3"><div className="flex-1"><p className="font-semibold">Daily reminder</p><p className="text-xs text-white/55">At {p.hour}:00</p></div>
          <select value={p.hour} onChange={(e) => setP({ ...p, hour: +e.target.value })} className="bg-white/10 rounded-lg px-2 py-1">{[4, 5, 6, 7, 12, 16, 19, 21].map((h) => <option key={h} value={h} className="text-black">{h}:00</option>)}</select>
          <button onClick={toggleRemind} className={`rounded-full px-4 py-2 text-sm font-semibold ${p.remind ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{p.remind ? "On" : "Off"}</button></div>
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
      </Card>
      <button onClick={() => { if (confirm("Start over and delete this plan?")) { cancelNote(9102); setP(null); } }} className="text-xs text-white/50 underline">Change or restart plan</button>
    </Shell>
  );
}
