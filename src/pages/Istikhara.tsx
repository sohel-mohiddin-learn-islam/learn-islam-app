import { Link } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { pick } from "@/lib/learn";
import { ISTIKHARA_DUA, ISTIKHARA_INTRO, ISTIKHARA_MYTHS, ISTIKHARA_STEPS, ISTIKHARA_WHEN } from "@/data/istikhara";

const AR = { fontFamily: "'Amiri', serif" } as const;
/** Istikhara: how to pray it, and the dua in Arabic, transliteration (RT), Roman Hindi (RH) and English. */
export default function Istikhara() {
  const { language, setLanguage } = useLanguage();
  const lang = language === "roman-hindi" ? "roman-hindi" : "en";
  const { speak, stop, isSpeaking } = useSpeech();
  return (
    <Shell title="Istikhara">
      <Hero><p className="text-3xl text-center" dir="rtl" style={AR}>صَلَاةُ الِاسْتِخَارَةِ</p><p className="text-xl font-bold mt-2 text-center">Istikhara: asking Allah for the best choice</p><p className="text-sm text-white/75 mt-2">{pick(ISTIKHARA_INTRO, language)}</p></Hero>
      <div className="flex gap-2 mb-3">{([["en", "English steps"], ["roman-hindi", "Hinglish steps"]] as const).map(([k, l]) => <button key={k} onClick={() => setLanguage(k)} className={`rounded-full px-3 py-1 text-sm ${lang === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>

      <p className="font-bold mb-2">When to do it</p>
      <Card>{ISTIKHARA_WHEN.map((w, i) => <p key={i} className="text-sm text-white/85 py-1">• {pick(w, language)}</p>)}</Card>

      <p className="font-bold mb-2 mt-4">How to perform it</p>
      {ISTIKHARA_STEPS.map((s, i) => <Card key={i}><div className="flex gap-3"><span className="w-7 h-7 rounded-full bg-emerald-400 text-black text-sm font-bold flex items-center justify-center shrink-0">{i + 1}</span><div><p className="font-semibold">{pick(s.t, language)}</p><p className="text-sm text-white/75 mt-1">{pick(s.d, language)}</p></div></div></Card>)}

      <p className="font-bold mb-1 mt-4">The dua of Istikhara</p>
      <p className="text-xs text-white/55 mb-2">Arabic · RT (Roman transliteration) · RH (Roman Hindi) · English. Say "hadhal-amr" (this matter) and name your matter.</p>
      {ISTIKHARA_DUA.map((d, i) => (
        <Card key={i}>
          <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2">{pick(d.part, language)}</p>
          <p className="text-2xl leading-[2.3] text-right" dir="rtl" style={{ ...AR, color: "#f5d78a" }}>{d.ar}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">RT</p><p className="text-sm italic text-white/80">{d.rt}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">RH</p><p className="text-sm text-white/85">{d.rh}</p>
          <p className="text-[11px] uppercase tracking-wider text-white/40 mt-3">English</p><p className="text-sm text-white/85">{d.en}</p>
          <button onClick={() => (isSpeaking ? stop() : speak(d.rt, "en"))} className="mt-3 rounded-full bg-white/10 px-4 py-2 text-sm">{isSpeaking ? "■ Stop" : "🔊 Listen (transliteration)"}</button>
        </Card>
      ))}
      <p className="text-xs text-white/50 mb-3">Source: Sahih al-Bukhari 1162 and 6382, narrated by Jabir ibn Abdullah (may Allah be pleased with him). The Arabic has the vowel marks (harakat); learn the exact pronunciation from a teacher.</p>

      <p className="font-bold mb-2 mt-3">Common misunderstandings</p>
      <Card>{ISTIKHARA_MYTHS.map((w, i) => <p key={i} className="text-sm text-white/85 py-1">• {pick(w, language)}</p>)}</Card>
      <p className="text-xs text-white/45 text-center mb-2">Details such as when to say the dua (before or after salaam) differ a little between scholars. For your own situation, ask a scholar.</p>
      <Link href="/ask-scholar" className="block text-center rounded-2xl py-3 font-semibold bg-white/10">Ask a scholar</Link>
    </Shell>
  );
}
