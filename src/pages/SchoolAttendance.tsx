import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import Shell, { Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { getEvent } from "@/lib/events";
import { classStudents, getClass, schoolId, setManual, watchAttendance, type Attend, type SClass, type Student } from "@/lib/school";
import type { EventItem } from "@/lib/events";

const hm = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** Live attendance sheet: updates by itself while the class is going on, and stays available afterwards. */
export default function SchoolAttendance() {
  const [, p] = useRoute("/school/attendance/:cid/:eid");
  const cid = p?.cid || "", eid = p?.eid || "";
  const { user } = useAuth();
  const [c, setC] = useState<SClass | null>(null), [e, setE] = useState<EventItem | null>(null), [stu, setStu] = useState<Student[]>([]), [att, setAtt] = useState<Attend[]>([]), [err, setErr] = useState(""), [, tick] = useState(0);
  useEffect(() => { getClass(cid).then(setC); getEvent(eid).then(setE).catch(() => {}); classStudents(cid).then(setStu).catch(() => setErr("Could not load students.")); }, [cid, eid]);
  useEffect(() => watchAttendance(cid, eid, setAtt, () => setErr("Could not read attendance. Are the Firestore rules published?")), [cid, eid]);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 20000); return () => clearInterval(t); }, []);
  if (!user || (c && c.teacherId !== user.uid && !c.coTeachers?.includes(user.uid))) return <Shell title="Attendance"><Card><p>Only the class teacher can see attendance.</p></Card></Shell>;
  const by = new Map(att.map((a) => [a.uid, a]));
  const present = stu.filter((s) => by.has(s.uid)), absent = stu.filter((s) => !by.has(s.uid));
  const now = Date.now(), inClass = (a?: Attend) => !!a && now - a.lastSeen < 210000;
  const share = () => { const t = `${c?.title} · ${e?.title}\nPresent (${present.length}): ${present.map((s) => `${s.name} ${schoolId(s.uid)}`).join(", ") || "-"}\nAbsent (${absent.length}): ${absent.map((s) => s.name).join(", ") || "-"}`; navigator.clipboard?.writeText(t).catch(() => {}); alert("Copied."); };
  const Row = ({ s, a }: { s: Student; a?: Attend }) => (
    <div className="flex items-center gap-2 py-2 border-b border-white/5 last:border-0 text-sm">
      <span className={`w-2.5 h-2.5 rounded-full ${inClass(a) ? "bg-emerald-400 animate-pulse" : a ? "bg-sky-400" : "bg-red-400"}`} />
      {s.photo ? <img loading="lazy" decoding="async" src={s.photo} alt="" className="w-9 h-9 rounded-full object-cover" /> : <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">🎓</div>}
      <div className="flex-1 min-w-0"><p className="truncate font-semibold">{s.name} <span className="ml-1 font-mono text-[11px] font-bold text-sky-300">{schoolId(s.uid)}</span></p>{a && <p className="text-xs text-white/50">{inClass(a) ? "In class now · " : "Left · "}joined {hm(a.firstJoin)}{a.mins ? ` · ${a.mins} min` : ""}{a.manual ? " · marked by teacher" : ""}</p>}</div>
      <button onClick={() => setManual(cid, eid, s, !a).catch(() => setErr("Could not change."))} className="rounded-full bg-white/10 px-3 py-1 text-xs">{a ? "Mark absent" : "Mark present"}</button>
    </div>
  );
  return (
    <Shell title="Attendance">
      <Card><p className="font-bold">{e?.title || "Session"}</p><p className="text-xs text-white/55">{c?.title}{e ? ` · ${new Date(e.startAt).toLocaleString()}` : ""}</p>
        <div className="grid grid-cols-3 gap-2 mt-3 text-center"><div className="rounded-xl bg-emerald-400/15 py-2"><p className="text-2xl font-extrabold text-emerald-300">{present.length}</p><p className="text-xs text-white/60">Present</p></div><div className="rounded-xl bg-red-400/15 py-2"><p className="text-2xl font-extrabold text-red-300">{absent.length}</p><p className="text-xs text-white/60">Absent</p></div><div className="rounded-xl bg-white/10 py-2"><p className="text-2xl font-extrabold">{stu.length}</p><p className="text-xs text-white/60">Enrolled</p></div></div>
        <div className="flex gap-2 mt-3"><button onClick={share} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">📋 Copy list</button><Link href={`/school/class/${cid}`} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">← Class</Link></div>
        {err && <p className="text-sm text-amber-300 mt-2">{err}</p>}</Card>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Present ({present.length})</p>
      <Card>{present.length === 0 && <p className="text-sm text-white/60">Nobody has joined yet.</p>}{present.map((s) => <Row key={s.uid} s={s} a={by.get(s.uid)} />)}</Card>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Absent ({absent.length})</p>
      <Card>{absent.length === 0 && <p className="text-sm text-white/60">Everyone is present. 🎉</p>}{absent.map((s) => <Row key={s.uid} s={s} />)}</Card>
    </Shell>
  );
}
