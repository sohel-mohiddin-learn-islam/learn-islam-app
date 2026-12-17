import { useMemo, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { gradeResult, type Exam, type Question, type Result } from "@/lib/exams";

export type GQ = Question & { model?: string };
const words = (t: string) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1));
/** How much two answers overlap (0 to 1). Used to spot students who copied from each other. */
const sim = (a: Set<string>, b: Set<string>) => { if (a.size < 4 || b.size < 4) return 0; let n = 0; a.forEach((w) => b.has(w) && n++); return n / (a.size + b.size - n); };
const isAr = (t: string) => /[\u0600-\u06FF]/.test(t);

/** The scholar marks the typed answers, sees copy-paste signals and similar answers between students. */
export default function ExamGrade({ exam, qs, results, onSaved }: { exam: Exam; qs: GQ[]; results: Result[]; onSaved: () => void }) {
  const texts = qs.filter((q) => q.kind === "text");
  const [sel, setSel] = useState<string | null>(null), [grades, setGrades] = useState<Record<string, string>>({}), [comment, setComment] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const total = exam.totalMarks || qs.reduce((a, q) => a + (q.kind === "text" ? q.marks || 1 : 1), 0);
  const similar = useMemo(() => {
    const out: Record<string, { q: string; name: string; pct: number }[]> = {};
    texts.forEach((q) => {
      const ws = results.map((r) => ({ r, w: words(r.written?.[q.id] || "") }));
      for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) {
        const s = sim(ws[i].w, ws[j].w);
        if (s >= 0.8) { (out[ws[i].r.uid] ||= []).push({ q: q.id, name: ws[j].r.name, pct: Math.round(s * 100) }); (out[ws[j].r.uid] ||= []).push({ q: q.id, name: ws[i].r.name, pct: Math.round(s * 100) }); }
      }
    });
    return out;
  }, [results, qs]);
  const pending = results.filter((r) => r.pending).length;
  const r = results.find((x) => x.uid === sel);
  const open = (x: Result) => { setSel(x.uid); setGrades(Object.fromEntries(texts.map((q) => [q.id, x.grades?.[q.id] !== undefined ? String(x.grades[q.id]) : ""]))); setComment(x.comment || ""); setMsg(""); };
  const save = async () => {
    if (!r) return;
    setBusy(true); setMsg("");
    try { await gradeResult(exam.id, r, qs, Object.fromEntries(Object.entries(grades).map(([k, v]) => [k, parseFloat(v) || 0])), comment, total, exam.passPct); setMsg("Saved."); onSaved(); } catch { setMsg("Could not save. Publish the latest Firestore rules."); }
    setBusy(false);
  };
  if (texts.length === 0) return null;
  return (
    <Card>
      <p className="font-bold">✍️ Mark typed answers {pending > 0 && <span className="ml-1 rounded-full bg-amber-400 text-black text-xs px-2 py-0.5">{pending} waiting</span>}</p>
      <p className="text-xs text-white/55 mt-1">Open a student, give marks for each typed question, and save. Make the results live only after all are marked.</p>
      <div className="mt-2 divide-y divide-white/10">{results.map((x) => <button key={x.uid} onClick={() => open(x)} className={`w-full flex items-center gap-2 py-2 text-left text-sm ${sel === x.uid ? "bg-white/5" : ""}`}><span className="flex-1 truncate">{x.name}</span>
        {(x.paste || 0) > 0 && <span className="text-[11px] rounded-full bg-red-500/30 px-2 py-0.5">paste ×{x.paste}</span>}
        {(x.bulk || 0) > 0 && <span className="text-[11px] rounded-full bg-red-500/30 px-2 py-0.5">bulk ×{x.bulk}</span>}
        {similar[x.uid] && <span className="text-[11px] rounded-full bg-orange-500/30 px-2 py-0.5">similar</span>}
        <span className={`text-xs ${x.pending ? "text-amber-300" : "text-emerald-300"}`}>{x.pending ? "to mark" : `${x.score}/${total}`}</span></button>)}</div>
      {r && <div className="mt-3 border-t border-white/10 pt-3">
        <p className="font-semibold">{r.name} <span className="text-xs text-white/50">MCQ {r.mcqScore ?? 0} marks{r.violations ? ` · left app ${r.violations}×` : ""}{r.exited ? " · exited early" : ""}{r.late ? " · late" : ""}</span></p>
        {texts.map((q, n) => { const a = r.written?.[q.id] || ""; const flags = (similar[r.uid] || []).filter((s) => s.q === q.id); return (
          <div key={q.id} className="mt-3 rounded-2xl bg-white/5 p-3">
            <p className="text-sm font-semibold whitespace-pre-wrap">{n + 1}. {q.q} <span className="text-amber-300 text-xs">({q.marks || 1} marks)</span></p>
            {q.model && <p className="text-xs text-emerald-300/80 mt-1 whitespace-pre-wrap">Model answer: {q.model}</p>}
            <p dir={isAr(a) ? "rtl" : "auto"} className="text-sm mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-2 min-h-[2.5rem]">{a || <span className="text-white/35">No answer</span>}</p>
            {flags.map((f, k) => <p key={k} className="text-xs text-orange-300 mt-1">⚠️ {f.pct}% the same as {f.name}'s answer</p>)}
            <div className="flex items-center gap-2 mt-2"><span className="text-xs text-white/60">Marks</span><input value={grades[q.id] ?? ""} onChange={(e) => setGrades({ ...grades, [q.id]: e.target.value.replace(/[^0-9.]/g, "").slice(0, 4) })} inputMode="decimal" placeholder={`0-${q.marks || 1}`} className={inputCls + " !w-24"} /><span className="text-xs text-white/50">of {q.marks || 1}</span></div>
          </div>); })}
        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="Comment for the student (optional)" className={inputCls + " mt-3"} />
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
        <Btn disabled={busy} onClick={save} className="w-full mt-3" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{busy ? "Saving…" : "Save marks"}</Btn>
      </div>}
    </Card>
  );
}
