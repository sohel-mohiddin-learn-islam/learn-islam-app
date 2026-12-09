import { useState } from "react";
import { Link } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { ISTIKHARA_DUA, ISTIKHARA_INTRO, ISTIKHARA_MYTHS, ISTIKHARA_STEPS, ISTIKHARA_WHEN, type Tri } from "@/data/istikhara";

const AR = { fontFamily: "'Amiri', serif" } as const;
type L = "en" | "roman-hindi" | "roman-telugu";
const pickT = (t: Tri, l: L) => (l === "roman-hindi" ? t.hi : l === "roman-telugu" ? t.te : t.en);

/** Istikhara: how to pray it, and the dua in Arabic, RT (Roman Telugu), RH (Roman Hindi) and English, each with a voice. */
export default function Istikhara() {
  const { language, setLanguage } = useLanguage();
  const lang = language as L;
  const { speak, stop, isSpeaking } = useSpeech();
  const [playing, setPlaying] = useState<string | null>(null);
  const play = (key: string, text: string, v: "ar" | "en" | "hi-script" | "te-script") => {
    if (playing === key && isSpeaking) { stop(); setPlaying(null); return; }
    stop(); setPlaying(key); speak(text, v);
  };
  const Btn = ({ k, text, v, label }: { k: string; text: string; v: "ar" | "en" | "hi-script" | "te-script"; label: string }) => <button onClick={() => play(k, text, v)} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">{playing === k && isSpeaking ? "■ Stop" : `🔊 ${label}`}</button>;
  return (
    <Shell title="Istikhara">
      <Hero><div className="flex justify-center mb-2"><span className="shine-tile shine-live w-16 h-16 rounded-2xl flex items-center justify-center"><span className="shine-glyph text-3xl">🤲</span></span></div><p className="text-4xl text-center shine-text shine-text-live" dir="rtl" style={AR}>صَلَاةُ الِاسْتِخَارَةِ</p><p className="text-xl font-bold mt-2 text-center shine-text">Istikhara: asking Allah for the best choice</p><p className="text-sm text-white/75 mt-2">{pickT(ISTIKHARA_INTRO, lang)}</p></Hero>
      <div className="flex gap-2 mb-3 flex-wrap">{([["en", "English"], ["roman-hindi", "RH · Hindi"], ["roman-telugu", "RT · Telugu"]] as const).map(([k, l]) => <button key={k} onClick={() => setLanguage(k)} className={`rounded-full px-3 py-1 text-sm ${lang === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>

      <p className="font-bold mb-2">When to do it</p>
      <Card>{ISTIKHARA_WHEN.map((w, i) => <p key={i} className="text-sm text-white/85 py-1">• {pickT(w, lang)}</p>)}</Card>

      <p className="font-bold mb-2 mt-4">How to perform it</p>
      {ISTIKHARA_STEPS.map((s, i) => <Card key={i}><div className="flex gap-3"><span className="shine-tile w-7 h-7 rounded-full text-sm font-bold flex items-center justify-center shrink-0"><span className="shine-glyph">{i + 1}</span></span><div><p className="font-semibold">{pickT(s.t, lang)}</p><p className="text-sm text-white/75 mt-1">{pickT(s.d, lang)}</p></div></div></Card>)}

      <p className="font-bold mb-1 mt-4 shine-text text-lg">The dua of Istikhara</p>
      <p className="text-xs text-white/55 mb-2">Arabic · RT (Roman Telugu) · RH (Roman Hindi) · English. When you say "hadhal-amr" (this matter), name your matter. Each box has voice buttons.</p>
      {ISTIKHARA_DUA.map((d, i) => (
        <Card key={i} className="shine-card">
          <p className="text-xs uppercase tracking-wider font-semibold mb-2 shine-text">{pickT(d.part, lang)}</p>
          <p className="text-2xl leading-[2.3] text-right" dir="rtl" style={{ ...AR, color: "#ffd75e", textShadow: "0 0 10px rgba(255,200,60,.55)" }}>{d.ar}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">How to say it (English letters)</p><p className="text-sm italic text-white/70">{d.tr}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">RT · Roman Telugu</p><p className="text-sm text-white/85">{d.rt}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">RH · Roman Hindi</p><p className="text-sm text-white/85">{d.rh}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">English</p><p className="text-sm text-white/85">{d.en}</p>
          <div className="flex flex-wrap gap-2 mt-3"><Btn k={`a${i}`} text={d.ar} v="ar" label="Arabic" /><Btn k={`t${i}`} text={d.vte} v="te-script" label="Telugu" /><Btn k={`h${i}`} text={d.vhi} v="hi-script" label="Hindi" /><Btn k={`e${i}`} text={d.en} v="en" label="English" /></div>
        </Card>
      ))}
      <p className="text-xs text-white/50 mb-1">Source: Sahih al-Bukhari 1162 and 6382, narrated by Jabir ibn Abdullah (may Allah be pleased with him).</p>
      <p className="text-xs text-white/50 mb-3">The voice is your phone's text-to-speech, not a reciter. The Arabic voice needs Arabic installed in your phone's Text-to-speech settings. Learn the exact pronunciation from a teacher.</p>

      <p className="font-bold mb-2 mt-3">Common misunderstandings</p>
      <Card>{ISTIKHARA_MYTHS.map((w, i) => <p key={i} className="text-sm text-white/85 py-1">• {pickT(w, lang)}</p>)}</Card>
      <p className="text-xs text-white/45 text-center mb-2">Details such as when to say the dua (before or after salaam) differ a little between scholars. For your own situation, ask a scholar.</p>
      <Link href="/ask-scholar" className="block text-center rounded-2xl py-3 font-semibold bg-white/10">Ask a scholar</Link>
    </Shell>
  );
}
