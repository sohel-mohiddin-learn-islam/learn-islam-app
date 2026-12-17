import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { App as CapApp } from "@capacitor/app";
import { registerPlugin } from "@capacitor/core";
import { useAuth } from "@/contexts/AuthContext";
import { useBackClose } from "@/lib/backButton";
import { addViolation, getAttempt, getExam, getQuestions, isText, markExited, maxChars, shuffleFor, submitExam2, type Attempt, type Exam, type Question } from "@/lib/exams";
import ArabicKeyboard from "@/components/ArabicKeyboard";
import { schoolId } from "@/lib/school";

const ScreenSecure = registerPlugin<{ enable(): Promise<void>; disable(): Promise<void> }>("ScreenSecure");
const MAX_LEAVES = 3;
const pad = (n: number) => String(n).padStart(2, "0");

/** The exam room: full screen, no screenshots, screen pinned, back button asks first, leaving the app is counted. */
export default function ExamTake() {
  const [, p] = useRoute("/exam/:id/take");
  const id = p?.id || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [exam, setExam] = useState<Exam | null>(null), [att, setAtt] = useState<Attempt | null>(null), [qs, setQs] = useState<(Question & { map: number[] })[]>([]);
  const [ans, setAns] = useState<Record<string, number>>({}), [i, setI] = useState(0), [left, setLeft] = useState(0), [ask, setAsk] = useState(false), [warn, setWarn] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [res, setRes] = useState<{ ok: boolean } | null>(null);
  const [txt, setTxt] = useState<Record<string, string>>({}), [kb, setKb] = useState<"abc" | "ar">("abc");
  const txtRef = useRef<Record<string, string>>({}), pasteN = useRef(0), bulkN = useRef(0), taRef = useRef<HTMLTextAreaElement>(null), key2 = `liext_${id}_t`;
  txtRef.current = txt;
  const [leaves, setLeaves] = useState(0);
  const offset = useRef(0), done = useRef(false), key = `liex_${id}`, ansRef = useRef<Record<string, number>>({});
  ansRef.current = ans;
  useBackClose(() => { if (!done.current) setAsk(true); });

  // load, then lock the phone
  useEffect(() => {
    if (!user) return;
    (async () => {
      const [e, a] = await Promise.all([getExam(id), getAttempt(id, user.uid)]);
      if (!e || !a) return go(`/exam/${id}`);
      setExam(e); setAtt(a); setLeaves(a.violations || 0);
      offset.current = 0;
      try { setAns(JSON.parse(localStorage.getItem(key) || "{}")); } catch { /* */ }
      try { const t = JSON.parse(localStorage.getItem(key2) || "{}"); setTxt(t.txt || {}); pasteN.current = t.p || 0; bulkN.current = t.b || 0; } catch { /* */ }
      const list = await getQuestions(id);
      // multiple choice first, then the typed questions; each group is mixed differently for every student
      const mix = (arr: Question[]) => shuffleFor(arr, user.uid + id).map((q) => { const map = shuffleFor(q.o.map((_, k) => k), user.uid + q.id); return { ...q, o: map.map((k) => q.o[k]), map }; });
      setQs([...mix(list.filter((x) => !isText(x))), ...mix(list.filter(isText))]);
      if (a.exited) { try { txtRef.current = JSON.parse(localStorage.getItem(key2) || "{}").txt || {}; } catch { /* */ } finish(true, false, JSON.parse(localStorage.getItem(key) || "{}")); }
    })().catch(() => setErr("Could not open the exam. Check your internet."));
    try { (window as any).LiExam?.pin(true); } catch { /* */ }
    ScreenSecure.enable().catch(() => {});
    return () => { try { (window as any).LiExam?.pin(false); } catch { /* */ } ScreenSecure.disable().catch(() => {}); };
  }, [user?.uid, id]);

  // timer on the server's start time
  useEffect(() => {
    if (!exam || !att) return;
    const t = setInterval(() => { const r = exam.mins * 60000 - (Date.now() - att.startedAt); setLeft(r); if (r <= 0 && !done.current) finish(false, true); }, 1000);
    return () => clearInterval(t);
  }, [exam, att]);

  // leaving the app counts as a violation; the third time the paper is submitted
  useEffect(() => {
    if (!user) return;
    let lastHide = 0;
    const gone = () => { if (done.current || Date.now() - lastHide < 1500) return; lastHide = Date.now(); addViolation(id, user.uid).catch(() => {}); setLeaves((n) => { const m = n + 1; if (m >= MAX_LEAVES) finish(false, true); else setWarn(`You left the exam screen (${m} of ${MAX_LEAVES}). On the ${MAX_LEAVES}rd time your paper is submitted.`); return m; }); };
    const sub = CapApp.addListener("appStateChange", (s) => { if (!s.isActive) gone(); });
    const vis = () => { if (document.hidden) gone(); };
    document.addEventListener("visibilitychange", vis);
    return () => { sub.then((h) => h.remove()).catch(() => {}); document.removeEventListener("visibilitychange", vis); };
  }, [user?.uid, id]);

  const choose = (q: Question & { map: number[] }, shown: number) => { const next = { ...ans, [q.id]: q.map[shown] }; setAns(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* */ } };
  const saveTxt = (t: Record<string, string>) => { try { localStorage.setItem(key2, JSON.stringify({ txt: t, p: pasteN.current, b: bulkN.current })); } catch { /* */ } };
  const typed = (q: Question, v: string) => {
    const old = txtRef.current[q.id] || "", cap = maxChars(q.marks || 1); v = v.slice(0, cap);
    if (v.length - old.length > 20) bulkN.current++; // a big sudden insertion (paste, suggestion chip, voice)
    const next = { ...txtRef.current, [q.id]: v }; setTxt(next); saveTxt(next);
  };
  const kbInsert = (q: Question, c: string) => { const el = taRef.current, cur = txtRef.current[q.id] || "", a = el?.selectionStart ?? cur.length, b = el?.selectionEnd ?? cur.length; const v = (cur.slice(0, a) + c + cur.slice(b)).slice(0, maxChars(q.marks || 1)); const next = { ...txtRef.current, [q.id]: v }; setTxt(next); saveTxt(next); setTimeout(() => { try { el?.setSelectionRange(a + c.length, a + c.length); } catch { /* */ } }, 0); };
  const kbBack = (q: Question) => { const el = taRef.current, cur = txtRef.current[q.id] || "", a = el?.selectionStart ?? cur.length, b = el?.selectionEnd ?? cur.length; const from = a === b ? Math.max(0, a - 1) : a; const next = { ...txtRef.current, [q.id]: cur.slice(0, from) + cur.slice(b) }; setTxt(next); saveTxt(next); setTimeout(() => { try { el?.setSelectionRange(from, from); } catch { /* */ } }, 0); };
  const finish = async (exited: boolean, auto: boolean, given?: Record<string, number>) => {
    if (done.current) return; done.current = true; setBusy(true); setErr(""); setAsk(false);
    try { if (exited && user) await markExited(id, user.uid); const r = await submitExam2(id, given || ansRef.current, txtRef.current, { exited, auto, paste: pasteN.current, bulk: bulkN.current }); setRes(r); try { localStorage.removeItem(key); localStorage.removeItem(key2); } catch { /* */ } try { (window as any).LiExam?.pin(false); } catch { /* */ } }
    catch (x: any) { done.current = false; setErr(x?.message || "Could not send your answers. Check the internet and press Try again."); }
    setBusy(false);
  };

  const q = qs[i];
  const done_ = (x: Question) => (isText(x) ? (txt[x.id] || "").trim().length > 0 : ans[x.id] !== undefined);
  const answered = useMemo(() => qs.filter(done_).length, [qs, ans, txt]);
  const mm = Math.max(0, Math.floor(left / 60000)), ss = Math.max(0, Math.floor((left % 60000) / 1000));
  const box = "fixed inset-0 z-[100] bg-[#0b1220] text-white overflow-y-auto select-none";
  if (!user) return null;

  if (res) return (
    <div className={box + " flex items-center justify-center p-6"}><div className="text-center max-w-sm">
      <p className="text-6xl">✅</p>
      <p className="text-2xl font-extrabold mt-3">Exam submitted</p>
      <p className="text-white/70 mt-2 text-sm">Your answers are saved. Your teacher will make the results live soon, and you will get a notification.</p>
      <button onClick={() => go(`/exam/${id}`)} className="mt-6 w-full rounded-2xl bg-white text-black font-bold py-3">Done</button>
    </div></div>
  );

  return (
    <div className={box} onContextMenu={(e) => e.preventDefault()} style={{ WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" } as any}>
      <div className="sticky top-0 z-10 bg-[#0b1220]/95 backdrop-blur border-b border-white/10 px-4 py-3 flex items-center gap-3">
        <button onClick={() => setAsk(true)} className="rounded-full bg-red-500/90 text-white text-sm font-bold px-4 py-1.5">✕ Exit</button>
        <div className="flex-1 min-w-0 text-center"><p className="text-sm font-semibold truncate">{exam?.title}</p><p className="text-[10px] font-mono text-emerald-300/80 truncate">🎓 {user.displayName || "Student"} · {schoolId(user.uid)}</p></div>
        <p className={`font-mono font-bold text-lg ${left < 60000 ? "text-red-400 animate-pulse" : "text-emerald-300"}`}>{pad(mm)}:{pad(ss)}</p>
      </div>
      <div className="h-1.5 bg-white/10"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${qs.length ? (answered / qs.length) * 100 : 0}%` }} /></div>

      {err && <div className="m-4 rounded-xl bg-red-500/20 text-red-200 text-sm p-3">{err}{!done.current && <button onClick={() => finish(false, false)} className="block mt-2 underline">Try again</button>}</div>}
      {warn && <div className="m-4 rounded-xl bg-amber-400/20 text-amber-200 text-sm p-3 flex gap-2"><span className="flex-1">⚠️ {warn}</span><button onClick={() => setWarn("")} className="font-bold">OK</button></div>}
      {!q && !err && <p className="text-center text-white/60 mt-20">Loading your paper…</p>}
      {q && <div className="p-4 max-w-xl mx-auto">
        <p className="text-xs text-white/50 mb-2">Question {i + 1} of {qs.length} · {answered} answered{leaves > 0 ? ` · warnings ${leaves}/${MAX_LEAVES}` : ""}</p>
        <p className="text-lg font-semibold leading-snug whitespace-pre-wrap">{isText(q) && <span className="inline-block mr-2 align-middle rounded-full bg-amber-400 text-black text-xs font-bold px-2 py-0.5">{q.marks || 1} mark{(q.marks || 1) > 1 ? "s" : ""}</span>}{q.q}</p>
        {isText(q) ? <div className="mt-4">
          <div className="flex gap-2 mb-2"><button onClick={() => setKb("abc")} className={`rounded-full px-3 py-1.5 text-sm ${kb === "abc" ? "bg-white text-black font-semibold" : "bg-white/10"}`}>⌨️ Normal</button><button onClick={() => setKb("ar")} className={`rounded-full px-3 py-1.5 text-sm ${kb === "ar" ? "bg-white text-black font-semibold" : "bg-white/10"}`}>ع Arabic</button><span className="ml-auto text-xs text-white/45 self-center">{(txt[q.id] || "").length}/{maxChars(q.marks || 1)}</span></div>
          <textarea key={q.id + kb} ref={taRef} value={txt[q.id] || ""} onChange={(e) => typed(q, e.target.value)} rows={(q.marks || 1) >= 10 ? 12 : (q.marks || 1) >= 3 ? 7 : 3}
            dir={kb === "ar" ? "rtl" : "auto"} inputMode={kb === "ar" ? "none" : "text"} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-gramm="false"
            onPaste={(e) => { e.preventDefault(); pasteN.current++; saveTxt(txtRef.current); setWarn("Pasting is not allowed in this exam. Please type your answer."); }} onCopy={(e) => e.preventDefault()} onCut={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pasteN.current++; }}
            placeholder={kb === "ar" ? "اكتب إجابتك هنا" : "Type your answer here"} className="w-full rounded-2xl bg-white/10 border border-white/15 px-4 py-3 outline-none text-base leading-relaxed select-text" style={{ userSelect: "text", WebkitUserSelect: "text" } as any} />
          <div className={kb === "ar" ? "h-72" : ""} />
        </div> : <div className="mt-4 space-y-2">{q.o.map((o, k) => { const on = ans[q.id] === q.map[k]; return (
          <button key={k} onClick={() => choose(q, k)} className={`w-full text-left rounded-2xl border px-4 py-3.5 flex gap-3 items-start ${on ? "border-emerald-400 bg-emerald-400/15" : "border-white/15 bg-white/5"}`}>
            <span className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${on ? "bg-emerald-400 text-black border-emerald-400" : "border-white/30"}`}>{String.fromCharCode(65 + k)}</span><span>{o}</span></button>); })}</div>}
        <div className="flex gap-2 mt-5"><button disabled={i === 0} onClick={() => setI(i - 1)} className="flex-1 rounded-2xl bg-white/10 py-3 font-semibold disabled:opacity-30">← Previous</button>
          {i < qs.length - 1 ? <button onClick={() => setI(i + 1)} className="flex-1 rounded-2xl bg-white text-black py-3 font-bold">Next →</button> : <button disabled={busy} onClick={() => { if (answered < qs.length && !confirm(`${qs.length - answered} question(s) are not answered. Submit anyway?`)) return; finish(false, false); }} className="flex-1 rounded-2xl py-3 font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{busy ? "Sending…" : "Submit exam"}</button>}</div>
        <div className="mt-6 grid grid-cols-8 gap-1.5">{qs.map((x, n) => <button key={x.id} onClick={() => setI(n)} className={`aspect-square rounded-lg text-xs font-bold ${n === i ? "ring-2 ring-white" : ""} ${done_(x) ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{n + 1}</button>)}</div>
      </div>}

      {q && isText(q) && kb === "ar" && <ArabicKeyboard onKey={(c) => kbInsert(q, c)} onBack={() => kbBack(q)} onEnter={() => kbInsert(q, "\n")} />}
      {ask && <div className="fixed inset-0 z-[110] bg-black/80 flex items-end sm:items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl bg-[#1a2234] border border-white/15 p-5">
          <p className="text-xl font-bold">Leave the exam?</p>
          <p className="text-white/75 mt-2 text-sm">If you leave the exam, you won't be able to enter this exam again. Your answers so far will be submitted.</p>
          <div className="grid grid-cols-2 gap-2 mt-5"><button onClick={() => setAsk(false)} className="rounded-2xl bg-emerald-400 text-black font-bold py-3">Cancel<br /><span className="text-xs font-medium">(write the exam)</span></button>
            <button onClick={() => finish(true, false)} className="rounded-2xl bg-red-500 text-white font-bold py-3">Continue<br /><span className="text-xs font-medium">(exit)</span></button></div>
        </div></div>}
    </div>
  );
}
