import { useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/lib/learn";
import { HARAKAT, LONG_VOWELS, TAJWEED } from "@/data/qbasics";

const AR = { fontFamily: "'Amiri', serif" } as const;
type Word = { ar: string; tr: string; en: string; audio?: string };

/** Learn to read the Qur'an: the marks, simple tajweed rules, and a word-by-word reader. */
export default function QuranBasics() {
  const { language } = useLanguage();
  const [tab, setTab] = useState<"marks" | "tajweed" | "words">("marks");
  const [open, setOpen] = useState<string | null>(null);
  const [s, setS] = useState("1"), [a, setA] = useState("1"), [words, setWords] = useState<Word[] | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true); setErr(""); setWords(null);
    try {
      const r = await fetch(`https://api.quran.com/api/v4/verses/by_key/${parseInt(s) || 1}:${parseInt(a) || 1}?words=true&word_fields=text_uthmani,transliteration&language=en`);
      if (!r.ok) throw new Error("x");
      const j = await r.json();
      const w: Word[] = (j.verse?.words || []).filter((x: any) => x.char_type_name !== "end").map((x: any) => ({ ar: x.text_uthmani || x.text || "", tr: x.transliteration?.text || "", en: x.translation?.text || "", audio: x.audio_url ? (String(x.audio_url).startsWith("http") ? x.audio_url : `https://audio.qurancdn.com/${x.audio_url}`) : undefined }));
      if (!w.length) throw new Error("x");
      setWords(w);
    } catch { setErr("Could not load this verse. Check the numbers and your internet."); }
    setBusy(false);
  };
  const play = (u?: string) => { if (u) { try { new Audio(u).play().catch(() => {}); } catch { /* */ } } };
  return (
    <Shell title="Read the Qur'an">
      <Hero><p className="text-2xl font-bold">Learn to read</p><p className="text-sm text-white/70 mt-1">The marks on the letters, simple tajweed rules, and word-by-word meaning.</p></Hero>
      <div className="flex gap-1.5 mb-3">{([["marks", "1. Marks"], ["tajweed", "2. Tajweed"], ["words", "3. Word by word"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full py-2 text-sm ${tab === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>

      {tab === "marks" && <>
        <p className="text-sm text-white/70 mb-2">First learn the letters in <Link href="/arabic" className="underline">Arabic Letters</Link>. Then learn these marks. We use the letter ب (ba) so you can hear only the mark change.</p>
        <Card>{HARAKAT.map((h) => <div key={h.name} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0"><span className="text-4xl w-14 text-center" style={AR}>{h.ex}</span><div><p className="font-semibold text-sm">{h.name}</p><p className="text-xs text-white/60">{pick(h.sound, language)}</p></div></div>)}</Card>
        <Card><p className="font-semibold mb-1">Long vowels (madd)</p>{LONG_VOWELS.map((h) => <div key={h.ex} className="flex items-center gap-3 py-2"><span className="text-4xl w-14 text-center" style={AR}>{h.ex}</span><p className="text-sm text-white/75">{pick(h.rule, language)}</p></div>)}</Card>
      </>}

      {tab === "tajweed" && <>
        <p className="text-xs text-white/50 mb-2">Tajweed is best learned with a teacher who listens to you. This is a simple guide to start.</p>
        {TAJWEED.map((r) => <Card key={r.id}>
          <button onClick={() => setOpen(open === r.id ? null : r.id)} className="w-full flex justify-between text-left"><span className="font-bold">{pick(r.title, language)}</span><span className="text-white/50">{open === r.id ? "−" : "+"}</span></button>
          {open === r.id && <div className="mt-2"><p className="text-sm text-white/80">{pick(r.what, language)}</p>
            {r.letters && <p className="text-2xl text-center my-2 tracking-widest" dir="rtl" style={AR}>{r.letters}</p>}
            {r.examples.map((e) => <div key={e.ar} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 mt-1.5"><span className="text-xs text-white/60 flex-1">{pick(e.note, language)}</span><span className="text-2xl" dir="rtl" style={AR}>{e.ar}</span></div>)}</div>}
        </Card>)}
      </>}

      {tab === "words" && <>
        <Card>
          <p className="text-sm text-white/70 mb-2">Enter a surah and verse number. Tap a word to hear it.</p>
          <div className="flex gap-2"><input value={s} onChange={(e) => setS(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Surah (1-114)" className={inputCls} /><input value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Verse" className={inputCls} /></div>
          <Btn disabled={busy} onClick={load} className="w-full mt-2">{busy ? "Loading…" : "Show words"}</Btn>
          {err && <p className="text-sm text-amber-200 mt-2">{err}</p>}
        </Card>
        {words && <div className="flex flex-wrap flex-row-reverse gap-2" dir="rtl">{words.map((w, i) => <button key={i} onClick={() => play(w.audio)} dir="ltr" className="rounded-2xl bg-white/[0.07] border border-white/10 px-3 py-2 text-center min-w-[72px]"><span className="block text-2xl" dir="rtl" style={AR}>{w.ar}</span><span className="block text-[11px] text-emerald-300 mt-0.5">{w.tr}</span><span className="block text-[11px] text-white/65">{w.en}</span></button>)}</div>}
        <p className="text-[11px] text-white/35 mt-3">Word data from the Quran.com public service. Needs internet.</p>
      </>}
    </Shell>
  );
}
