import { useEffect, useRef, useState } from "react";
import { Link, useRoute } from "wouter";
import Shell, { Btn, Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { shareContent } from "@/lib/share";
import { BADGES, completeLesson, nextLesson, pick, read } from "@/lib/learn";
import { LESSONS, LEVELS, lessonById } from "@/data/lessons";

/** One lesson: read the points (or listen), then answer 3 questions. */
export default function Lesson() {
  const [, p] = useRoute("/learn/:id");
  const lesson = lessonById(p?.id || "");
  const { language, setLanguage } = useLanguage();
  const { user } = useAuth();
  const { speak, stop, isSpeaking } = useSpeech();
  const [stage, setStage] = useState<"read" | "quiz" | "done">("read");
  const [i, setI] = useState(0), [qi, setQi] = useState(0), [pickd, setPickd] = useState<number | null>(null), [score, setScore] = useState(0);
  const [res, setRes] = useState<ReturnType<typeof completeLesson> | null>(null), [auto, setAuto] = useState(false);
  const stopFlag = useRef(false);
  useEffect(() => { setStage("read"); setI(0); setQi(0); setPickd(null); setScore(0); setRes(null); stopFlag.current = true; stop(); setAuto(false); }, [p?.id]);
  useEffect(() => () => { stopFlag.current = true; stop(); }, []);
  if (!lesson) return <Shell title="Lesson"><Card><p>Lesson not found.</p><Link href="/learn" className="underline">Back to the path</Link></Card></Shell>;
  const lang = language === "roman-hindi" ? "roman-hindi" : "en";
  const pts = lesson.points, n = pts.length, qz = lesson.quiz;
  const text = (k: number) => pick(pts[k], language);

  /** Hands-free: reads every point in turn and moves the card along. */
  const listenAll = async () => {
    if (auto) { stopFlag.current = true; setAuto(false); stop(); return; }
    stopFlag.current = false; setAuto(true);
    await speak(`${pick(lesson.title, language)}. ${pick(lesson.intro, language)}`, lang);
    for (let k = i; k < n && !stopFlag.current; k++) { setI(k); await speak(text(k), lang); }
    setAuto(false);
  };
  const answer = (k: number) => {
    if (pickd !== null) return;
    setPickd(k);
    if (k === qz[qi].a) setScore((s) => s + 1);
  };
  const nextQ = () => {
    if (qi + 1 < qz.length) { setQi(qi + 1); setPickd(null); return; }
    const final = score;
    setRes(completeLesson(lesson.id, final, qz.length)); setStage("done");
  };
  const upnext = nextLesson(read());
  const passed = score >= 2;
  const lv = res?.levelDone ? LEVELS.find((x) => x.n === res.levelDone) : null;

  return (
    <Shell title={`${lesson.icon} ${pick(lesson.title, language)}`}>
      <div className="flex gap-2 mb-3">
        {([["en", "English"], ["roman-hindi", "Hinglish"]] as const).map(([k, l]) => <button key={k} onClick={() => setLanguage(k)} className={`rounded-full px-3 py-1 text-sm ${lang === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}
        {stage === "read" && <button onClick={listenAll} className={`ml-auto rounded-full px-3 py-1 text-sm ${auto ? "bg-red-500" : "bg-emerald-400 text-black font-semibold"}`}>{auto ? "■ Stop" : "🎧 Listen"}</button>}
      </div>

      {stage === "read" && <>
        <p className="text-sm text-white/70 mb-3">{pick(lesson.intro, language)}</p>
        <div className="flex gap-1 mb-3">{pts.map((_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k <= i ? "bg-emerald-400" : "bg-white/15"}`} />)}</div>
        <Card className="min-h-[170px] flex flex-col justify-center">
          <p className="text-xs text-white/45 mb-2">Point {i + 1} of {n}</p>
          <p className="text-lg leading-relaxed">{text(i)}</p>
          <button onClick={() => (isSpeaking ? stop() : speak(text(i), lang))} className="self-start mt-3 text-sm rounded-full bg-white/10 px-3 py-1">{isSpeaking && !auto ? "■ Stop" : "🔊 Read this"}</button>
        </Card>
        <div className="flex gap-2 mb-3">
          <button disabled={i === 0} onClick={() => { stop(); setI(i - 1); }} className="rounded-2xl bg-white/10 px-5 py-3 disabled:opacity-30">←</button>
          {i < n - 1 ? <Btn onClick={() => { stop(); setI(i + 1); }} className="flex-1">Next</Btn> : <Btn onClick={() => { stop(); stopFlag.current = true; setStage("quiz"); }} className="flex-1">Check what I learned →</Btn>}
        </div>
        {lesson.terms.length > 0 && <Card><p className="text-xs uppercase tracking-wider text-white/45 mb-2">Words to know</p>{lesson.terms.map((t) => <p key={t.t} className="text-sm py-0.5"><b>{t.t}</b> <span className="text-white/60">= {pick(t.m, language)}</span></p>)}</Card>}
        <p className="text-xs text-white/40 text-center">Source: {lesson.src}</p>
      </>}

      {stage === "quiz" && <>
        <p className="text-xs text-white/50 mb-2">Question {qi + 1} of {qz.length}</p>
        <Card><p className="font-semibold text-lg mb-3">{pick(qz[qi].q, language)}</p>
          {qz[qi].o.map((o, k) => {
            const right = k === qz[qi].a, chosen = pickd === k;
            return <button key={k} onClick={() => answer(k)} className={`block w-full text-left rounded-xl px-4 py-3 mb-2 border ${pickd === null ? "border-white/10 bg-white/5" : right ? "border-emerald-400 bg-emerald-400/20" : chosen ? "border-red-400 bg-red-400/20" : "border-white/10 bg-white/5 opacity-60"}`}>{pick(o, language)}</button>;
          })}
          {pickd !== null && <p className="text-sm mt-1">{pickd === qz[qi].a ? "✅ Correct, MashaAllah!" : "❌ Not this time. The right answer is highlighted."}</p>}
        </Card>
        {pickd !== null && <Btn onClick={nextQ} className="w-full">{qi + 1 < qz.length ? "Next question" : "See my result"}</Btn>}
      </>}

      {stage === "done" && res && <>
        <Card className="text-center">
          <p className="text-5xl">{passed ? "🌟" : "📖"}</p>
          <p className="text-xl font-bold mt-2">{passed ? "Lesson complete!" : "Good try. Read it once more."}</p>
          <p className="text-white/70 mt-1">You got {score} of {qz.length} · +{res.xp} points · 🔥 {res.streak} day streak</p>
          {res.newBadges.length > 0 && <div className="mt-3 flex flex-wrap gap-2 justify-center">{res.newBadges.map((b) => BADGES[b] && <span key={b} className="rounded-full bg-emerald-400/20 border border-emerald-400/50 px-3 py-1 text-sm">{BADGES[b][0]} {BADGES[b][1]}</span>)}</div>}
        </Card>
        {lv && <Card className="text-center border-amber-300/50" ><p className="text-xs uppercase tracking-widest text-amber-200">Certificate</p><p className="text-lg font-bold mt-1">{user?.displayName || "Learner"}</p><p className="text-sm text-white/70">has completed</p><p className="font-bold">{lv.icon} {pick(lv.name, language)}</p><p className="text-xs text-white/50 mt-1">{new Date().toLocaleDateString()} · Learn Islam app</p>
          <button onClick={() => shareContent({ title: "My Learn Islam certificate", text: `${user?.displayName || "I"} completed "${lv.name.en}" in the Learn Islam app. Alhamdulillah!` })} className="mt-3 rounded-full bg-white text-black font-semibold px-5 py-2 text-sm">Share</button></Card>}
        <div className="flex gap-2">
          {!passed && <Btn onClick={() => { setStage("read"); setI(0); setQi(0); setPickd(null); setScore(0); }} className="flex-1">Read again</Btn>}
          {passed && upnext && <Link href={`/learn/${upnext.id}`} className="flex-1 text-center rounded-2xl py-3 font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Next lesson →</Link>}
          <Link href="/learn" className="flex-1 text-center rounded-2xl py-3 font-semibold bg-white/10">All lessons</Link>
        </div>
        <p className="text-xs text-white/40 text-center mt-3">{LESSONS.length} lessons in total</p>
      </>}
    </Shell>
  );
}
