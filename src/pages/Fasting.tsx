import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { dayKey } from "@/lib/habits";
import { HIJRI_MONTHS, hijriOf } from "@/lib/hijri";
import { scheduleNote } from "@/lib/notify";

type Kind = { why: string; icon: string } | null;
/** What kind of fast (if any) is recommended or forbidden on this date. */
function classify(d: Date): { label: string; icon: string; forbidden?: boolean } | null {
  const h = hijriOf(d); const wd = d.getDay();
  if (h) {
    if (h.m === 10 && h.d === 1) return { label: "Eid al-Fitr: fasting is not allowed", icon: "🚫", forbidden: true };
    if (h.m === 12 && (h.d === 10 || h.d === 11 || h.d === 12 || h.d === 13)) return { label: h.d === 10 ? "Eid al-Adha: fasting is not allowed" : "Days of Tashriq: fasting is not allowed", icon: "🚫", forbidden: true };
    if (h.m === 9) return { label: "Ramadan: obligatory fast", icon: "🌙" };
    if (h.m === 12 && h.d === 9) return { label: "Day of Arafah", icon: "⛰️" };
    if (h.m === 1 && h.d === 10) return { label: "Ashura", icon: "🤲" };
    if (h.m === 1 && (h.d === 9 || h.d === 11)) return { label: "With Ashura (9th or 11th)", icon: "🤲" };
    if (h.d >= 13 && h.d <= 15) return { label: "White Days", icon: "🌕" };
    if (h.m === 10 && h.d >= 2 && h.d <= 7) return { label: "Six days of Shawwal", icon: "✨" };
  }
  if (wd === 1) return { label: "Monday", icon: "🌱" };
  if (wd === 4) return { label: "Thursday", icon: "🌱" };
  return null;
}
void (null as Kind);

/** Sunnah fasting calendar with a log and optional reminders for the evening before. */
export default function Fasting() {
  const [log, setLog] = useLocal<Record<string, boolean>>("li_fasts", {});
  const [rem, setRem] = useLocal<boolean>("li_fast_rem", false);
  const [msg, setMsg] = useState("");
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return { d, c: classify(d) }; }).filter((x) => x.c && !(x.c.label.startsWith("Ramadan")));
  const h = hijriOf(new Date());
  const thisYear = Object.keys(log).filter((k) => log[k] && k.startsWith(String(new Date().getFullYear()))).length;
  const thisMonth = Object.keys(log).filter((k) => log[k] && k.startsWith(dayKey().slice(0, 7))).length;
  const setReminders = async () => {
    let ok = false; const nowMs = Date.now();
    for (let i = 0; i < Math.min(days.length, 12); i++) { const at = new Date(days[i].d); at.setDate(at.getDate() - 1); at.setHours(20, 30, 0, 0); if (at.getTime() > nowMs) ok = (await scheduleNote(9400 + i, "Sunnah fast tomorrow 🌙", `${days[i].c!.label}. Make your intention and eat suhoor, in shaa Allah.`, at)) || ok; }
    setRem(ok); setMsg(ok ? "Reminders set for your next fasting days." : "Could not set reminders. Allow notifications in the app.");
  };
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); } }, [msg]);
  return (
    <Shell title="Sunnah fasting">
      <Hero><p className="text-2xl font-bold">{thisMonth} fast{thisMonth === 1 ? "" : "s"} this month</p><p className="text-sm text-white/70 mt-1">{thisYear} this year{h ? ` · today is ${h.d} ${HIJRI_MONTHS[h.m - 1]}` : ""}</p></Hero>
      <Btn onClick={setReminders} className="w-full mb-3">{rem ? "🔔 Refresh reminders" : "🔔 Remind me the evening before"}</Btn>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Coming days</p>
      {days.length === 0 && <p className="text-white/60">Nothing in the next 30 days.</p>}
      {days.map(({ d, c }) => { const k = dayKey(d); const past = false; return (
        <Card key={k} className={c!.forbidden ? "opacity-70" : ""}><div className="flex items-center gap-3"><span className="text-2xl">{c!.icon}</span><div className="flex-1 min-w-0"><p className="font-semibold">{d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</p><p className="text-xs text-white/55">{c!.label}</p></div>
          {!c!.forbidden && !past && <button onClick={() => setLog({ ...log, [k]: !log[k] })} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${log[k] ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{log[k] ? "✓ Fasted" : "Mark fasted"}</button>}</div></Card>); })}
      <Card><p className="text-sm text-white/70">The Prophet ﷺ used to fast Mondays and Thursdays and encouraged fasting three days of every month. Make up missed Ramadan fasts before voluntary ones if you can, and ask a scholar if you have a health condition.</p></Card>
    </Shell>
  );
}
