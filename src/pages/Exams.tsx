import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { isScholar } from "@/lib/events";
import { createExam, listExams, teacherExams, type Exam } from "@/lib/exams";
import { teacherClasses, type SClass } from "@/lib/school";

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Digital exams: scholars prepare papers, students write them in a locked exam room. */
export default function Exams() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [list, setList] = useState<Exam[] | null>(null), [mine, setMine] = useState<Exam[]>([]), [scholar, setScholar] = useState(false), [classes, setClasses] = useState<SClass[]>([]);
  const [add, setAdd] = useState(() => !!new URLSearchParams(window.location.search).get("class")), [f, setF] = useState({ title: "", desc: "", classId: new URLSearchParams(window.location.search).get("class") || "__ask", date: "", time: "", endDate: "", endTime: "", mins: "30", pass: "40" }), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { listExams().then(setList).catch(() => setList([])); if (user) { isScholar(user.uid).then(setScholar); teacherExams(user.uid).then(setMine).catch(() => {}); teacherClasses(user.uid).then(setClasses).catch(() => {}); } }, [user?.uid]);
  const create = async () => {
    if (!user) return;
    const start = new Date(`${f.date}T${f.time || "00:00"}`).getTime(), end = new Date(`${f.endDate || f.date}T${f.endTime || "23:59"}`).getTime();
    if (f.classId === "__ask") return setMsg("Choose who can write this exam: one of your classes, or everyone.");
    if (f.title.trim().length < 4 || !f.date || !start) return setMsg("Add a title and the start date and time.");
    if (!end || end <= start) return setMsg("The end time must be after the start.");
    setBusy(true); setMsg("");
    try { const r = await createExam({ title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 400), teacherId: user.uid, teacherName: user.displayName || "Teacher", ...(f.classId && f.classId !== "__open" ? { classId: f.classId } : {}), startAt: start, endAt: end, mins: Math.min(240, Math.max(5, parseInt(f.mins) || 30)), passPct: Math.min(100, Math.max(1, parseInt(f.pass) || 40)) }); go(`/exam/${r.id}`); }
    catch { setMsg("Could not create. Check the Firestore rules are published."); }
    setBusy(false);
  };
  const now = Date.now();
  const Row = ({ e, own }: { e: Exam; own?: boolean }) => { const open = e.startAt <= now && now <= e.endAt; return (
    <Link href={`/exam/${e.id}`}><Card className={open ? "border-emerald-400/60" : ""}><div className="flex items-start gap-3"><span className="text-3xl">📝</span><div className="flex-1 min-w-0"><p className="font-bold">{e.title}</p><p className="text-xs text-white/55">by {e.teacherName} · {e.mins} min · {e.totalMarks || e.qCount} marks{e.classId ? " · 🔒 class only" : ""}</p><p className="text-xs text-white/55">{fmt(e.startAt)} → {fmt(e.endAt)}</p></div>
      {own && e.status === "draft" ? <span className="rounded-full bg-white/15 text-xs px-2 py-0.5">Draft</span> : open ? <span className="rounded-full bg-emerald-400 text-black text-xs font-bold px-2 py-0.5">OPEN</span> : e.endAt < now ? <span className="rounded-full bg-white/10 text-xs px-2 py-0.5">Closed</span> : <span className="rounded-full bg-sky-400 text-black text-xs font-bold px-2 py-0.5">Soon</span>}</div></Card></Link>); };
  return (
    <Shell title="Exams">
      <Hero><p className="text-2xl font-bold">📝 Digital Exams</p><p className="text-sm text-white/70 mt-1">Scholars set the paper. Students write it in a locked exam room with a timer. Marks come instantly.</p></Hero>
      {scholar && <div className="mb-3">{!add ? <Btn onClick={() => setAdd(true)} className="w-full" style={{ background: "linear-gradient(90deg,#f59e0b,#f97316)" }}>+ Create an exam</Btn> : <Card><div className="space-y-2">
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Exam title (e.g. Tajweed Test 1)" className={inputCls} />
        <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={2} placeholder="Instructions (optional)" className={inputCls} />
        <select value={f.classId} onChange={(e) => setF({ ...f, classId: e.target.value })} className={inputCls}><option value="__ask">Who can write this exam? (choose)</option>{classes.map((c) => <option key={c.id} value={c.id}>🔒 Only students of: {c.title}</option>)}<option value="__open">🌍 Open to everyone (not linked to a class)</option></select>
        {f.classId !== "__ask" && f.classId !== "__open" && <p className="text-xs text-emerald-300 px-1">Only students who joined{(classes.find((c) => c.id === f.classId)?.fee || 0) > 0 ? " and paid for" : ""} this class can write it.</p>}
        {f.classId === "__open" && <p className="text-xs text-amber-300 px-1">Anyone in the app can write this exam, even if they did not join your class.</p>}
        <p className="text-xs text-white/50 px-1">Exam opens</p><div className="flex gap-2"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inputCls} /><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={inputCls} /></div>
        <p className="text-xs text-white/50 px-1">Exam closes (last time a student can start)</p><div className="flex gap-2"><input type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} className={inputCls} /><input type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} className={inputCls} /></div>
        <div className="flex gap-2"><input value={f.mins} inputMode="numeric" onChange={(e) => setF({ ...f, mins: e.target.value.replace(/\D/g, "") })} placeholder="Minutes" className={inputCls} /><input value={f.pass} inputMode="numeric" onChange={(e) => setF({ ...f, pass: e.target.value.replace(/\D/g, "") })} placeholder="Pass %" className={inputCls} /></div>
        {msg && <p className="text-sm text-amber-300">{msg}</p>}
        <div className="flex gap-2"><Btn disabled={busy} onClick={create} className="flex-1">{busy ? "Creating…" : "Create and add questions"}</Btn><button onClick={() => setAdd(false)} className="px-4 rounded-2xl bg-white/10">Cancel</button></div></div></Card>}</div>}
      {mine.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">My exams</p>{mine.map((e) => <Row key={e.id} e={e} own />)}</>}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">All exams</p>
      {list === null && <p className="text-white/60">Loading…</p>}{list?.length === 0 && <p className="text-white/60 text-center py-6">No exams yet.</p>}
      {list?.filter((e) => !mine.some((m) => m.id === e.id)).map((e) => <Row key={e.id} e={e} />)}
    </Shell>
  );
}
