import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { HIJRI_MONTHS, OCCASIONS, daysUntil, hijriOf, nextOccurrence, nextWhiteDays } from "@/lib/hijri";
import { cancelNote, scheduleNote } from "@/lib/notify";

/** Upcoming Islamic dates with a reminder switch for each. */
export default function IslamicDates() {
  const [on, setOn] = useLocal<string[]>("li_date_reminders", []);
  const [msg, setMsg] = useState("");
  const h = hijriOf(new Date());
  const list = [...OCCASIONS.map((o) => ({ ...o, at: nextOccurrence(o.m, o.d) })), { id: "white", name: "White Days (13, 14, 15)", m: 0, d: 13, note: "Recommended fasts every month", icon: "🌕", at: nextWhiteDays() }]
    .filter((x) => x.at).sort((a, b) => a.at!.getTime() - b.at!.getTime());
  const toggle = async (id: string, name: string, at: Date) => {
    const idx = 9200 + list.findIndex((x) => x.id === id);
    if (on.includes(id)) { cancelNote(idx); cancelNote(idx + 50); setOn(on.filter((x) => x !== id)); return; }
    const day = new Date(at); day.setHours(8, 0, 0, 0);
    const before = new Date(day); before.setDate(before.getDate() - 1); before.setHours(20, 0, 0, 0);
    let ok = false;
    if (day.getTime() > Date.now()) ok = await scheduleNote(idx, name + " 🌙", "Today is " + name + ". May Allah accept your deeds.", day);
    if (before.getTime() > Date.now()) ok = (await scheduleNote(idx + 50, name + " tomorrow", name + " is tomorrow, in shaa Allah.", before)) || ok;
    if (ok) setOn([...on, id]); else setMsg("Could not set the reminder. Allow notifications in the app.");
  };
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); } }, [msg]);
  return (
    <Shell title="Islamic dates">
      <Hero><p className="text-xs uppercase tracking-wider text-white/60">Today</p><p className="text-2xl font-bold">{h ? `${h.d} ${HIJRI_MONTHS[h.m - 1]} ${h.y} AH` : "Hijri date not available"}</p>
        <p className="text-xs text-white/55 mt-1">Dates follow the Umm al-Qura calendar. Where you live, the moon sighting may differ by a day.</p></Hero>
      {list.map((x) => { const n = daysUntil(x.at!); return (
        <Card key={x.id}><div className="flex items-center gap-3">
          <span className="text-2xl">{x.icon}</span>
          <div className="flex-1 min-w-0"><p className="font-semibold">{x.name}</p><p className="text-xs text-white/55">{x.at!.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · {n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`}</p><p className="text-xs text-white/45">{x.note}</p></div>
          <button onClick={() => toggle(x.id, x.name, x.at!)} className={`rounded-full px-3 py-1.5 text-sm shrink-0 ${on.includes(x.id) ? "bg-emerald-400 text-black font-semibold" : "bg-white/10"}`}>{on.includes(x.id) ? "🔔 On" : "🔕 Remind"}</button>
        </div></Card>); })}
      {msg && <p className="rounded-xl bg-amber-400/15 text-amber-200 text-sm px-3 py-2">{msg}</p>}
      <Link href="/calendar" className="block text-center text-sm underline text-white/60 mt-2">Full Islamic calendar</Link>
    </Shell>
  );
}
