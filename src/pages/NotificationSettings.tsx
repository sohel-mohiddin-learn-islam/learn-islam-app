import { useState } from "react";
import Shell, { Card, Hero } from "@/components/Shell";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { useLocal } from "@/lib/local";
import { cancelNote, scheduleNote } from "@/lib/notify";
import { ADHAN_CHOICES, getAdhan } from "@/components/NextPrayerCard";
import { UI_LANGS, setUi, useUi } from "@/lib/i18n";

type N = { quiz: boolean; quizHour: number; deeds: boolean; deedsHour: number; challenge: boolean };
const Toggle = ({ on, set }: { on: boolean; set: (v: boolean) => void }) => <button onClick={() => set(!on)} className={`rounded-full px-4 py-1.5 text-sm font-semibold shrink-0 ${on ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{on ? "On" : "Off"}</button>;
const Hour = ({ v, set }: { v: number; set: (h: number) => void }) => <select value={v} onChange={(e) => set(+e.target.value)} className="bg-white/10 rounded-lg px-2 py-1 text-sm">{[5, 6, 7, 8, 9, 12, 15, 18, 19, 20, 21, 22].map((h) => <option key={h} value={h} className="text-black">{h}:00</option>)}</select>;

/** One place for every reminder, plus the app language. */
export default function NotificationSettings() {
  const prefs = usePrefs(); const ui = useUi();
  const [n, setN] = useLocal<N>("li_notif", { quiz: false, quizHour: 18, deeds: false, deedsHour: 21, challenge: false });
  const [msg, setMsg] = useState("");
  const apply = async (patch: Partial<N>) => {
    const next = { ...n, ...patch }; setN(next); setMsg("");
    const at = (h: number) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d; };
    let ok = true;
    if ("quiz" in patch || "quizHour" in patch) ok = next.quiz ? await scheduleNote(9301, "Daily quiz 🧠", "Five new questions are waiting. Keep your streak alive!", at(next.quizHour), true) : (await cancelNote(9301), true);
    if ("deeds" in patch || "deedsHour" in patch) ok = (next.deeds ? await scheduleNote(9302, "Daily Deeds ✅", "Have you ticked off today's good deeds?", at(next.deedsHour), true) : (await cancelNote(9302), true)) && ok;
    if ("challenge" in patch) { const d = at(9); if (next.challenge) { const j = await scheduleNote(9303, "Weekly challenge 🏆", "A new challenge is live. Answer it and climb the leaderboard.", d, { weekday: 2 }); ok = j && ok; } else await cancelNote(9303); }
    if (!ok) setMsg("Could not set a reminder. Allow notifications for the app in your phone settings.");
  };
  const row = (label: string, sub: string, right: React.ReactNode) => <div className="flex items-center gap-3 py-3 border-b border-white/10 last:border-0"><div className="flex-1 min-w-0"><p className="font-medium">{label}</p><p className="text-xs text-white/50">{sub}</p></div>{right}</div>;
  return (
    <Shell title="Reminders and language">
      <Hero><p className="text-2xl font-bold">Your reminders</p><p className="text-sm text-white/70 mt-1">Choose what the app reminds you about, and when.</p></Hero>
      <Card>
        {row("Prayer reminders", "5 minutes before each prayer. Sound: " + (ADHAN_CHOICES.find((c) => c.id === getAdhan())?.label || "Full adhan") + " (change it on Home)", <span className="text-xs text-white/50">Home</span>)}
        {row("Jumu'ah reminder", "Friday at 11:00", <Toggle on={prefs.jumuah} set={(v) => setPrefs({ jumuah: v })} />)}
        {row("Suhoor and Iftar", "Ramadan mode", <Toggle on={prefs.ramadan} set={(v) => setPrefs({ ramadan: v })} />)}
        {row("Verse of the day", `Every day at ${prefs.ayahHour}:00`, <div className="flex items-center gap-2"><Hour v={prefs.ayahHour} set={(h) => setPrefs({ ayahHour: h })} /><Toggle on={prefs.ayah} set={(v) => setPrefs({ ayah: v })} /></div>)}
        {row("Daily quiz", `Every day at ${n.quizHour}:00`, <div className="flex items-center gap-2"><Hour v={n.quizHour} set={(h) => apply({ quizHour: h })} /><Toggle on={n.quiz} set={(v) => apply({ quiz: v })} /></div>)}
        {row("Daily Deeds", `Every day at ${n.deedsHour}:00`, <div className="flex items-center gap-2"><Hour v={n.deedsHour} set={(h) => apply({ deedsHour: h })} /><Toggle on={n.deeds} set={(v) => apply({ deeds: v })} /></div>)}
        {row("Weekly challenge", "Every Monday at 9:00", <Toggle on={n.challenge} set={(v) => apply({ challenge: v })} />)}
      </Card>
      {msg && <p className="rounded-xl bg-amber-400/15 text-amber-200 text-sm px-3 py-2 mb-3">{msg}</p>}
      <Card><p className="font-semibold mb-2">Menu language</p><div className="flex flex-wrap gap-2">{UI_LANGS.map((l) => <button key={l.id} onClick={() => setUi(l.id)} className={`rounded-full px-4 py-2 text-sm ${ui === l.id ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l.label}</button>)}</div>
        <p className="text-xs text-white/50 mt-2">This translates the main menus. Lessons and stories keep their own language options.</p></Card>
    </Shell>
  );
}
