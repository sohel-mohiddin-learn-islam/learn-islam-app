import { Link } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { useLocal } from "@/lib/local";
import { scheduleNote, cancelNote } from "@/lib/notify";
import { BADGES, nextLesson, pick, useLearn } from "@/lib/learn";
import { LESSONS, LEVELS } from "@/data/lessons";
import { useState } from "react";

const REM_ID = 9201;
/** The learning path: lessons in order, today's lesson, streak and badges. */
export default function Learn() {
  const { language } = useLanguage();
  const s = useLearn();
  const next = nextLesson(s);
  const doneN = LESSONS.filter((l) => s.done[l.id]).length;
  const [rem, setRem] = useLocal("li_learn_rem", { on: false, time: "08:00" });
  const [msg, setMsg] = useState("");
  const setReminder = async (on: boolean, time: string) => {
    setMsg("");
    if (!on) { await cancelNote(REM_ID); setRem({ on: false, time }); return; }
    const [h, m] = time.split(":").map(Number), at = new Date(); at.setHours(h || 8, m || 0, 0, 0);
    const ok = await scheduleNote(REM_ID, "📖 Today's Islam lesson is ready", "A 3-minute lesson. Keep your streak going.", at, true);
    if (ok) setRem({ on: true, time }); else setMsg("Could not set the reminder. Allow notifications for Learn Islam in phone settings.");
  };
  return (
    <Shell title="Learn Islam">
      <Hero>
        <p className="text-2xl font-bold">Learn step by step</p>
        <p className="text-sm text-white/70 mt-1">Short lessons in simple words. Each ends with a small check.</p>
        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          <div className="rounded-2xl bg-black/25 py-2"><p className="text-xl font-bold">🔥 {s.streak}</p><p className="text-[11px] text-white/60">day streak</p></div>
          <div className="rounded-2xl bg-black/25 py-2"><p className="text-xl font-bold">⭐ {s.xp}</p><p className="text-[11px] text-white/60">points</p></div>
          <div className="rounded-2xl bg-black/25 py-2"><p className="text-xl font-bold">{doneN}/{LESSONS.length}</p><p className="text-[11px] text-white/60">lessons</p></div>
        </div>
        <div className="h-2 rounded-full bg-black/30 mt-3 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${(doneN / LESSONS.length) * 100}%` }} /></div>
      </Hero>

      {next ? (
        <Link href={`/learn/${next.id}`} className="block rounded-2xl p-4 mb-4 text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Today's lesson</p>
          <p className="text-lg font-bold mt-0.5">{next.icon} {pick(next.title, language)}</p>
          <p className="text-sm opacity-80">About 3 minutes · tap to start</p>
        </Link>
      ) : <Card className="text-center"><p className="text-3xl">🎉</p><p className="font-bold mt-1">You finished every lesson, MashaAllah!</p><p className="text-sm text-white/60">Revise with the Daily Quiz and flashcards.</p></Card>}

      <div className="grid grid-cols-2 gap-2 mb-4">
        {([["/samjhao", "💡", "Simple answers", "Ask in your words"], ["/read-quran", "📖", "Read the Qur'an", "Marks, tajweed, words"], ["/flashcards", "🃏", "Flashcards", "Remember with spaced review"], ["/istikhara", "🤲", "Istikhara", "How to pray and the dua"], ["/courses", "🎓", "Scholar courses", "Join and do homework"], ["/seerah", "🕋", "Seerah timeline", "Life of the Prophet ﷺ"], ["/kid-stories", "🧒", "Kids stories", "Read and listen"], ["/daily-quiz", "❓", "Daily quiz", "5 questions a day"]] as const).map(([h, i, t, d]) => <Link key={h} href={h} className="rounded-2xl bg-white/[0.06] border border-white/10 p-3"><p className="text-xl">{i}</p><p className="font-semibold text-sm mt-0.5">{t}</p><p className="text-[11px] text-white/50">{d}</p></Link>)}
      </div>

      {LEVELS.map((lv) => {
        const ls = LESSONS.filter((l) => l.level === lv.n), d = ls.filter((l) => s.done[l.id]).length;
        return (
          <div key={lv.n} className="mb-4">
            <div className="flex items-end justify-between mb-2"><div><p className="font-bold">{lv.icon} {pick(lv.name, language)}</p><p className="text-xs text-white/55">{pick(lv.blurb, language)}</p></div><span className="text-xs text-white/60">{d}/{ls.length}</span></div>
            {ls.map((l) => (
              <Link key={l.id} href={`/learn/${l.id}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.06] border border-white/10 p-3 mb-2">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 ${s.done[l.id] ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{s.done[l.id] ? "✓" : l.icon}</span>
                <span className="flex-1 min-w-0"><span className="block font-semibold text-sm">{pick(l.title, language)}</span>{s.done[l.id] && <span className="text-xs text-white/50">Score {s.done[l.id].score}/{l.quiz.length}</span>}</span>
                <span className="text-white/40">›</span>
              </Link>
            ))}
          </div>
        );
      })}

      <Card>
        <p className="font-semibold mb-1">⏰ Daily lesson reminder</p>
        <div className="flex items-center gap-2"><input type="time" value={rem.time} onChange={(e) => setRem({ ...rem, time: e.target.value })} className="bg-white/10 rounded-xl px-3 py-2" />
          <button onClick={() => setReminder(!rem.on, rem.time)} className={`rounded-full px-4 py-2 text-sm font-semibold ${rem.on ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{rem.on ? "On" : "Turn on"}</button>
          {rem.on && <button onClick={() => setReminder(true, rem.time)} className="text-xs underline text-white/55">Update time</button>}</div>
        {msg && <p className="text-xs text-amber-200 mt-2">{msg}</p>}
      </Card>

      {s.badges.length > 0 && <Card><p className="font-semibold mb-2">Your badges</p><div className="flex flex-wrap gap-2">{s.badges.map((b) => BADGES[b] && <span key={b} className="rounded-full bg-white/10 px-3 py-1 text-sm">{BADGES[b][0]} {BADGES[b][1]}</span>)}</div></Card>}
      <p className="text-xs text-white/40 text-center mt-2">These lessons teach widely agreed basics. For rulings about your own situation, ask a scholar.</p>
    </Shell>
  );
}
