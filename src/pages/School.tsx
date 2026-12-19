import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { isScholar } from "@/lib/events";
import { classSessions } from "@/lib/school";
import { classHomework, mySub } from "@/lib/classwork";
import { planClassReminders } from "@/lib/reminders";
import { createClass, listClasses, myClasses, schoolId, teacherClasses, type SClass } from "@/lib/school";

/** Islamic School: classes with digital ID cards and automatic attendance. */
export default function School() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [all, setAll] = useState<SClass[] | null>(null), [mine, setMine] = useState<SClass[]>([]), [teach, setTeach] = useState<SClass[]>([]), [scholar, setScholar] = useState(false);
  const [add, setAdd] = useState(false), [f, setF] = useState({ title: "", desc: "", schedule: "", fee: "" }), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const load = () => { listClasses().then(setAll).catch(() => setAll([])); if (user) { myClasses(user.uid).then(setMine).catch(() => {}); teacherClasses(user.uid).then(setTeach).catch(() => {}); } };
  useEffect(() => { load(); if (user) isScholar(user.uid).then(setScholar); }, [user?.uid]);
  useEffect(() => {
    if (!user || !mine.length) return;
    (async () => {
      const items: { key: string; title: string; body: string; at: number }[] = [];
      for (const c of mine) {
        const ses = await classSessions(c.id).catch(() => []);
        ses.forEach((e) => items.push({ key: "s" + e.id, title: "Class starts soon 🕌", body: `${c.title}: ${e.title} starts in 15 minutes.`, at: e.startAt - 15 * 60000 }));
        const hws = await classHomework(c.id).catch(() => []);
        for (const h of hws) { if (h.dueAt && h.dueAt > Date.now() && !(await mySub(c.id, h.id, user.uid).catch(() => null))) items.push({ key: "h" + h.id, title: "Homework due tomorrow ✍️", body: `${c.title}: ${h.title}`, at: h.dueAt - 24 * 3600000 }); }
      }
      planClassReminders(items.sort((a, b) => a.at - b.at));
    })();
  }, [mine.length, user?.uid]);
  const create = async () => {
    if (!user) return;
    if (f.title.trim().length < 4) return setMsg("Add a class name.");
    setBusy(true); setMsg("");
    try { const r = await createClass({ title: f.title.trim().slice(0, 80), desc: f.desc.trim().slice(0, 500), schedule: f.schedule.trim().slice(0, 100), fee: Math.min(5000, parseInt(f.fee) || 0), active: true, teacherId: user.uid, teacherName: user.displayName || "Teacher" }); go(`/school/class/${r.id}`); }
    catch { setMsg("Could not create the class. Check the Firestore rules are published."); }
    setBusy(false);
  };
  const Row = ({ c }: { c: SClass }) => (
    <Link href={`/school/class/${c.id}`}><Card className="active:scale-[.99]"><div className="flex items-start gap-3"><span className="text-3xl">🏫</span><div className="flex-1 min-w-0"><p className="font-bold">{c.title}</p><p className="text-xs text-white/55">by {c.teacherName}{c.schedule ? ` · ${c.schedule}` : ""}</p>{c.desc && <p className="text-sm text-white/70 mt-1 line-clamp-2">{c.desc}</p>}</div><span className={`rounded-full text-xs font-bold px-2 py-0.5 ${c.fee > 0 ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"}`}>{c.fee > 0 ? `₹${c.fee}` : "Free"}</span></div></Card></Link>
  );
  return (
    <Shell title="Islamic School">
      <Hero><p className="text-2xl font-bold">🏫 Islamic School</p><p className="text-sm text-white/70 mt-1">Join a class, get your digital ID card, and study live with a scholar. Joining a class session with your account marks you present automatically.</p>
        <div className="flex gap-2 flex-wrap mt-3"><button onClick={() => go("/exams")} className="rounded-full bg-white/15 font-bold text-sm px-4 py-2">📝 Exams</button><button onClick={() => go("/books")} className="rounded-full bg-white/15 font-bold text-sm px-4 py-2">📚 Books</button></div>
        {user && <button onClick={() => go("/school/id")} className="mt-3 rounded-full bg-white text-black font-bold text-sm px-4 py-2">🪪 My ID card · {schoolId(user.uid)}</button>}
        {user && <button onClick={() => go("/certificates")} className="mt-3 ml-2 rounded-full bg-amber-400 text-black font-bold text-sm px-4 py-2">🎓 My certificates</button>}
        {user && <button onClick={() => go("/school/progress")} className="mt-3 ml-2 rounded-full bg-emerald-400 text-black font-bold text-sm px-4 py-2">🔥 My learning</button>}</Hero>
      {!user && <Card><p className="text-sm">Please sign in to join a class and get your ID card.</p></Card>}
      {teach.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Classes I teach</p>{teach.map((c) => <Row key={c.id} c={c} />)}</>}
      {mine.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">My classes</p>{mine.map((c) => <Row key={c.id} c={c} />)}</>}
      {scholar && <div className="mb-3">{!add ? <Btn onClick={() => setAdd(true)} className="w-full" style={{ background: "linear-gradient(90deg,#38bdf8,#34d399)" }}>+ Create a class</Btn> : <Card>
        <div className="space-y-2"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Class name (e.g. Tajweed for beginners)" className={inputCls} /><textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="What will students learn? Language?" className={inputCls} />
          <input value={f.schedule} onChange={(e) => setF({ ...f, schedule: e.target.value })} placeholder="Timing (e.g. Mon, Wed, Fri 7 PM)" className={inputCls} />
          <input value={f.fee} inputMode="numeric" onChange={(e) => setF({ ...f, fee: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Admission fee in ₹ (leave empty for FREE)" className={inputCls} />
          <p className="text-xs text-white/50">{parseInt(f.fee) > 0 ? `Students pay ₹${Math.min(5000, parseInt(f.fee))} once to join. You get your share (set by the admin).` : "Free for every student."}</p>
          {msg && <p className="text-sm text-amber-300">{msg}</p>}
          <div className="flex gap-2"><Btn disabled={busy} onClick={create} className="flex-1">{busy ? "Creating…" : "Create class"}</Btn><button onClick={() => setAdd(false)} className="px-4 rounded-2xl bg-white/10">Cancel</button></div></div></Card>}</div>}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">All classes</p>
      {all === null && <p className="text-white/60">Loading…</p>}{all?.length === 0 && <p className="text-white/60 text-center py-6">No classes yet. Scholars can create the first one.</p>}
      {all?.map((c) => <Row key={c.id} c={c} />)}
      <p className="text-xs text-white/40 text-center mt-4 px-4">Scholars can still go live outside the school from Events. Only class sessions count for attendance.</p>
    </Shell>
  );
}
