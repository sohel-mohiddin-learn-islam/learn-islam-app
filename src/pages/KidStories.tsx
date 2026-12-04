import { useEffect, useRef, useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { useLocal } from "@/lib/local";
import { pick } from "@/lib/learn";
import { KID_STORIES } from "@/data/kidStories";

/** Short stories for children with a read-aloud mode and two easy questions. */
export default function KidStories() {
  const { language, setLanguage } = useLanguage();
  const lang = language === "roman-hindi" ? "roman-hindi" : "en";
  const [stars, setStars] = useLocal<Record<string, number>>("li_kidstories", {});
  const [id, setId] = useState<string | null>(null), [quiz, setQuiz] = useState(false), [qi, setQi] = useState(0), [ans, setAns] = useState<number | null>(null), [ok, setOk] = useState(0), [fin, setFin] = useState(false), [auto, setAuto] = useState(false);
  const { speak, stop, isSpeaking } = useSpeech();
  const halt = useRef(false);
  useEffect(() => () => { halt.current = true; stop(); }, []);
  const st = KID_STORIES.find((s) => s.id === id);
  const total = KID_STORIES.reduce((a, s) => a + (stars[s.id] || 0), 0);
  const listen = async () => {
    if (!st) return;
    if (auto) { halt.current = true; setAuto(false); stop(); return; }
    halt.current = false; setAuto(true);
    await speak(pick(st.title, language), lang);
    for (const p of st.paras) { if (halt.current) break; await speak(pick(p, language), lang); }
    if (!halt.current) await speak(`${pick(st.moral, language)}`, lang);
    setAuto(false);
  };
  const open = (s: string) => { halt.current = true; stop(); setAuto(false); setId(s); setQuiz(false); setQi(0); setAns(null); setOk(0); setFin(false); };
  if (!st) return (
    <Shell title="Stories for children">
      <Hero><p className="text-2xl font-bold">Stories from the Qur'an</p><p className="text-sm text-white/70 mt-1">Short, simple and true. Read together or tap Listen. ⭐ {total}</p></Hero>
      <div className="flex gap-2 mb-3">{([["en", "English"], ["roman-hindi", "Hinglish"]] as const).map(([k, l]) => <button key={k} onClick={() => setLanguage(k)} className={`rounded-full px-3 py-1 text-sm ${lang === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      <div className="grid grid-cols-2 gap-3">{KID_STORIES.map((s) => <button key={s.id} onClick={() => open(s.id)} className="rounded-3xl bg-white/[0.07] border border-white/10 p-4 text-left"><span className="text-4xl">{s.icon}</span><span className="block font-bold text-sm mt-2">{pick(s.title, language)}</span><span className="block text-xs text-amber-300 mt-1">{"⭐".repeat(stars[s.id] || 0) || "—"}</span></button>)}</div>
      <p className="text-[11px] text-white/40 text-center mt-4">Each story is from the Qur'an or a sound hadith, with the source shown.</p>
    </Shell>
  );
  const q = st.quiz[qi];
  return (
    <Shell title={`${st.icon} ${pick(st.title, language)}`} right={<button onClick={() => { halt.current = true; stop(); setId(null); }} className="text-sm underline text-white/60">All stories</button>}>
      {!quiz && <>
        <button onClick={listen} className={`w-full rounded-2xl py-3 mb-3 font-semibold ${auto ? "bg-red-500" : "bg-emerald-400 text-black"}`}>{auto ? "■ Stop" : "🎧 Listen to the story"}</button>
        {st.paras.map((p, i) => <Card key={i}><p className="text-lg leading-relaxed">{pick(p, language)}</p></Card>)}
        <Card className="border-amber-300/40"><p className="text-xs uppercase tracking-wider text-amber-200">What we learn</p><p className="font-semibold mt-1">{pick(st.moral, language)}</p></Card>
        <p className="text-xs text-white/40 text-center mb-3">Source: {st.src}</p>
        <Btn onClick={() => { halt.current = true; stop(); setAuto(false); setQuiz(true); }} className="w-full">Answer 2 easy questions →</Btn>
      </>}
      {quiz && !fin && <>
        <Card><p className="text-xs text-white/50 mb-1">Question {qi + 1} of {st.quiz.length}</p><p className="text-lg font-semibold mb-3">{pick(q.q, language)}</p>
          {q.o.map((o, k) => <button key={k} onClick={() => { if (ans === null) { setAns(k); if (k === q.a) setOk((x) => x + 1); } }} className={`block w-full text-left rounded-xl px-4 py-3 mb-2 border ${ans === null ? "border-white/10 bg-white/5" : k === q.a ? "border-emerald-400 bg-emerald-400/20" : ans === k ? "border-red-400 bg-red-400/20" : "border-white/10 opacity-60"}`}>{pick(o, language)}</button>)}
          {ans !== null && <p className="text-sm">{ans === q.a ? "✅ MashaAllah, correct!" : "❌ Try again next time. The right answer is green."}</p>}</Card>
        {ans !== null && <Btn onClick={() => { if (qi + 1 < st.quiz.length) { setQi(qi + 1); setAns(null); } else { const n = ok; setStars((s) => ({ ...s, [st.id]: Math.max(s[st.id] || 0, n + 1 > 3 ? 3 : n + 1) })); setFin(true); } }} className="w-full">{qi + 1 < st.quiz.length ? "Next" : "Finish"}</Btn>}
      </>}
      {fin && <Card className="text-center"><p className="text-5xl">🌟</p><p className="text-xl font-bold mt-2">Well done!</p><p className="text-white/70">You got {ok} of {st.quiz.length}.</p><Btn onClick={() => setId(null)} className="mt-3">More stories</Btn></Card>}
      {isSpeaking && null}
    </Shell>
  );
}
