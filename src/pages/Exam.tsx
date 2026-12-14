import { useEffect, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { deleteExam, examResults, getAttempt, getExam, getResult, loadForEdit, saveQuestions, setExamStatus, startAttempt, type Attempt, type Exam as E, type Result } from "@/lib/exams";
import { classStudents, getStudent, type Student } from "@/lib/school";
import { ADMIN_EMAIL } from "@/lib/ads";
import { pushTo } from "@/lib/notifications";
import { setResultsLive } from "@/lib/exams";

type Item = { id?: string; q: string; o: string[]; a: number };
const blank = (): Item => ({ q: "", o: ["", "", "", ""], a: 0 });
const fmt = (t: number) => new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function Exam() {
  const [, p] = useRoute("/exam/:id");
  const id = p?.id || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [e, setE] = useState<E | null | undefined>(undefined), [att, setAtt] = useState<Attempt | null>(null), [res, setRes] = useState<Result | null>(null), [ok, setOk] = useState(true), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [items, setItems] = useState<Item[]>([]), [oldIds, setOldIds] = useState<string[]>([]), [results, setResults] = useState<Result[]>([]), [stu, setStu] = useState<Student[]>([]), [tab, setTab] = useState<"paper" | "results">("paper");
  const teacher = !!user && (e?.teacherId === user.uid || user.email === ADMIN_EMAIL);
  const [call, setCall] = useState("");
  const load = async () => {
    const ex = await getExam(id); setE(ex); if (!ex || !user) return;
    if (ex.teacherId === user.uid || user.email === ADMIN_EMAIL) { loadForEdit(id).then((l) => { setItems(l.map((x) => ({ id: x.q.id, q: x.q.q, o: x.q.o, a: x.a }))); setOldIds(l.map((x) => x.q.id)); }).catch(() => {}); examResults(id).then(setResults).catch(() => {}); if (ex.classId) classStudents(ex.classId).then(setStu).catch(() => {}); }
    else { getAttempt(id, user.uid).then(setAtt); getResult(id, user.uid).then(setRes); if (ex.classId) getStudent(ex.classId, user.uid).then((s) => setOk(!!s)); }
  };
  useEffect(() => { load().catch(() => setE(null)); }, [id, user?.uid]);
  if (e === undefined) return <Shell title="Exam"><p className="text-white/60">Loading…</p></Shell>;
  if (!e) return <Shell title="Exam"><Card><p>Exam not found.</p><Link href="/exams" className="underline">All exams</Link></Card></Shell>;
  const now = Date.now(), open = e.startAt <= now && now <= e.endAt && e.status === "published";
  const upd = (i: number, patch: Partial<Item>) => setItems(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const save = async (publish: boolean) => {
    const bad = items.findIndex((x) => x.q.trim().length < 3 || x.o.some((o) => !o.trim()));
    if (bad >= 0) return setMsg(`Question ${bad + 1} is not complete. Fill the question and all 4 options.`);
    if (publish && items.length < 1) return setMsg("Add at least one question.");
    setBusy(true); setMsg("");
    try { await saveQuestions(id, items, oldIds); if (publish) await setExamStatus(id, "published"); setMsg(publish ? "Published. Students can see it now." : "Saved."); await load(); } catch { setMsg("Could not save. Check the Firestore rules are published."); }
    setBusy(false);
  };
  const announce = async (live: boolean) => {
    if (!user) return;
    if (!confirm(live ? "Make the results live? Every student will get a notification." : "Hide the results from students again?")) return;
    setBusy(true); setMsg("");
    try {
      await setResultsLive(id, live); await load();
      if (live) {
        const targets = new Map<string, string>();
        results.forEach((r) => targets.set(r.uid, r.name)); stu.forEach((x) => targets.set(x.uid, x.name));
        const list = [...targets.keys()]; let n = 0;
        for (const uid of list) { setCall(`Sending notifications ${n}/${list.length}…`); await pushTo(uid, "📝 Exam results are live!", `${e.title}: your result is ready. Open the app and check your marks.`, `/exam/${id}`); n++; if (n < list.length) await new Promise((r) => setTimeout(r, 1050)); }
        setCall(""); setMsg(`Results are live. ${n} student${n === 1 ? "" : "s"} notified.`);
      } else setMsg("Results are hidden again.");
    } catch { setMsg("Could not change. Check the Firestore rules are published."); setCall(""); }
    setBusy(false);
  };
  const start = async () => {
    if (!user) return setMsg("Please sign in.");
    if (!confirm(`Start now? You will have ${e.mins} minutes. The screen will be locked: Home is blocked, Back asks first, and leaving the app is counted.`)) return;
    setBusy(true); setMsg("");
    try { await startAttempt(id, user); go(`/exam/${id}/take`); } catch { setMsg("Could not start. The exam may be closed, or you are not in this class."); }
    setBusy(false);
  };

  return (
    <Shell title="Exam">
      <Card>
        <p className="text-xl font-bold">📝 {e.title}</p><p className="text-xs text-white/55 mt-1">by {e.teacherName}</p>
        {e.desc && <p className="text-sm text-white/80 mt-2 whitespace-pre-wrap">{e.desc}</p>}
        <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs"><div className="rounded-xl bg-white/10 py-2"><p className="text-lg font-bold">{e.qCount}</p>questions</div><div className="rounded-xl bg-white/10 py-2"><p className="text-lg font-bold">{e.mins}</p>minutes</div><div className="rounded-xl bg-white/10 py-2"><p className="text-lg font-bold">{e.passPct}%</p>to pass</div></div>
        <p className="text-xs text-white/55 mt-3">Open: {fmt(e.startAt)} → {fmt(e.endAt)}{e.classId ? " · only for the class students" : ""}</p>
      </Card>

      {!teacher && <>
        {res && e.resultsLive ? <Card className="text-center"><p className="text-5xl">{res.passed ? "🎉" : "📘"}</p><p className="text-3xl font-extrabold mt-2" style={{ color: res.passed ? "#6ee7b7" : "#fca5a5" }}>{res.percent}%</p><p className="text-sm text-white/70">{res.score} of {res.total} correct · {res.passed ? "Passed" : "Not passed"}</p></Card>
          : att ? <Card><p className="text-sm">{e.resultsLive ? "Your result is not available." : att.exited ? "You left this exam, so you can not enter it again. Your paper is submitted and the result will be announced." : Date.now() >= att.startedAt + e.mins * 60000 ? "Your paper is submitted. Results are hidden until your teacher makes them live. You will get a notification." : "You already started this exam."}</p>{!att.exited && !e.resultsLive && Date.now() < att.startedAt + e.mins * 60000 && <Btn onClick={() => go(`/exam/${id}/take`)} className="w-full mt-3">Resume the exam</Btn>}{!e.resultsLive && (att.exited || Date.now() >= att.startedAt + e.mins * 60000) && <button onClick={() => go(`/exam/${id}/take`)} className="block mt-3 text-xs underline text-white/50">Not sure it was sent? Send my answers again</button>}</Card>
          : <Card>
            <p className="font-semibold mb-2">Rules</p>
            <ul className="text-sm text-white/80 space-y-1.5 list-disc pl-5"><li>The timer starts when you press Start and cannot be paused.</li><li>Questions and options are mixed for every student.</li><li>Screenshots are blocked and the screen is pinned. The Home button will not work.</li><li>Back asks "Leave the exam?". If you leave, you can not enter this exam again.</li><li>If you switch away from the app 3 times your paper is submitted automatically.</li></ul>
            {!ok && <p className="text-sm text-amber-300 mt-3">This exam is only for students of the class. <Link href={`/school/class/${e.classId}`} className="underline">Join the class</Link>.</p>}
            {ok && !open && <p className="text-sm text-amber-300 mt-3">{now < e.startAt ? "The exam has not opened yet." : "The exam is closed."}</p>}
            {msg && <p className="text-sm text-amber-300 mt-3">{msg}</p>}
            <Btn disabled={busy || !ok || !open} onClick={start} className="w-full mt-3" style={{ background: "linear-gradient(90deg,#f59e0b,#f97316)" }}>{busy ? "Starting…" : "Start exam"}</Btn></Card>}
      </>}

      {teacher && <>
        <div className="flex gap-2 mb-3">{(["paper", "results"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-full py-2 text-sm ${tab === t ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{t === "paper" ? `Question paper (${items.length})` : `Results (${results.length})`}</button>)}</div>
        {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
        {tab === "paper" && <>
          <p className="text-xs text-white/50 px-1 mb-2">Status: <b>{e.status}</b>. Tap the circle next to the right answer. Students never see the answers.</p>
          {items.map((it, i) => <Card key={i}><div className="flex items-center gap-2 mb-2"><p className="font-bold flex-1">Question {i + 1}</p><button onClick={() => setItems(items.filter((_, k) => k !== i))} className="text-xs text-red-300 underline">Remove</button></div>
            <textarea value={it.q} onChange={(x) => upd(i, { q: x.target.value })} rows={2} placeholder="Question" className={inputCls + " mb-2"} />
            {it.o.map((o, k) => <div key={k} className="flex items-center gap-2 mb-1.5"><button onClick={() => upd(i, { a: k })} className={`w-7 h-7 rounded-full border shrink-0 text-xs font-bold ${it.a === k ? "bg-emerald-400 text-black border-emerald-400" : "border-white/30"}`}>{it.a === k ? "✓" : String.fromCharCode(65 + k)}</button><input value={o} onChange={(x) => upd(i, { o: it.o.map((y, z) => (z === k ? x.target.value : y)) })} placeholder={`Option ${String.fromCharCode(65 + k)}`} className={inputCls} /></div>)}</Card>)}
          <button onClick={() => setItems([...items, blank()])} className="w-full rounded-2xl bg-white/10 py-3 font-semibold mb-3">+ Add question</button>
          <div className="flex gap-2"><Btn disabled={busy} onClick={() => save(false)} className="flex-1" style={{ background: "#e5e7eb" }}>Save draft</Btn><Btn disabled={busy} onClick={() => save(true)} className="flex-1" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{e.status === "published" ? "Save changes" : "Publish"}</Btn></div>
          <button onClick={async () => { if (confirm("Delete this exam and all results?")) { await deleteExam(id).catch(() => {}); go("/exams"); } }} className="block mx-auto text-xs text-red-300 underline mt-4">Delete exam</button>
        </>}
        {tab === "results" && <><Card><p className="font-bold">{e.resultsLive ? "✅ Results are live for students" : "🔒 Results are hidden from students"}</p><p className="text-xs text-white/55 mt-1">Only you and the admin can see marks now. When you make them live, every student gets a notification.</p>{call && <p className="text-sm text-amber-300 mt-2">{call}</p>}<div className="flex gap-2 mt-3">{!e.resultsLive ? <Btn disabled={busy || results.length === 0} onClick={() => announce(true)} className="flex-1" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>📢 Make results live</Btn> : <><Btn disabled={busy} onClick={() => announce(true)} className="flex-1" style={{ background: "#fde68a" }}>🔔 Notify again</Btn><button disabled={busy} onClick={() => announce(false)} className="px-4 rounded-2xl bg-white/10 text-sm">Hide</button></>}</div></Card><Card>
          {results.length === 0 && <p className="text-sm text-white/60">No one has submitted yet.</p>}
          {results.map((r) => <div key={r.id} className="flex items-center gap-2 py-2 border-b border-white/5 last:border-0 text-sm"><div className="flex-1 min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="text-xs text-white/50">{r.score}/{r.total}{r.violations ? ` · left app ${r.violations}×` : ""}{r.exited ? " · exited early" : ""}{r.auto ? " · auto-submitted" : ""}{r.late ? " · late" : ""}</p></div><span className={`font-bold ${r.passed ? "text-emerald-300" : "text-red-300"}`}>{r.percent}%</span></div>)}
          {e.classId && stu.filter((s) => !results.some((r) => r.uid === s.uid)).length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mt-3 mb-1">Not written yet</p><p className="text-sm text-white/70">{stu.filter((s) => !results.some((r) => r.uid === s.uid)).map((s) => s.name).join(", ")}</p></>}
        </Card></>}
      </>}
    </Shell>
  );
}
