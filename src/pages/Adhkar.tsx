import { useEffect, useState } from "react";
import Shell, { Card, Hero } from "@/components/Shell";
import { GROUPS, type Dhikr } from "@/data/adhkar";
import { useLocal } from "@/lib/local";
import { dayKey } from "@/lib/habits";
import { cachedJson } from "@/lib/offline";
import { cancelNote, scheduleNote } from "@/lib/notify";

type Counts = Record<string, Record<string, number>>; // day -> item -> count
type Rem = { morning: boolean; evening: boolean };

function QuranText({ q }: { q: string }) {
  const [t, setT] = useState("");
  useEffect(() => { let dead = false; const url = q.includes(":") ? `https://api.alquran.cloud/v1/ayah/${q}/quran-uthmani` : `https://api.alquran.cloud/v1/surah/${q}/quran-uthmani`; cachedJson(url).then((d) => { if (dead) return; const a = d?.data; setT(a?.ayahs ? a.ayahs.map((x: any) => x.text).join(" ") : a?.text || ""); }).catch(() => {}); return () => { dead = true; }; }, [q]);
  return t ? <p className="text-2xl leading-loose text-right mt-2" dir="rtl" style={{ fontFamily: "'Amiri', serif" }}>{t}</p> : <p className="text-xs text-white/40 mt-2">Loading the text (needs internet once)…</p>;
}

/** Morning, evening and after-prayer adhkar with counters that reset each day. */
export default function Adhkar() {
  const [gid, setGid] = useState("morning");
  const [counts, setCounts] = useLocal<Counts>("li_adhkar", {});
  const [rem, setRem] = useLocal<Rem>("li_adhkar_rem", { morning: false, evening: false });
  const [msg, setMsg] = useState("");
  const today = dayKey(), g = GROUPS.find((x) => x.id === gid)!;
  const c = counts[today] || {};
  const key = (d: Dhikr) => g.id + ":" + d.id;
  const tap = (d: Dhikr) => { const n = c[key(d)] || 0; if (n >= d.times) return; setCounts({ [today]: { ...c, [key(d)]: n + 1 } }); try { navigator.vibrate?.(n + 1 >= d.times ? [30, 40, 30] : 12); } catch { /* */ } };
  const reset = (d: Dhikr) => setCounts({ [today]: { ...c, [key(d)]: 0 } });
  const done = g.items.filter((d) => (c[key(d)] || 0) >= d.times).length;
  const toggle = async (w: "morning" | "evening") => {
    const id = w === "morning" ? 9501 : 9502;
    if (rem[w]) { cancelNote(id); setRem({ ...rem, [w]: false }); return; }
    const at = new Date(); at.setHours(w === "morning" ? 6 : 17, 30, 0, 0);
    const ok = await scheduleNote(id, w === "morning" ? "Morning adhkar 🌅" : "Evening adhkar 🌇", "A few minutes of dhikr protect and calm the heart.", at, true);
    if (ok) setRem({ ...rem, [w]: true }); else setMsg("Could not set the reminder. Allow notifications in the app.");
  };
  return (
    <Shell title="Daily adhkar">
      <Hero><p className="text-2xl font-bold">{g.icon} {g.name}</p><p className="text-sm text-white/70 mt-1">{g.note}</p><p className="text-sm mt-2">{done} of {g.items.length} done today</p></Hero>
      <div className="flex gap-2 mb-3">{GROUPS.map((x) => <button key={x.id} onClick={() => setGid(x.id)} className={`flex-1 rounded-full py-2 text-xs sm:text-sm ${gid === x.id ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{x.icon} {x.name.split(" ")[0]}{x.id === "after" ? " prayer" : ""}</button>)}</div>
      {g.items.map((d) => { const n = c[key(d)] || 0, ok = n >= d.times; return (
        <Card key={d.id} className={ok ? "border-emerald-400/50" : ""}>
          <div className="flex items-start gap-2"><p className="font-semibold flex-1">{d.title}</p><span className="text-xs text-white/50 shrink-0">{d.source}</span></div>
          {d.arabic && <p className="text-2xl leading-loose text-right mt-2" dir="rtl" style={{ fontFamily: "'Amiri', serif" }}>{d.arabic}</p>}
          {d.quran && <QuranText q={d.quran} />}
          {d.translit && <p className="text-sm italic text-white/65 mt-1">{d.translit}</p>}
          <p className="text-sm text-white/80 mt-1">{d.meaning}</p>
          <div className="flex items-center gap-2 mt-3">
            <button onClick={() => tap(d)} disabled={ok} className={`flex-1 rounded-2xl py-3 font-bold ${ok ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{ok ? "✓ Done" : `Tap  ${n} / ${d.times}`}</button>
            {n > 0 && <button onClick={() => reset(d)} className="text-xs text-white/45 underline px-2">Reset</button>}
          </div>
        </Card>); })}
      <Card><p className="font-semibold mb-2">Reminders</p>
        {(["morning", "evening"] as const).map((w) => <div key={w} className="flex items-center py-1.5"><span className="flex-1 text-sm">{w === "morning" ? "Morning adhkar at 6:30" : "Evening adhkar at 5:30 pm"}</span><button onClick={() => toggle(w)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${rem[w] ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{rem[w] ? "On" : "Off"}</button></div>)}
        {msg && <p className="text-sm text-amber-300 mt-1">{msg}</p>}</Card>
    </Shell>
  );
}
