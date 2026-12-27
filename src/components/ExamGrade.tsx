import { useMemo, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { gradeResult, isText, type Exam, type Question, type Result } from "@/lib/exams";
import { schoolId, type Student } from "@/lib/school";

export type GQ = Question & { model?: string; a?: number };
const words = (t: string) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1));
/** How much two answers overlap (0 to 1). Used to spot students who copied from each other. */
const sim = (a: Set<string>, b: Set<string>) => { if (a.size < 4 || b.size < 4) return 0; let n = 0; a.forEach((w) => b.has(w) && n++); return n / (a.size + b.size - n); };
const isAr = (t: string) => /[\u0600-\u06FF]/.test(t);

/** Manual digital correction: the scholar gives marks for every question. The total, percentage and pass/fail follow from those marks. */
export default function ExamGrade({ exam, qs, results, stu, onSaved }: { exam: Exam; qs: GQ[]; results: Result[]; stu: Student[]; onSaved: () => void }) {
  const texts = qs.filter(isText);
  const [sel, setSel] = useState<string | null>(null), [grades, setGrades] = useState<Record<string, string>>({}), [comment, setComment] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const total = exam.totalMarks || qs.reduce((a, q) => a + (isText(q) ? q.marks || 1 : 1), 0);
  const photo = (uid: string) => stu.find((s) => s.uid === uid)?.photo;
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
  const open = (x: Result) => {
    setSel(x.uid); setMsg(""); setComment(x.comment || "");
    setGrades(Object.fromEntries(qs.filter((q) => isText(q) || !!x.mcqRight).map((q) => [q.id, x.grades?.[q.id] !== undefined ? String(x.grades[q.id]) : isText(q) ? "" : String(x.mcqRight?.[q.id] ?? 0)])));
  };
  const detail = !!r?.mcqRight;
  const rows = qs.filter((q) => isText(q) || detail);
  const sum = rows.reduce((a, q) => a + Math.min(q.marks || 1, parseFloat(grades[q.id]) || 0), 0) + (detail ? 0 : r?.mcqScore || 0);
  const pct = total ? Math.round((sum / total) * 100) : 0;
  const save = async () => {
    if (!r) return;
    const empty = texts.filter((q) => (grades[q.id] ?? "") === "").length;
    if (empty && !confirm(`${empty} written question(s) have no marks. They count as 0. Save anyway?`)) return;
    setBusy(true); setMsg("");
    try { await gradeResult(exam.id, r, qs, Object.fromEntries(Object.entries(grades).map(([k, v]) => [k, parseFloat(v) || 0])), comment, total, exam.passPct); setMsg("Saved."); onSaved(); } catch { setMsg("Could not save. Publish the latest Firestore rules."); }
    setBusy(false);
  };
  if (qs.length === 0 || results.length === 0) return null;
  return (
    <Card>
      <p className="font-bold">✍️ Check the papers {pending > 0 && <span className="ml-1 rounded-full bg-amber-400 text-black text-xs px-2 py-0.5">{pending} waiting</span>}</p>
      <p className="text-xs text-white/55 mt-1">Open a student and give marks for each question. MCQs start with the automatic mark, and you can change it. When you make results live, each student gets the total, the percentage and Pass or Fail.</p>
      <div className="mt-2 divide-y divide-white/10">{results.map((x) => <button key={x.uid} onClick={() => open(x)} className={`w-full flex items-center gap-2 py-2 text-left text-sm ${sel === x.uid ? "bg-white/5" : ""}`}>
        {photo(x.uid) ? <img loading="lazy" decoding="async" src={photo(x.uid)} alt="" className="w-8 h-8 rounded-full object-cover" /> : <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs">🎓</span>}
        <span className="flex-1 min-w-0"><span className="block truncate">{x.name}</span><span className="block text-[11px] font-mono text-white/45">{schoolId(x.uid)}</span></span>
        {(x.paste || 0) > 0 && <span className="text-[11px] rounded-full bg-red-500/30 px-2 py-0.5">paste ×{x.paste}</span>}
        {(x.bulk || 0) > 0 && <span className="text-[11px] rounded-full bg-red-500/30 px-2 py-0.5">bulk ×{x.bulk}</span>}
        {similar[x.uid] && <span className="text-[11px] rounded-full bg-orange-500/30 px-2 py-0.5">similar</span>}
        <span className={`text-xs ${x.pending ? "text-amber-300" : "text-emerald-300"}`}>{x.pending ? "to mark" : `${x.score}/${total}`}</span></button>)}</div>
      {r && <div className="mt-3 border-t border-white/10 pt-3">
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
          {photo(r.uid) ? <img loading="lazy" decoding="async" src={photo(r.uid)} alt="" className="w-12 h-12 rounded-full object-cover" /> : <span className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">🎓</span>}
          <div className="flex-1 min-w-0"><p className="font-bold truncate">{r.name}</p><p className="text-xs font-mono text-emerald-300">ID {schoolId(r.uid)}</p><p className="text-[11px] text-white/50">{r.violations ? `left app ${r.violations}× · ` : ""}{r.exited ? "exited early · " : ""}{r.late ? "late · " : ""}{r.auto ? "auto-submitted" : "submitted"}</p></div>
          <div className="text-right"><p className="text-xl font-extrabold">{sum}<span className="text-sm text-white/50">/{total}</span></p><p className={`text-xs font-bold ${pct >= exam.passPct ? "text-emerald-300" : "text-red-300"}`}>{pct}% · {pct >= exam.passPct ? "PASS" : "FAIL"}</p></div>
        </div>
        {!detail && <p className="text-xs text-white/50 mt-2">MCQ marks for this paper: {r.mcqScore ?? 0} (automatic).</p>}
        {rows.map((q, n) => {
          const txt = isText(q), a = r.written?.[q.id] || "", flags = (similar[r.uid] || []).filter((s) => s.q === q.id);
          const chose = r.mcqAns?.[q.id] ?? -1, maxM = q.marks || 1;
          return (
            <div key={q.id} className="mt-3 rounded-2xl bg-white/5 p-3">
              <p className="text-sm font-semibold whitespace-pre-wrap">{n + 1}. {q.q} <span className="text-amber-300 text-xs">({txt ? maxM : 1} mark{(txt ? maxM : 1) > 1 ? "s" : ""})</span></p>
              {txt ? <>
                {q.model && <p className="text-xs text-emerald-300/80 mt-1 whitespace-pre-wrap">Model answer: {q.model}</p>}
                <p dir={isAr(a) ? "rtl" : "auto"} className="text-sm mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-2 min-h-[2.5rem]">{a || <span className="text-white/35">No answer</span>}</p>
                {flags.map((f, k) => <p key={k} className="text-xs text-orange-300 mt-1">⚠️ {f.pct}% the same as {f.name}'s answer</p>)}
              </> : <p className="text-xs mt-1.5">Chose: <b>{chose >= 0 ? q.o[chose] : "nothing"}</b> {r.mcqRight?.[q.id] ? "✅" : "❌"}{q.a !== undefined && !r.mcqRight?.[q.id] && <span className="text-white/55"> · correct: {q.o[q.a]}</span>}</p>}
              <div className="flex items-center gap-2 mt-2"><span className="text-xs text-white/60">Marks</span><input value={grades[q.id] ?? ""} onChange={(e) => setGrades({ ...grades, [q.id]: e.target.value.replace(/[^0-9.]/g, "").slice(0, 4) })} inputMode="decimal" placeholder={`0-${txt ? maxM : 1}`} className={inputCls + " !w-24"} /><span className="text-xs text-white/50">of {txt ? maxM : 1}</span></div>
            </div>);
        })}
        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="Comment for the student (optional)" className={inputCls + " mt-3"} />
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
        <Btn disabled={busy} onClick={save} className="w-full mt-3" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{busy ? "Saving…" : "Save marks"}</Btn>
      </div>}
    </Card>
  );
}
