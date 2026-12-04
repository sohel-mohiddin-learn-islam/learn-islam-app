import { useEffect, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { addLesson, deleteCourse, deleteLesson, enroll, getCourse, getEnrollment, getLessons, getStudents, leaveCourse, markDone, type CLesson, type CQuiz, type Course as C, type Enrollment } from "@/lib/courses";
import { shareContent } from "@/lib/share";

const SITE = "https://sohel-mohiddin-learn-islam.github.io/learn-islam-app";
const blankQ = (): CQuiz => ({ q: "", o: ["", "", "", ""], a: 0 });

/** One course: lessons, homework quizzes, and (for the scholar) a way to add lessons and see students. */
export default function Course() {
  const [, p] = useRoute("/course/:id");
  const id = p?.id || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [c, setC] = useState<C | null | undefined>(undefined), [ls, setLs] = useState<CLesson[]>([]), [en, setEn] = useState<Enrollment | null>(null), [stu, setStu] = useState<Enrollment[]>([]);
  const [open, setOpen] = useState<string | null>(null), [err, setErr] = useState("");
  const load = async () => { const [co, l] = await Promise.all([getCourse(id), getLessons(id).catch(() => [])]); setC(co); setLs(l); if (user) { setEn(await getEnrollment(id, user.uid)); } };
  useEffect(() => { load().catch(() => setC(null)); }, [id, user?.uid]);
  const host = !!user && c?.hostId === user.uid;
  useEffect(() => { if (host) getStudents(id).then(setStu).catch(() => {}); }, [host, id]);
  if (c === undefined) return <Shell title="Course"><p className="text-white/60">Loading…</p></Shell>;
  if (!c) return <Shell title="Course"><Card><p>Course not found.</p><Link href="/courses" className="underline">All courses</Link></Card></Shell>;
  const doneN = ls.filter((l) => en && en.done?.[l.id] !== undefined).length;
  const join = async () => { if (!user) return setErr("Please sign in first."); try { await enroll(id, user.uid, user.displayName || "Student"); setEn(await getEnrollment(id, user.uid)); } catch { setErr("Could not join. Try again."); } };

  return (
    <Shell title="Course">
      <Card>
        <p className="text-xl font-bold">{c.title}</p>
        <p className="text-xs text-white/55 mt-1">🎓 {c.hostName} · {c.level} · {c.lang}</p>
        <p className="text-sm text-white/80 mt-2 whitespace-pre-wrap">{c.desc}</p>
        <div className="flex gap-2 mt-3 flex-wrap">
          {!host && !en && <Btn onClick={join}>Join this course</Btn>}
          {!host && en && <button onClick={async () => { if (confirm("Leave this course? Your progress will be deleted.")) { await leaveCourse(id, user!.uid); setEn(null); } }} className="rounded-full bg-white/10 px-4 py-2 text-sm">Leave</button>}
          <button onClick={() => shareContent({ title: c.title, text: `Join the course "${c.title}" by ${c.hostName} on Learn Islam: ${SITE}/course/${id}` })} className="rounded-full bg-white/10 px-4 py-2 text-sm">🔗 Share</button>
          {(host) && <button onClick={async () => { if (confirm("Delete this whole course?")) { await deleteCourse(id).catch(() => {}); go("/courses"); } }} className="rounded-full bg-red-500/25 px-4 py-2 text-sm">Delete course</button>}
        </div>
        {en && !host && <div className="mt-3"><div className="h-2 rounded-full bg-black/30 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${ls.length ? (doneN / ls.length) * 100 : 0}%` }} /></div><p className="text-xs text-white/55 mt-1">{doneN} of {ls.length} lessons done</p></div>}
        {err && <p className="text-sm text-amber-200 mt-2">{err}</p>}
      </Card>

      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Lessons</p>
      {ls.length === 0 && <p className="text-sm text-white/55 mb-3">No lessons yet.</p>}
      {ls.map((l, i) => <LessonRow key={l.id} l={l} i={i} open={open === l.id} onToggle={() => setOpen(open === l.id ? null : l.id)} course={id} user={user} en={en} host={host} onDone={async () => setEn(await getEnrollment(id, user!.uid))} onDelete={async () => { if (confirm("Delete this lesson?")) { await deleteLesson(id, l.id, ls.length - 1); load(); } }} />)}

      {host && <AddLesson course={id} next={ls.length + 1} onAdded={load} />}
      {host && <Card><p className="font-semibold mb-2">👥 Students ({stu.length})</p>{stu.length === 0 && <p className="text-sm text-white/50">Nobody has joined yet. Share the link.</p>}
        {stu.map((s) => <div key={s.uid} className="flex justify-between text-sm py-1"><span>{s.name}</span><span className="text-white/60">{Object.keys(s.done || {}).length}/{ls.length} done</span></div>)}</Card>}
    </Shell>
  );
}

function LessonRow({ l, i, open, onToggle, course, user, en, host, onDone, onDelete }: { l: CLesson; i: number; open: boolean; onToggle: () => void; course: string; user: any; en: Enrollment | null; host: boolean; onDone: () => void; onDelete: () => void }) {
  const [qi, setQi] = useState(0), [pick, setPick] = useState<number | null>(null), [ok, setOk] = useState(0), [fin, setFin] = useState(false);
  const done = en && en.done?.[l.id] !== undefined;
  const locked = !host && !en;
  const qz = l.quiz || [];
  const finish = async (score: number) => { setFin(true); if (user && en) { await markDone(course, user.uid, l.id, score).catch(() => {}); onDone(); } };
  return (
    <Card>
      <button onClick={onToggle} className="w-full flex items-center gap-3 text-left"><span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 ${done ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{done ? "✓" : i + 1}</span><span className="flex-1 font-semibold">{l.title}</span><span className="text-white/40">{open ? "−" : "+"}</span></button>
      {open && (locked ? <p className="text-sm text-white/60 mt-2">Join the course to read this lesson.</p> : <div className="mt-3">
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-white/90">{l.body}</p>
        {l.videoUrl && <a href={l.videoUrl} target="_blank" rel="noreferrer" className="inline-block mt-3 rounded-full bg-red-500 text-white text-sm font-semibold px-4 py-2">▶ Watch the video</a>}
        {qz.length > 0 && en && !host && !fin && <div className="mt-4 rounded-xl bg-white/5 p-3">
          <p className="text-xs uppercase tracking-wider text-emerald-300 mb-1">Homework · question {qi + 1} of {qz.length}</p>
          <p className="font-semibold mb-2">{qz[qi].q}</p>
          {qz[qi].o.filter((x) => x.trim()).map((o, k) => <button key={k} onClick={() => { if (pick === null) { setPick(k); if (k === qz[qi].a) setOk((x) => x + 1); } }} className={`block w-full text-left rounded-xl px-3 py-2.5 mb-1.5 border ${pick === null ? "border-white/10" : k === qz[qi].a ? "border-emerald-400 bg-emerald-400/20" : pick === k ? "border-red-400 bg-red-400/20" : "border-white/10 opacity-60"}`}>{o}</button>)}
          {pick !== null && <Btn onClick={() => { if (qi + 1 < qz.length) { setQi(qi + 1); setPick(null); } else finish(ok); }} className="w-full mt-1">{qi + 1 < qz.length ? "Next" : "Finish"}</Btn>}</div>}
        {fin && <p className="text-sm text-emerald-300 mt-3">✅ Done. You got {ok} of {qz.length}.</p>}
        {qz.length === 0 && en && !host && !done && <Btn onClick={() => finish(0)} className="w-full mt-3">Mark as done</Btn>}
        {host && <button onClick={onDelete} className="text-xs text-red-300 underline mt-3">Delete this lesson</button>}
      </div>)}
    </Card>
  );
}

function AddLesson({ course, next, onAdded }: { course: string; next: number; onAdded: () => void }) {
  const [t, setT] = useState(""), [body, setBody] = useState(""), [v, setV] = useState(""), [qs, setQs] = useState<CQuiz[]>([]), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const setQ = (i: number, q: CQuiz) => setQs(qs.map((x, j) => (j === i ? q : x)));
  const save = async () => {
    if (t.trim().length < 3 || body.trim().length < 20) return setMsg("Add a title and the lesson text (20+ letters).");
    if (v.trim() && !/^https:\/\//i.test(v.trim())) return setMsg("The video link must start with https://");
    const quiz = qs.filter((q) => q.q.trim() && q.o.filter((x) => x.trim()).length >= 2 && q.o[q.a]?.trim()).map((q) => ({ q: q.q.trim().slice(0, 200), o: q.o.map((x) => x.trim().slice(0, 120)), a: q.a }));
    setBusy(true); setMsg("");
    try { await addLesson(course, { title: t.trim().slice(0, 100), body: body.trim().slice(0, 6000), ...(v.trim() ? { videoUrl: v.trim().slice(0, 300) } : {}), ...(quiz.length ? { quiz } : {}) }, next); setT(""); setBody(""); setV(""); setQs([]); setMsg("Lesson added."); onAdded(); }
    catch { setMsg("Could not save."); }
    setBusy(false);
  };
  return (
    <Card>
      <p className="font-semibold mb-2">+ Add lesson {next}</p>
      <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Lesson title" maxLength={100} className={inputCls + " mb-2"} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={6000} placeholder="Write the lesson in simple words. Give sources (Qur'an verse, hadith book) for what you teach." className={inputCls + " mb-2"} />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Optional video link (https://…)" className={inputCls + " mb-2"} />
      {qs.map((q, i) => <div key={i} className="rounded-xl bg-white/5 p-2 mb-2"><input value={q.q} onChange={(e) => setQ(i, { ...q, q: e.target.value })} placeholder={`Homework question ${i + 1}`} className={inputCls + " mb-1.5"} />
        {q.o.map((o, k) => <div key={k} className="flex items-center gap-2 mb-1"><input type="radio" checked={q.a === k} onChange={() => setQ(i, { ...q, a: k })} /><input value={o} onChange={(e) => setQ(i, { ...q, o: q.o.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={`Option ${k + 1}${q.a === k ? " (correct)" : ""}`} className={inputCls} /></div>)}</div>)}
      <div className="flex gap-2 flex-wrap">{qs.length < 3 && <button onClick={() => setQs([...qs, blankQ()])} className="rounded-full bg-white/10 px-4 py-2 text-sm">+ Homework question</button>}<Btn disabled={busy} onClick={save}>{busy ? "Saving…" : "Save lesson"}</Btn></div>
      {msg && <p className="text-sm text-white/75 mt-2">{msg}</p>}
    </Card>
  );
}
