import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSpeech } from "@/hooks/useSpeech";
import { lread, lwrite } from "@/lib/local";
import { explain, explainError, LEVEL_LABEL, toExplainLang, type ExplainLang, type Level } from "@/lib/explain";
import { shareContent } from "@/lib/share";

/** Turns the model's "## Heading" text into readable paragraphs. */
export function ExplainText({ text }: { text: string }) {
  return <div className="text-[15px] leading-relaxed">{text.split("\n").map((ln, i) => {
    const t = ln.trim();
    if (!t) return null;
    if (t.startsWith("##")) return <p key={i} className="font-bold text-emerald-300 mt-3 mb-0.5">{t.replace(/^#+\s*/, "")}</p>;
    return <p key={i} className="text-white/90 mt-1">{t.replace(/\*\*/g, "")}</p>;
  })}</div>;
}
export const NOTE = "Explained by AI from the text shown. It can make mistakes. For rulings, ask a scholar.";

export function useLevel(): [Level, (l: Level) => void] {
  const [l, setL] = useState<Level>(() => lread<Level>("li_ex_level", "student"));
  return [l, (v) => { setL(v); lwrite("li_ex_level", v); }];
}
export function Chips<T extends string>({ value, onChange, opts }: { value: T; onChange: (v: T) => void; opts: [T, string][] }) {
  return <div className="flex gap-1.5 flex-wrap">{opts.map(([k, l]) => <button key={k} onClick={() => onChange(k)} className={`rounded-full px-3 py-1.5 text-sm ${value === k ? "bg-white text-black font-semibold" : "bg-white/10 text-white"}`}>{l}</button>)}</div>;
}
export const LANG_OPTS: [ExplainLang, string][] = [["en", "English"], ["hi", "Hinglish"], ["te", "Telugu (Roman)"]];

/** Small "Samjhao" button for a verse or hadith; opens a sheet with a simple explanation. */
export function ExplainButton({ mode, text, refText, className = "" }: { mode: "ayah" | "hadith"; text: string; refText: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)} className={className || "text-primary"}>💡 Explain simply</button>
    {open && <Sheet mode={mode} text={text} refText={refText} onClose={() => setOpen(false)} />}
  </>;
}

function Sheet({ mode, text, refText, onClose }: { mode: "ayah" | "hadith"; text: string; refText: string; onClose: () => void }) {
  const { language } = useLanguage();
  const [level, setLevel] = useLevel();
  const [lang, setLang] = useState<ExplainLang>(toExplainLang(language));
  const [out, setOut] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(true);
  const { speak, stop, isSpeaking } = useSpeech();
  useEffect(() => {
    let live = true; setBusy(true); setErr(""); setOut(""); stop();
    explain({ mode, text, ref: refText, level, lang }).then((a) => live && setOut(a)).catch((e) => live && setErr(explainError(e))).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [level, lang]);
  useEffect(() => () => { stop(); }, []);
  const plain = out.replace(/##\s*/g, "").replace(/\n+/g, ". ");
  return (
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-end" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-h-[88vh] overflow-y-auto rounded-t-3xl p-4 text-white" style={{ background: "#0a1b2e" }}>
        <div className="flex items-center mb-2"><p className="font-bold flex-1">💡 Explained simply</p><button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10">✕</button></div>
        <p className="text-xs text-white/50 mb-1">{refText}</p>
        <p className="text-sm text-white/70 rounded-xl bg-white/5 p-3 mb-3 max-h-28 overflow-y-auto">{text}</p>
        <Chips value={level} onChange={setLevel} opts={(Object.keys(LEVEL_LABEL) as Level[]).map((k) => [k, LEVEL_LABEL[k]] as [Level, string])} />
        <div className="h-2" /><Chips value={lang} onChange={setLang} opts={LANG_OPTS} />
        <div className="mt-3 min-h-[120px]">
          {busy && <p className="text-white/60 text-sm">Thinking…</p>}
          {err && <p className="text-amber-200 text-sm">{err}</p>}
          {out && <ExplainText text={out} />}
        </div>
        {out && <div className="flex gap-2 mt-3 flex-wrap">
          <button onClick={() => (isSpeaking ? stop() : speak(plain, lang === "hi" ? "roman-hindi" : lang === "te" ? "roman-telugu" : "en"))} className="rounded-full bg-white/10 px-4 py-2 text-sm">{isSpeaking ? "■ Stop" : "🔊 Listen"}</button>
          <button onClick={() => shareContent({ title: refText, text: `${refText}\n\n${text}\n\n${out.replace(/##\s*/g, "")}\n\nLearn Islam app` })} className="rounded-full bg-white/10 px-4 py-2 text-sm">Share</button>
          <Link href="/ask-scholar" className="rounded-full bg-emerald-400 text-black font-semibold px-4 py-2 text-sm">Ask a scholar</Link>
        </div>}
        <p className="text-[11px] text-white/40 mt-3">{NOTE}</p>
      </div>
    </div>
  );
}
