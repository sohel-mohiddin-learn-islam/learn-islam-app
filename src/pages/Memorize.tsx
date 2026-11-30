import { useEffect, useMemo, useRef, useState } from "react";
import { cachedJson } from "@/lib/offline";

type Meta = { number: number; englishName: string; name: string; numberOfAyahs: number };
type V = { n: number; global: number; ar: string; tr: string; en: string };
type Store = Record<string, number[]>; // surah -> verses marked as memorised
const KEY = "li_hifz";
const read = (): Store => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const BASE = "https://api.alquran.cloud/v1";
const audioUrl = (g: number) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${g}.mp3`;

export default function Memorize() {
  const [list, setList] = useState<Meta[]>([]);
  const [store, setStore] = useState<Store>(read);
  const [surah, setSurah] = useState<Meta | null>(null);
  const [verses, setVerses] = useState<V[]>([]);
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<"read" | "half" | "hide">("read");
  const [reveal, setReveal] = useState(false);
  const [reps, setReps] = useState(3);
  const [played, setPlayed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const au = useRef<HTMLAudioElement | null>(null);

  useEffect(() => { cachedJson(`${BASE}/surah`).then((d) => setList(d.data)).catch(() => setErr("Could not load the surah list. Check your internet.")); }, []);
  useEffect(() => () => { au.current?.pause(); }, []);

  const save = (s: Store) => { setStore(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };
  const open = async (m: Meta) => {
    setLoading(true); setErr("");
    try {
      const [a, t, e] = await Promise.all(["quran-uthmani", "en.transliteration", "en.sahih"].map((ed) => cachedJson(`${BASE}/surah/${m.number}/${ed}`)));
      const vs: V[] = a.data.ayahs.map((x: any, k: number) => ({ n: x.numberInSurah, global: x.number, ar: x.text, tr: t.data.ayahs[k]?.text || "", en: e.data.ayahs[k]?.text || "" }));
      setVerses(vs); setSurah(m); setI(0); setReveal(false); setPlayed(0);
    } catch { setErr("Could not open this surah. Check your internet (or save the Qur'an offline first)."); }
    setLoading(false);
  };
  const v = verses[i];
  const done = surah ? store[surah.number] || [] : [];
  const isDone = !!v && done.includes(v.n);

  const stopAudio = () => { au.current?.pause(); au.current = null; };
  const play = () => {
    if (!v) return;
    stopAudio();
    let left = reps; setPlayed(0);
    const a = new Audio(audioUrl(v.global)); au.current = a;
    a.onended = () => { left -= 1; setPlayed(reps - left); if (left > 0) { a.currentTime = 0; a.play().catch(() => {}); } else au.current = null; };
    a.onerror = () => { setErr("Audio needs internet."); au.current = null; };
    a.play().catch(() => {});
  };
  const go = (d: number) => { stopAudio(); setReveal(false); setPlayed(0); setI((x) => Math.min(verses.length - 1, Math.max(0, x + d))); };
  const mark = (on: boolean) => {
    if (!surah || !v) return;
    const cur = new Set(done); on ? cur.add(v.n) : cur.delete(v.n);
    save({ ...store, [surah.number]: Array.from(cur).sort((a, b) => a - b) });
    if (on) go(1);
  };

  const words = useMemo(() => (v ? v.ar.split(" ") : []), [v]);
  const shownArabic = () => {
    if (!v || reveal || mode === "read") return v?.ar || "";
    if (mode === "hide") return "• • • • •";
    return words.map((w, k) => (k % 2 === 1 ? "▁▁▁" : w)).join(" "); // half: every second word hidden
  };
  const filtered = list.filter((s) => !q || s.englishName.toLowerCase().includes(q.toLowerCase()) || String(s.number) === q);

  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => (surah ? (stopAudio(), setSurah(null)) : window.history.back())} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">{surah ? surah.englishName : "Memorise (Hifz)"}</h1>
          {surah && <span className="ml-auto text-sm text-white/60">{done.length}/{verses.length} learned</span>}
        </div>
        {err && <p className="rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm px-3 py-2 mb-3">{err}</p>}

        {!surah && (
          <>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a surah…" className="w-full rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 outline-none placeholder:text-white/35 mb-3" />
            {loading && <p className="text-white/60 py-4">Opening…</p>}
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10 overflow-hidden">
              {filtered.map((s) => {
                const n = (store[s.number] || []).length;
                return (
                  <button key={s.number} onClick={() => open(s)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
                    <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-sm">{s.number}</span>
                    <span className="flex-1 min-w-0"><span className="block font-medium">{s.englishName}</span>
                      <span className="block h-1.5 rounded-full bg-white/10 mt-1.5 overflow-hidden"><span className="block h-full bg-emerald-400" style={{ width: `${(n / s.numberOfAyahs) * 100}%` }} /></span></span>
                    <span className="text-xs text-white/50 w-14 text-right">{n}/{s.numberOfAyahs}</span>
                  </button>
                );
              })}
              {!list.length && !err && <p className="p-4 text-white/60">Loading…</p>}
            </div>
          </>
        )}

        {surah && v && (
          <>
            <div className="flex gap-2 mb-3">
              {([["read", "👁 Read"], ["half", "½ Half hidden"], ["hide", "🙈 Hidden"]] as const).map(([k, t]) => (
                <button key={k} onClick={() => { setMode(k); setReveal(false); }} className={`flex-1 rounded-xl py-2 text-sm border ${mode === k ? "bg-emerald-400 text-black font-bold border-emerald-300" : "bg-white/[0.06] border-white/10"}`}>{t}</button>
              ))}
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 mb-3 text-center" onClick={() => mode !== "read" && setReveal((r) => !r)}>
              <p className="text-xs text-white/50 mb-3">Verse {v.n} of {verses.length}{isDone ? " · ✓ learned" : ""}</p>
              <p dir="rtl" className="text-3xl leading-[2.4rem] font-serif min-h-[5rem]">{shownArabic()}</p>
              {(mode === "read" || reveal) && (<><p className="text-sm text-emerald-200/90 mt-4">{v.tr}</p><p className="text-sm text-white/70 mt-2">{v.en}</p></>)}
              {mode !== "read" && !reveal && <p className="text-xs text-white/45 mt-4">Say it from memory, then tap to check ✔</p>}
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3 mb-3 flex items-center gap-3">
              <button onClick={play} className="w-11 h-11 rounded-full bg-emerald-400 text-black text-lg font-bold">▶</button>
              <div className="flex-1">
                <p className="text-sm font-medium">Listen and repeat{played ? ` · ${played}/${reps}` : ""}</p>
                <div className="flex gap-1.5 mt-1">{[1, 3, 5, 10].map((r) => <button key={r} onClick={() => setReps(r)} className={`px-2.5 py-0.5 rounded-full text-xs ${reps === r ? "bg-white text-black font-bold" : "bg-white/10"}`}>{r}×</button>)}</div>
              </div>
              <button onClick={stopAudio} className="text-white/60 px-2" aria-label="Stop">■</button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button onClick={() => mark(false)} className="rounded-2xl py-3 bg-white/10 font-semibold">🔁 Need practice</button>
              <button onClick={() => mark(true)} className="rounded-2xl py-3 bg-emerald-400 text-black font-bold">✓ I know it</button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => go(-1)} disabled={i === 0} className="flex-1 rounded-2xl py-2.5 bg-white/[0.06] border border-white/10 disabled:opacity-30">← Previous</button>
              <button onClick={() => go(1)} disabled={i === verses.length - 1} className="flex-1 rounded-2xl py-2.5 bg-white/[0.06] border border-white/10 disabled:opacity-30">Next →</button>
            </div>
            <p className="text-[11px] text-center text-white/40 mt-4">Tip: listen 3×, then use “Half hidden”, then “Hidden”. Progress is saved on this phone.</p>
          </>
        )}
      </div>
    </div>
  );
}
