import { useMemo, useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { lread, lwrite } from "@/lib/local";
import { pick } from "@/lib/learn";
import { LESSONS } from "@/data/lessons";
import { asmaulHusna } from "@/data/asmaulHusna";
import { LETTERS } from "@/data/arabicLetters";
import { duas } from "@/data/duas";

type Card_ = { id: string; front: string; fsub?: string; back: string; bsub?: string; ar?: boolean };
type St = Record<string, { box: number; due: number }>;
const KEY = "li_cards", DAY = 86400000, GAPS = [0, 1, 3, 7, 21];
const AR = { fontFamily: "'Amiri', serif" } as const;

/** Spaced-repetition cards: what you forget comes back soon, what you know comes back later. */
export default function Flashcards() {
  const { language } = useLanguage();
  const decks = useMemo(() => ({
    words: { name: "📖 Words from lessons", cards: LESSONS.flatMap((l) => l.terms.map((t): Card_ => ({ id: `w:${l.id}:${t.t}`, front: t.t, back: pick(t.m, language) }))) },
    names: { name: "✨ 99 Names of Allah", cards: asmaulHusna.map((n): Card_ => ({ id: `n:${n.number}`, front: n.arabic, fsub: n.transliteration, back: n.meaning, ar: true })) },
    letters: { name: "🔤 Arabic letters", cards: LETTERS.map((l): Card_ => ({ id: `l:${l.name}`, front: l.ch, back: l.name, bsub: `sound: ${l.sound}`, ar: true })) },
    duas: { name: "🤲 Duas", cards: duas.map((d): Card_ => ({ id: `d:${d.id}`, front: d.arabic, fsub: d.titleEn, back: d.english, bsub: d.transliteration, ar: true })) },
  }), [language]);
  type K = keyof typeof decks;
  const [deck, setDeck] = useState<K | null>(null), [st, setSt] = useState<St>(() => lread<St>(KEY, {}));
  const [queue, setQueue] = useState<Card_[]>([]), [show, setShow] = useState(false), [done, setDone] = useState(0);
  const now = Date.now();
  const dueOf = (k: K) => decks[k].cards.filter((c) => !st[c.id] || st[c.id].due <= now);
  const start = (k: K) => { setDeck(k); setQueue(dueOf(k).slice(0, 15)); setShow(false); setDone(0); };
  const answer = (ok: boolean) => {
    const c = queue[0]; if (!c) return;
    const box = ok ? Math.min(4, (st[c.id]?.box ?? -1) + 1) : 0;
    const next = { ...st, [c.id]: { box, due: ok ? now + GAPS[box] * DAY : now } };
    setSt(next); lwrite(KEY, next);
    setQueue(ok ? queue.slice(1) : [...queue.slice(1), c]);  // forgotten cards come back in this session
    if (ok) setDone((d) => d + 1);
    setShow(false);
  };
  const c = queue[0];
  if (!deck) return (
    <Shell title="Flashcards">
      <Hero><p className="text-2xl font-bold">Remember what you learn</p><p className="text-sm text-white/70 mt-1">Cards you forget come back soon. Cards you know come back later.</p></Hero>
      {(Object.keys(decks) as K[]).map((k) => { const learned = decks[k].cards.filter((x) => (st[x.id]?.box ?? 0) >= 3).length; return (
        <button key={k} onClick={() => start(k)} className="w-full text-left rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-2 flex items-center">
          <span className="flex-1"><span className="block font-semibold">{decks[k].name}</span><span className="text-xs text-white/55">{dueOf(k).length} due · {learned}/{decks[k].cards.length} well known</span></span><span className="text-white/40">›</span></button>); })}
    </Shell>
  );
  return (
    <Shell title={decks[deck].name} right={<button onClick={() => setDeck(null)} className="text-sm underline text-white/60">Decks</button>}>
      {!c ? <Card className="text-center"><p className="text-4xl">🎉</p><p className="font-bold mt-1">{done > 0 ? `${done} cards done` : "Nothing due right now"}</p><p className="text-sm text-white/60">Come back later for more.</p><Btn onClick={() => setDeck(null)} className="mt-3">Back to decks</Btn></Card> : <>
        <p className="text-xs text-white/50 mb-2">{queue.length} left in this round</p>
        <button onClick={() => setShow(true)} className="block w-full rounded-3xl bg-white/[0.07] border border-white/10 p-6 text-center min-h-[260px]">
          <span className={`block ${c.ar ? "text-5xl leading-loose" : "text-3xl font-bold"} ${c.ar && c.front.length > 40 ? "!text-2xl" : ""}`} dir={c.ar ? "rtl" : undefined} style={c.ar ? AR : undefined}>{c.front}</span>
          {c.fsub && <span className="block text-sm text-white/55 mt-2">{c.fsub}</span>}
          {show ? <span className="block mt-5 pt-4 border-t border-white/10"><span className="block text-xl text-emerald-300 font-semibold">{c.back}</span>{c.bsub && <span className="block text-sm text-white/60 mt-1">{c.bsub}</span>}</span> : <span className="block mt-8 text-sm text-white/40">Tap to see the answer</span>}
        </button>
        {show && <div className="grid grid-cols-2 gap-2 mt-3"><button onClick={() => answer(false)} className="rounded-2xl bg-red-500/25 py-3 font-semibold">✗ Again</button><button onClick={() => answer(true)} className="rounded-2xl bg-emerald-400 text-black py-3 font-bold">✓ I know it</button></div>}
      </>}
    </Shell>
  );
}
