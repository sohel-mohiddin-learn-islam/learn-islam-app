import { useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { LETTERS, TAJWEED, type Letter } from "@/data/arabicLetters";
import { useLocal } from "@/lib/local";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const ZWJ = "‍";
const forms = (l: Letter) => ({ alone: l.ch, start: l.join ? l.ch + ZWJ : l.ch, mid: l.join ? ZWJ + l.ch + ZWJ : ZWJ + l.ch, end: ZWJ + l.ch });
const say = async (text: string) => { try { await TextToSpeech.stop(); await TextToSpeech.speak({ text, lang: "ar-SA", rate: 0.7, volume: 1, pitch: 1, category: "ambient" }); } catch { /* no voice installed */ } };

/** Arabic letters for beginners with forms, sounds, a quiz and tajweed colours. */
export default function ArabicLetters() {
  const [tab, setTab] = useState<"letters" | "quiz" | "tajweed">("letters");
  const [open, setOpen] = useState<Letter | null>(null);
  const [known, setKnown] = useLocal<string[]>("li_letters", []);
  const [q, setQ] = useState(() => newQ());
  const [score, setScore] = useState({ ok: 0, n: 0 });
  const [picked, setPicked] = useState<string | null>(null);
  function newQ() { const a = LETTERS[Math.floor(Math.random() * LETTERS.length)]; const o = new Set([a.name]); while (o.size < 4) o.add(LETTERS[Math.floor(Math.random() * LETTERS.length)].name); return { a, opts: Array.from(o).sort(() => Math.random() - 0.5) }; }
  const answer = (n: string) => { if (picked) return; setPicked(n); setScore((s) => ({ ok: s.ok + (n === q.a.name ? 1 : 0), n: s.n + 1 })); if (n === q.a.name && !known.includes(q.a.ch)) setKnown([...known, q.a.ch]); };
  return (
    <Shell title="Learn Arabic letters">
      <Hero><p className="text-2xl font-bold">28 letters, one at a time</p><p className="text-sm text-white/70 mt-1">{known.length} of 28 learned · tap a letter to hear it</p>
        <div className="h-2 rounded-full bg-white/15 mt-2 overflow-hidden"><div className="h-full" style={{ width: (known.length / 28) * 100 + "%", background: "linear-gradient(90deg,#34d399,#a3e635)" }} /></div></Hero>
      <div className="flex gap-2 mb-3">{(["letters", "quiz", "tajweed"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-full py-2 text-sm capitalize ${tab === t ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{t}</button>)}</div>
      {tab === "letters" && <div className="grid grid-cols-4 gap-2" dir="rtl">{LETTERS.map((l) => (
        <button key={l.ch} onClick={() => { setOpen(l); say(l.name === "Alif" ? "ألف" : l.ch); }} className={`aspect-square rounded-2xl text-4xl border ${known.includes(l.ch) ? "bg-emerald-400/20 border-emerald-400/40" : "bg-white/[0.06] border-white/10"}`} style={{ fontFamily: "'Amiri', serif" }}>{l.ch}</button>))}</div>}
      {tab === "quiz" && (
        <Card><p className="text-center text-xs text-white/55">Score {score.ok}/{score.n}</p>
          <p className="text-center text-8xl my-4" style={{ fontFamily: "'Amiri', serif" }}>{q.a.ch}</p>
          <div className="grid grid-cols-2 gap-2">{q.opts.map((o) => <button key={o} onClick={() => answer(o)} className={`rounded-xl py-3 border ${picked ? (o === q.a.name ? "bg-emerald-400 text-black border-emerald-400" : o === picked ? "bg-red-400/70 border-red-400" : "bg-white/5 border-white/10") : "bg-white/10 border-white/10"}`}>{o}</button>)}</div>
          {picked && <Btn onClick={() => { setQ(newQ()); setPicked(null); }} className="w-full mt-3">Next letter</Btn>}</Card>)}
      {tab === "tajweed" && TAJWEED.map((t) => <Card key={t.n}><div className="flex gap-3"><span className="w-4 h-4 rounded-full mt-1 shrink-0" style={{ background: t.c }} /><div><p className="font-semibold">{t.n}</p><p className="text-sm text-white/65">{t.d}</p></div></div></Card>)}
      {open && (
        <div className="fixed inset-0 z-[9500] bg-black/60 flex items-end" onClick={() => setOpen(null)}>
          <div className="w-full max-w-lg mx-auto rounded-t-3xl p-5 pb-8 text-white" style={{ background: "#0a1b2e" }} onClick={(e) => e.stopPropagation()}>
            <p className="text-center text-8xl" style={{ fontFamily: "'Amiri', serif" }}>{open.ch}</p>
            <p className="text-center text-xl font-bold mt-1">{open.name}</p><p className="text-center text-sm text-white/60">Sound: {open.sound}</p>
            <div className="grid grid-cols-4 gap-2 my-4 text-center" dir="rtl">{(["alone", "start", "mid", "end"] as const).map((k) => <div key={k} className="rounded-xl bg-white/10 py-2"><p className="text-3xl" style={{ fontFamily: "'Amiri', serif" }}>{forms(open)[k]}</p><p className="text-[10px] text-white/50" dir="ltr">{k === "alone" ? "alone" : k === "start" ? "start" : k === "mid" ? "middle" : "end"}</p></div>)}</div>
            <button onClick={() => say(open.word)} className="w-full rounded-xl bg-white/10 py-3 text-lg"><span style={{ fontFamily: "'Amiri', serif" }}>{open.word}</span> · {open.wordEn} 🔊</button>
            <div className="flex gap-2 mt-3"><button onClick={() => say(open.ch)} className="flex-1 rounded-2xl bg-white/10 py-3">🔊 Hear letter</button><Btn onClick={() => { if (!known.includes(open.ch)) setKnown([...known, open.ch]); setOpen(null); }} className="flex-1">✓ I know it</Btn></div>
          </div>
        </div>)}
    </Shell>
  );
}
