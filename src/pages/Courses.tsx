import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { isScholar } from "@/lib/events";
import { createCourse, getCourses, myCourseIds, type Course } from "@/lib/courses";

const LANGS = ["English", "Hinglish", "Urdu", "Telugu", "Mixed"], LEVELS = ["Beginner", "Intermediate", "Advanced"];

/** Courses by our scholars. Scholars can create their own. */
export default function Courses() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [list, setList] = useState<Course[] | null>(null), [sch, setSch] = useState(false), [adding, setAdding] = useState(false);
  const [f, setF] = useState({ title: "", desc: "", lang: "English", level: "Beginner" }), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { getCourses().then(setList).catch(() => setList([])); }, []);
  useEffect(() => { if (user) isScholar(user.uid).then(setSch); }, [user?.uid]);
  const mine = myCourseIds();
  const create = async () => {
    if (!user) return;
    if (f.title.trim().length < 5 || f.desc.trim().length < 15) return setMsg("Add a title (5+ letters) and a short description (15+ letters).");
    setBusy(true); setMsg("");
    try { const r = await createCourse({ title: f.title.trim().slice(0, 90), desc: f.desc.trim().slice(0, 500), lang: f.lang, level: f.level, hostId: user.uid, hostName: user.displayName || "Scholar" }); go(`/course/${r.id}`); }
    catch { setMsg("Could not create the course. Only scholars can do this."); }
    setBusy(false);
  };
  const Row = ({ c }: { c: Course }) => <Link href={`/course/${c.id}`} className="block rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-2"><p className="font-bold">{c.title}</p><p className="text-xs text-white/55 mt-0.5">🎓 {c.hostName} · {c.level} · {c.lang} · {c.lessonCount || 0} lessons</p><p className="text-sm text-white/70 mt-1 line-clamp-2">{c.desc}</p></Link>;
  return (
    <Shell title="Courses by scholars">
      <Hero><p className="text-2xl font-bold">Learn with a scholar</p><p className="text-sm text-white/70 mt-1">Join a course, read the lessons, watch the videos and finish the homework quiz.</p></Hero>
      {sch && <>{!adding ? <Btn onClick={() => setAdding(true)} className="w-full mb-3">+ Create a course</Btn> : <Card>
        <p className="font-semibold mb-2">New course</p>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title, e.g. 30 days of Ramadan" maxLength={90} className={inputCls + " mb-2"} />
        <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} maxLength={500} placeholder="Who is it for and what will they learn?" className={inputCls + " mb-2"} />
        <p className="text-xs text-white/50 mb-1">Language</p><div className="flex flex-wrap gap-1.5 mb-2">{LANGS.map((l) => <button key={l} onClick={() => setF({ ...f, lang: l })} className={`rounded-full px-3 py-1 text-sm ${f.lang === l ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
        <p className="text-xs text-white/50 mb-1">Level</p><div className="flex flex-wrap gap-1.5 mb-3">{LEVELS.map((l) => <button key={l} onClick={() => setF({ ...f, level: l })} className={`rounded-full px-3 py-1 text-sm ${f.level === l ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
        <Btn disabled={busy} onClick={create} className="w-full">{busy ? "Creating…" : "Create and add lessons"}</Btn>{msg && <p className="text-sm text-amber-200 mt-2">{msg}</p>}</Card>}</>}
      {list === null && <p className="text-white/60">Loading…</p>}
      {list && list.some((c) => mine.includes(c.id)) && <><p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2 px-1">My courses</p>{list.filter((c) => mine.includes(c.id)).map((c) => <Row key={c.id} c={c} />)}</>}
      {list && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">All courses</p>{list.length === 0 ? <Card className="text-center"><p className="text-4xl">📚</p><p className="font-semibold mt-1">Courses will appear here soon</p></Card> : list.map((c) => <Row key={c.id} c={c} />)}</>}
    </Shell>
  );
}
