import { useCallback, useEffect, useRef, useState } from "react";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { romanToScript } from "@/lib/romanTts";

/** Split a story into short sentences (long ones are cut at commas) so the phone voice never runs out of breath or cuts off. */
export function splitSentences(text: string): { t: string; para: number }[] {
  const out: { t: string; para: number }[] = [];
  text.split(/\n\s*\n/).forEach((p, para) => {
    const raw = p.replace(/\s+/g, " ").trim().split(/(?<=[.!?।؟])\s+(?=[\p{Lu}"“‘'(\u0900-\u097F\u0C00-\u0C7F])/u);
    let buf = "";
    for (const s of raw) {
      buf = buf ? buf + " " + s : s;
      if (buf.length < 45) continue;
      if (buf.length > 230) { buf.split(/(?<=[,;:—])\s+/).reduce<string[]>((a, c) => { if (a.length && (a[a.length - 1] + " " + c).length < 200) a[a.length - 1] += " " + c; else a.push(c); return a; }, []).forEach((x) => out.push({ t: x, para })); }
      else out.push({ t: buf, para });
      buf = "";
    }
    if (buf) out.push({ t: buf, para });
  });
  return out;
}

type L = "en" | "hi" | "te";
const CODE: Record<L, string> = { en: "en-US", hi: "hi-IN", te: "te-IN" };
const voiceCache: Record<string, number | undefined> = {};

async function bestVoice(lang: string): Promise<number | undefined> {
  if (lang in voiceCache) return voiceCache[lang];
  let pick: number | undefined;
  try {
    const { voices } = await TextToSpeech.getSupportedVoices();
    const pre = lang.slice(0, 2).toLowerCase();
    const ok = voices.map((v: any, i: number) => ({ v, i })).filter((x: any) => String(x.v.lang || "").replace("_", "-").toLowerCase().startsWith(pre));
    // prefer the natural-sounding network / neural voices the phone offers, then the default one
    const score = (x: any) => { const n = `${x.v.name || ""} ${x.v.voiceURI || ""}`.toLowerCase(); return (/network|neural|wavenet|enhanced|premium|studio/.test(n) ? 3 : 0) + (String(x.v.lang).replace("_", "-").toLowerCase() === lang.toLowerCase() ? 1 : 0) + (x.v.default ? 0.5 : 0) - (/local|compact|legacy/.test(n) ? 1 : 0); };
    ok.sort((a: any, b: any) => score(b) - score(a));
    pick = ok[0]?.i;
  } catch { /* use the default voice */ }
  voiceCache[lang] = pick;
  return pick;
}

/** Reads a list of sentences one by one, can pause, skip, change speed, and tells which sentence is being read (to highlight it). */
export function useNarrator(sentences: string[], lang: L) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(() => { try { return Number(localStorage.getItem("li_narr_rate")) || 0.95; } catch { return 0.95; } });
  const token = useRef(0), idxRef = useRef(0), rateRef = useRef(rate), listRef = useRef(sentences);
  listRef.current = sentences; rateRef.current = rate;

  const speakOne = async (i: number, my: number) => {
    let text = listRef.current[i] || "";
    if (lang === "hi" && !/[\u0900-\u097F]/.test(text)) text = romanToScript(text, "hi");
    if (lang === "te" && !/[\u0C00-\u0C7F]/.test(text)) text = romanToScript(text, "te");
    const voice = await bestVoice(CODE[lang]);
    if (my !== token.current) return;
    await TextToSpeech.speak({ text, lang: CODE[lang], rate: rateRef.current, pitch: 1.0, volume: 1.0, category: "ambient", ...(voice !== undefined ? { voice } : {}) } as any);
  };

  const run = useCallback(async (from: number) => {
    const my = ++token.current;
    try { await TextToSpeech.stop(); } catch { /* ignore */ }
    setPlaying(true);
    for (let i = from; i < listRef.current.length; i++) {
      if (my !== token.current) return;
      idxRef.current = i; setIdx(i);
      try { await speakOne(i, my); } catch { /* a failed sentence is skipped */ }
      if (my !== token.current) return;
      await new Promise((r) => setTimeout(r, 180));
    }
    if (my === token.current) { setPlaying(false); idxRef.current = 0; setIdx(0); }
  }, [lang]);

  const stop = useCallback(async () => { token.current++; setPlaying(false); try { await TextToSpeech.stop(); } catch { /* ignore */ } }, []);
  const toggle = () => { if (playing) stop(); else run(idxRef.current); };
  const jump = (i: number) => { const n = Math.max(0, Math.min(listRef.current.length - 1, i)); idxRef.current = n; setIdx(n); if (playing) run(n); };
  const setRate = (r: number) => { setRateState(r); try { localStorage.setItem("li_narr_rate", String(r)); } catch { /* ignore */ } if (playing) { rateRef.current = r; run(idxRef.current); } };

  // a different story or language starts from the top, silent
  useEffect(() => { token.current++; setPlaying(false); idxRef.current = 0; setIdx(0); TextToSpeech.stop().catch(() => {}); }, [sentences.join("").length, lang]);
  useEffect(() => () => { token.current++; TextToSpeech.stop().catch(() => {}); }, []);

  return { idx, playing, rate, setRate, toggle, stop, jump, play: (i?: number) => run(i ?? idxRef.current) };
}
