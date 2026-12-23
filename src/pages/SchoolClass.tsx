import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { deleteEvent, getScholars, type Scholar } from "@/lib/events";
import { isTeacherOf, setCoTeachers, schoolId, callStudents, classSessions, classStudents, createSession, deleteClass, getClass, getStudent, joinFreeClass, leaveClass, myAttendance, setClassActive, type Attend, type SClass, type Student } from "@/lib/school";
import { pushTo } from "@/lib/notifications";
import PaySheet from "@/components/PaySheet";
import { classExams, type Exam } from "@/lib/exams";
import CertViewer from "@/components/CertViewer";
import ClassHomework from "@/components/ClassHomework";
import ClassMaterials from "@/components/ClassMaterials";
import ClassReviews from "@/components/ClassReviews";
import { classCerts, issueCert, myCerts, setCertRevoked, type Cert } from "@/lib/certs";
import { checkPendingTicket, getPendingTicket } from "@/lib/tickets";
import type { EventItem } from "@/lib/events";

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function SchoolClass() {
  const [, p] = useRoute("/school/class/:cid");
  const cid = p?.cid || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [c, setC] = useState<SClass | null | undefined>(undefined), [me, setMe] = useState<Student | null>(null), [sess, setSess] = useState<EventItem[]>([]), [stu, setStu] = useState<Student[]>([]), [att, setAtt] = useState<Attend[]>([]), [exs, setExs] = useState<Exam[]>([]), [certs, setCerts] = useState<Cert[]>([]), [issue, setIssue] = useState<Student | null>(null), [viewCert, setViewCert] = useState<Cert | null>(null);
  const [cf, setCf] = useState({ date: new Date().toISOString().slice(0, 10), course: "", school: "", grade: "" });
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [f, setF] = useState({ title: "", date: "", time: "", mins: "60" }), [call, setCall] = useState<{ id: string; done: number; total: number } | null>(null), [payOpen, setPayOpen] = useState(false);
  const stopRef = useRef(false);
  const teacher = isTeacherOf(c, user?.uid), owner = !!user && c?.teacherId === user.uid;
  const [pool, setPool] = useState<Scholar[] | null>(null);
  const myName = !user || !c ? "" : owner ? c.teacherName : c.coNames?.[user.uid] || user.displayName || "Scholar";
  const loadCerts = () => { if (!user || !c) return; (teacher ? classCerts(cid, user.uid) : me ? myCerts(user.uid).then((l) => l.filter((x) => x.classId === cid)) : Promise.resolve([])).then(setCerts).catch(() => {}); };
  useEffect(() => { loadCerts(); }, [c?.id, user?.uid, teacher, !!me]);
  const load = async () => {
    const co = await getClass(cid); setC(co); if (!co) return;
    classSessions(cid).then(setSess).catch(() => {});
    classExams(cid).then(setExs).catch(() => {});
    if (user) {
      getStudent(cid, user.uid).then(setMe);
      if (isTeacherOf(co, user.uid)) classStudents(cid).then(setStu).catch(() => {}); else myAttendance(cid, user.uid).then(setAtt).catch(() => {});
    }
  };
  useEffect(() => { load().catch(() => setC(null)); }, [cid, user?.uid]);
  // Coming back from paying the admission fee
  useEffect(() => { if (!user || !getPendingTicket()) return; let n = 0; const t = setInterval(async () => { n++; const r = await checkPendingTicket().catch(() => "wait" as const); if (r === "paid") { clearInterval(t); setMsg("Payment received. Welcome to the class!"); load(); } else if (r === "failed" || r === "none" || n > 60) clearInterval(t); }, 4000); return () => clearInterval(t); }, [user?.uid]);
  useEffect(() => () => { stopRef.current = true; }, []);
  if (c === undefined) return <Shell title="Class"><p className="text-white/60">Loading…</p></Shell>;
  if (!c) return <Shell title="Class"><Card><p>Class not found.</p><Link href="/school" className="underline">Islamic School</Link></Card></Shell>;
  const now = Date.now();
  const join = async () => {
    if (!user) return setMsg("Please sign in first.");
    setBusy(true); setMsg("");
    try {
      if (c.fee > 0) { setPayOpen(true); }
      else { await joinFreeClass(cid, user); await load(); }
    } catch (x: any) { setMsg(x?.message || "Could not join."); }
    setBusy(false);
  };
  const addSession = async () => {
    const start = new Date(`${f.date}T${f.time || "00:00"}`).getTime();
    if (f.title.trim().length < 3 || !f.date || !start || start < Date.now() - 3600000) return setMsg("Add a topic and a future date and time.");
    setBusy(true); setMsg("");
    try { await createSession(c, f.title.trim().slice(0, 100), start, Math.max(15, parseInt(f.mins) || 60), { uid: user!.uid, name: myName }); setF({ ...f, title: "" }); setMsg("Session added."); load(); } catch { setMsg("Could not add. Check the Firestore rules are published."); }
    setBusy(false);
  };
  const doCall = async (e: EventItem) => {
    if (!stu.length) return setMsg("No students have joined yet.");
    stopRef.current = false; setCall({ id: e.id, done: 0, total: stu.length });
    const n = await callStudents(c, e, stu, (done, total) => setCall({ id: e.id, done, total }), () => stopRef.current);
    setMsg(`School bell sent to ${n} student${n === 1 ? "" : "s"}.`); setCall(null);
  };
  const Session = ({ e }: { e: EventItem }) => {
    const live = (e.startAt <= now && now <= e.endAt) || (!!e.liveNow && now < e.endAt + 3 * 3600000), over = e.endAt < now;
    const was = att.some((a) => a.eventId === e.id);
    return (
      <Card className={live ? "border-emerald-400/60" : ""}>
        <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><p className="font-bold">{e.title}</p><p className="text-xs text-white/55">{fmt(e.startAt)} · {Math.round((e.endAt - e.startAt) / 60000)} min</p></div>
          {live && <span className="rounded-full bg-emerald-400 text-black text-xs font-bold px-2 py-0.5">LIVE</span>}
          {!teacher && me && e.startAt <= now && <span className={`rounded-full text-xs font-bold px-2 py-0.5 ${was ? "bg-emerald-400/20 text-emerald-300" : over ? "bg-red-500/20 text-red-300" : "bg-white/10 text-white/60"}`}>{was ? "Present ✓" : over ? "Absent" : "Not joined"}</span>}</div>
        <div className="flex gap-2 mt-3 flex-wrap">
          {(teacher || me) && !over && <button onClick={() => go(`/live/${e.id}`)} className="rounded-full px-4 py-1.5 text-sm font-bold text-white bg-red-500">{teacher ? "🔴 Start class" : "▶ Join class"}</button>}
          {teacher && !over && <button disabled={!!call} onClick={() => doCall(e)} className="rounded-full px-4 py-1.5 text-sm font-bold text-black bg-amber-400">🔔 {call?.id === e.id ? `Calling ${call.done}/${call.total}…` : "Call students"}</button>}
          {teacher && <button onClick={() => go(`/school/attendance/${cid}/${e.id}`)} className="rounded-full px-4 py-1.5 text-sm font-bold text-black bg-sky-400">📋 Attendance</button>}
          {over && (teacher || me) && <button onClick={() => go("/events")} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">Recording (Events → Past)</button>}
          {teacher && (e.hostId === user?.uid || owner) && <button onClick={async () => { if (confirm("Delete this session?")) { await deleteEvent(e.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline px-2">Delete</button>}
        </div>
      </Card>
    );
  };
  const upcoming = sess.filter((e) => e.endAt >= now), done = sess.filter((e) => e.endAt < now).reverse();
  const pastN = sess.filter((e) => e.startAt <= now).length, presentN = sess.filter((e) => e.startAt <= now && att.some((a) => a.eventId === e.id)).length;
  return (
    <Shell title="Class">
      <Card>
        <p className="text-xl font-bold">🏫 {c.title}</p><p className="text-xs text-white/55 mt-1">by {[c.teacherName, ...Object.values(c.coNames || {})].join(", ")}{c.schedule ? ` · ${c.schedule}` : ""}</p>
        {c.desc && <p className="text-sm text-white/80 mt-2 whitespace-pre-wrap">{c.desc}</p>}
        <p className="mt-2"><span className={`rounded-full text-xs font-bold px-2 py-0.5 ${c.fee > 0 ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"}`}>{c.fee > 0 ? `Admission ₹${c.fee}` : "Free class"}</span>{c.active === false && <span className="ml-2 text-xs text-red-300">Admissions closed</span>}</p>
        {!teacher && !me && c.active !== false && <Btn disabled={busy} onClick={join} className="w-full mt-3" style={{ background: "linear-gradient(90deg,#38bdf8,#34d399)" }}>{c.fee > 0 ? `Join this class · pay ₹${c.fee}` : "Join this class (free)"}</Btn>}
        {me && !teacher && <div className="mt-3 flex items-center gap-2"><span className="text-sm text-emerald-300 font-semibold flex-1">✓ You are enrolled · attendance {pastN ? Math.round((presentN / pastN) * 100) : 0}%</span><Link href="/school/id" className="rounded-full bg-white text-black font-bold text-sm px-3 py-1.5">🪪 My ID</Link>{c.fee === 0 && <button onClick={async () => { if (confirm("Leave this class?")) { await leaveClass(cid, user!.uid).catch(() => {}); load(); } }} className="text-xs text-white/40 underline">Leave</button>}</div>}
        {msg && <p className="text-sm text-amber-300 mt-3">{msg}</p>}
      </Card>

      {teacher && <Card>
        <p className="font-bold mb-2">Schedule a class session</p>
        <div className="space-y-2"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Topic (e.g. Lesson 3: Makharij)" className={inputCls} />
          <div className="flex gap-2"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inputCls} /><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={inputCls} /></div>
          <input value={f.mins} inputMode="numeric" onChange={(e) => setF({ ...f, mins: e.target.value.replace(/\D/g, "") })} placeholder="Length in minutes" className={inputCls} />
          <Btn disabled={busy} onClick={addSession} className="w-full">Add session</Btn></div>
        {owner && <div className="flex gap-2 mt-3 text-xs"><button onClick={async () => { await setClassActive(cid, c.active === false).catch(() => {}); load(); }} className="rounded-full bg-white/10 px-3 py-1.5">{c.active === false ? "Open admissions" : "Close admissions"}</button><button onClick={async () => { if (confirm("Delete this whole class?")) { await deleteClass(cid).catch(() => {}); go("/school"); } }} className="rounded-full bg-white/10 px-3 py-1.5 text-red-300">Delete class</button></div>}
      </Card>}

      {teacher && <Card>
        <p className="font-bold">👥 Teaching team</p>
        <p className="text-[11px] text-white/50 mb-2">Scholars of this class teach together. Everyone in the team can schedule sessions, go live, upload notes, give homework and exams, mark attendance and give certificates.{owner ? "" : " Only the class owner can change the team, fee or delete the class."}</p>
        <p className="text-sm py-1">👑 {c.teacherName} <span className="text-xs text-white/45">(owner)</span></p>
        {(c.coTeachers || []).map((u) => <p key={u} className="text-sm py-1 flex items-center">🎓 <span className="ml-1 flex-1">{c.coNames?.[u] || "Scholar"}</span>{owner && <button onClick={async () => { const nu = (c.coTeachers || []).filter((x) => x !== u), nn = { ...(c.coNames || {}) }; delete nn[u]; await setCoTeachers(cid, nu, nn).catch(() => setMsg("Could not remove.")); load(); }} className="text-xs underline text-red-300">Remove</button>}</p>)}
        {owner && (pool === null ? <button onClick={() => getScholars().then(setPool).catch(() => setPool([]))} className="mt-2 w-full rounded-2xl bg-white/10 py-2 text-sm font-semibold">+ Add a scholar to the team</button> : <div className="mt-2 divide-y divide-white/10 max-h-56 overflow-y-auto rounded-xl bg-white/5">{pool.filter((x) => x.uid !== c.teacherId && !c.coTeachers?.includes(x.uid)).map((x) => <div key={x.uid} className="flex items-center gap-2 px-3 py-2 text-sm"><span className="flex-1 truncate">{x.name}</span><button disabled={(c.coTeachers || []).length >= 6} onClick={async () => { await setCoTeachers(cid, [...(c.coTeachers || []), x.uid], { ...(c.coNames || {}), [x.uid]: x.name }).then(() => pushTo(x.uid, "🎓 Teaching team", `${c.teacherName} added you as a teacher of "${c.title}".`, `/school/class/${cid}`).catch(() => {})).catch(() => setMsg("Could not add.")); setPool(null); load(); }} className="rounded-full bg-emerald-400 text-black text-xs font-bold px-3 py-1">Add</button></div>)}{!pool.length && <p className="text-xs text-white/50 p-3">No other scholars yet. The admin adds scholars.</p>}</div>)}
      </Card>}

      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-2 px-1">Upcoming sessions</p>
      {upcoming.length === 0 && <p className="text-white/60 text-center py-4 text-sm">No upcoming sessions.</p>}
      {upcoming.map((e) => <Session key={e.id} e={e} />)}
      {done.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">Past sessions</p>{done.map((e) => <Session key={e.id} e={e} />)}</>}

      {teacher && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">Students ({stu.length})</p>
        <Card>{stu.length === 0 && <p className="text-sm text-white/60">No students yet.</p>}{stu.map((s) => <div key={s.id} className="flex items-center gap-2 py-1.5 text-sm"><span className="flex-1 truncate">{s.name} <span className="ml-1 font-mono text-[11px] font-bold text-sky-300">{schoolId(s.uid)}</span></span><span className="text-xs text-white/40">{s.paid ? "paid" : "free"}</span><button onClick={async () => { if (confirm(`Remove ${s.name}?`)) { await leaveClass(cid, s.uid).catch(() => {}); load(); } }} className="text-xs text-white/40 underline">Remove</button></div>)}</Card></>}
      {teacher && stu.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">🎓 Certificates</p>
        <Card>
          <p className="text-xs text-white/55 mb-2">When a student completes this course, give them a digital certificate with their name, the course, the date and your school name. It can be checked online by anyone, so it can help them with a job or a new course.</p>
          {stu.map((s) => { const ct = certs.find((x) => x.studentUid === s.uid); return (
            <div key={s.id} className="flex items-center gap-2 py-1.5 text-sm border-t border-white/5">
              <span className="flex-1 truncate">{s.name}</span>
              {ct ? <><button onClick={() => setViewCert(ct)} className="text-xs rounded-full bg-emerald-400/20 text-emerald-300 px-3 py-1 font-semibold">{ct.revoked ? "Cancelled" : "✓ Issued · View"}</button>
                <button onClick={async () => { if (confirm(ct.revoked ? "Make this certificate valid again?" : "Cancel this certificate? It will show as not valid when checked.")) { await setCertRevoked(ct.id, !ct.revoked).catch(() => setMsg("Could not change the certificate.")); loadCerts(); } }} className="text-xs text-white/40 underline">{ct.revoked ? "Restore" : "Cancel"}</button></>
              : <button onClick={() => { setIssue(s); setCf({ date: new Date().toISOString().slice(0, 10), course: c.title, school: (() => { try { return localStorage.getItem("li_brand_" + user!.uid) || ""; } catch { return ""; } })(), grade: "" }); }} className="text-xs rounded-full bg-amber-400 text-black px-3 py-1 font-bold">Give certificate</button>}
            </div>); })}
          {issue && <div className="mt-3 rounded-2xl bg-white/5 p-3 space-y-2">
            <p className="font-semibold text-sm">Certificate for {issue.name} <span className="font-mono text-[11px] text-sky-300">{schoolId(issue.uid)}</span></p>
            <label className="block text-xs text-white/60">Course name<input value={cf.course} onChange={(e) => setCf({ ...cf, course: e.target.value })} maxLength={120} className={inputCls + " mt-1"} /></label>
            <label className="block text-xs text-white/60">Your school / brand name (shown on the certificate)<input value={cf.school} onChange={(e) => setCf({ ...cf, school: e.target.value })} maxLength={80} placeholder="e.g. Al-Noor Islamic Academy" className={inputCls + " mt-1"} /></label>
            <label className="block text-xs text-white/60">Completion date<input type="date" value={cf.date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setCf({ ...cf, date: e.target.value })} className={inputCls + " mt-1"} /></label>
            <label className="block text-xs text-white/60">Result or grade (optional)<input value={cf.grade} onChange={(e) => setCf({ ...cf, grade: e.target.value })} maxLength={30} placeholder="e.g. A+ or 92%" className={inputCls + " mt-1"} /></label>
            <div className="flex gap-2"><Btn disabled={busy} className="flex-1" onClick={async () => {
              if (cf.course.trim().length < 3) return setMsg("Write the course name.");
              if (cf.school.trim().length < 3) return setMsg("Write your school or brand name.");
              const when = new Date(cf.date + "T12:00:00").getTime(); if (!cf.date || isNaN(when)) return setMsg("Choose the completion date.");
              setBusy(true); setMsg("");
              try { try { localStorage.setItem("li_brand_" + user!.uid, cf.school.trim()); } catch { /* */ } const ct = await issueCert({ studentUid: issue.uid, studentName: issue.name, classId: cid, courseName: cf.course, schoolName: cf.school, scholarUid: user!.uid, scholarName: myName, completedAt: when, grade: cf.grade }); setIssue(null); loadCerts(); setViewCert(ct); setMsg(`Certificate given to ${issue.name}. They were notified.`); } catch { setMsg("Could not issue the certificate. Publish the latest Firestore rules."); }
              setBusy(false); }}>{busy ? "Issuing…" : "Issue certificate"}</Btn><button onClick={() => setIssue(null)} className="rounded-2xl bg-white/10 px-4 text-sm">Close</button></div>
          </div>}
        </Card></>}
      {!teacher && me && certs.length > 0 && <Card><button onClick={() => go("/certificates")} className="w-full flex items-center gap-3 text-left"><span className="text-3xl">🎓</span><span className="flex-1"><span className="block font-bold">You have a certificate for this course</span><span className="block text-xs text-white/60">Open it to save as a picture or PDF, or share it.</span></span><span className="text-white/50">›</span></button></Card>}
      {viewCert && <CertViewer cert={viewCert} onClose={() => setViewCert(null)} />}
      {user && <ClassMaterials c={c} teacher={teacher} me={me} stu={stu} />}
      {user && <ClassReviews c={c} teacher={teacher} me={me} user={user} />}
      {user && <ClassHomework c={c} teacher={teacher} me={me} stu={stu} uid={user.uid} />}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">📝 Class exams</p>
      <Card>
        {!teacher && !me && <p className="text-sm text-white/60">Class exams can be written only by students who have joined{c.fee > 0 ? " and paid for" : ""} this class. Your digital ID card is linked to every paper.</p>}
        {(teacher || me) && exs.length === 0 && <p className="text-sm text-white/60">No exams yet.</p>}
        {(teacher || me) && exs.map((x) => <Link key={x.id} href={`/exam/${x.id}`} className="flex items-center gap-2 py-2 border-b border-white/5 last:border-0 text-sm"><span className="text-xl">📝</span><span className="flex-1 min-w-0"><span className="block font-semibold truncate">{x.title}</span><span className="block text-xs text-white/50">{new Date(x.startAt).toLocaleString()} · {x.mins} min · {x.totalMarks || x.qCount} marks</span></span><span className={`text-xs rounded-full px-2 py-0.5 ${x.startAt <= now && now <= x.endAt ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{x.startAt <= now && now <= x.endAt ? "Open" : now < x.startAt ? "Soon" : "Closed"}</span></Link>)}
        {teacher && <Link href={`/exams?class=${c.id}`} className="block text-center text-sm underline mt-2">+ Create an exam for this class</Link>}
      </Card>
      {payOpen && <PaySheet target={{ kind: "class", id: c.id, title: c.title }} onClose={() => setPayOpen(false)} onStarted={setMsg} />}
    </Shell>
  );
}
