import { useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { Chips, ExplainText, LANG_OPTS, NOTE, useLevel } from "@/components/Explain";
import { findAyat, VerifiedAyah } from "@/pages/AITutor";
import { explain, explainError, LEVEL_LABEL, toExplainLang, type ExplainLang, type Level } from "@/lib/explain";
import { shareContent } from "@/lib/share";

const EXAMPLES = ["Why do we fast in Ramadan?", "What is the meaning of Bismillah?", "Why do Muslims pray five times a day?", "What is zakat and who must give it?", "Who was Prophet Ibrahim (AS)?"];

/** Ask anything about Islam and get an answer at the level you choose: like a child, a student, or in detail. */
export default function Samjhao() {
  const { language } = useLanguage();
  const [q, setQ] = useState(""), [level, setLevel] = useLevel(), [lang, setLang] = useState<ExplainLang>(toExplainLang(language));
  const [out, setOut] = useState(""), [asked, setAsked] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const { speak, stop, isSpeaking } = useSpeech();
  const go = async (text = q, lv = level, lg = lang) => {
    const t = text.trim(); if (t.length < 4 || busy) return;
    setBusy(true); setErr(""); setOut(""); setAsked(t); stop();
    try { setOut(await explain({ mode: "ask", text: t, level: lv, lang: lg })); } catch (e) { setErr(explainError(e)); }
    setBusy(false);
  };
  const refs = out ? findAyat(out) : [];
  return (
    <Shell title="Samjhao: simple answers">
      <Hero><p className="text-2xl font-bold">Ask in your own words</p><p className="text-sm text-white/70 mt-1">Choose how you want it explained, and in which language.</p></Hero>
      <Card>
        <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} maxLength={500} placeholder="Type your question about Islam…" className={inputCls} />
        <div className="mt-3"><Chips value={level} onChange={(v: Level) => { setLevel(v); if (asked) go(asked, v, lang); }} opts={(Object.keys(LEVEL_LABEL) as Level[]).map((k) => [k, LEVEL_LABEL[k]] as [Level, string])} /></div>
        <div className="mt-2"><Chips value={lang} onChange={(v: ExplainLang) => { setLang(v); if (asked) go(asked, level, v); }} opts={LANG_OPTS} /></div>
        <Btn disabled={busy || q.trim().length < 4} onClick={() => go()} className="w-full mt-3">{busy ? "Thinking…" : "Explain"}</Btn>
        {!asked && <div className="flex flex-wrap gap-1.5 mt-3">{EXAMPLES.map((e) => <button key={e} onClick={() => { setQ(e); go(e); }} className="text-xs rounded-full bg-white/10 px-3 py-1.5">{e}</button>)}</div>}
      </Card>
      {err && <p className="rounded-xl bg-amber-400/15 text-amber-100 text-sm px-3 py-2 mb-3">{err}</p>}
      {out && <Card>
        <p className="text-xs text-white/45 mb-1">You asked: {asked}</p>
        <ExplainText text={out} />
        {refs.map((r) => <VerifiedAyah key={r} refKey={r} />)}
        <div className="flex gap-2 mt-3 flex-wrap">
          <button onClick={() => (isSpeaking ? stop() : speak(out.replace(/##\s*/g, "").replace(/\n+/g, ". "), lang === "hi" ? "roman-hindi" : lang === "te" ? "roman-telugu" : "en"))} className="rounded-full bg-white/10 px-4 py-2 text-sm">{isSpeaking ? "■ Stop" : "🔊 Listen"}</button>
          <button onClick={() => shareContent({ title: asked, text: `${asked}\n\n${out.replace(/##\s*/g, "")}\n\nLearn Islam app` })} className="rounded-full bg-white/10 px-4 py-2 text-sm">Share</button>
          <Link href="/ask-scholar" className="rounded-full bg-emerald-400 text-black font-semibold px-4 py-2 text-sm">Ask a scholar</Link>
        </div>
        <p className="text-[11px] text-white/40 mt-3">{NOTE} Any verse shown in a green box was checked against the Qur'an text.</p>
      </Card>}
      <Link href="/ai-tutor" className="block text-center text-xs underline text-white/45 mt-2">Science and Islam tutor</Link>
    </Shell>
  );
}
