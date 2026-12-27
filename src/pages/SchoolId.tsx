import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { myAttendance, myClasses, classSessions, schoolId, type SClass } from "@/lib/school";

/** The student's digital ID card, tied to their login account. */
export default function SchoolId() {
  const { user } = useAuth();
  const [qr, setQr] = useState(""), [cls, setCls] = useState<{ c: SClass; present: number; total: number }[]>([]);
  useEffect(() => {
    if (!user) return;
    // @ts-ignore qrcode ships no types here
    import("qrcode").then((m: any) => (m.default || m).toDataURL(`LIS|${schoolId(user.uid)}|${user.uid}`, { margin: 1, width: 220 })).then(setQr).catch(() => {});
    myClasses(user.uid).then(async (list) => setCls(await Promise.all(list.map(async (c) => {
      const [sess, att] = await Promise.all([classSessions(c.id).catch(() => []), myAttendance(c.id, user.uid).catch(() => [])]);
      const past = sess.filter((e) => e.startAt <= Date.now());
      return { c, total: past.length, present: past.filter((e) => att.some((a) => a.eventId === e.id)).length };
    })))).catch(() => {});
  }, [user?.uid]);
  if (!user) return <Shell title="ID card"><Card><p>Please sign in to see your ID card.</p></Card></Shell>;
  return (
    <Shell title="Student ID card">
      <div className="rounded-3xl overflow-hidden border border-white/15 mb-4" style={{ background: "linear-gradient(135deg,#0c4a6e,#065f46)" }}>
        <div className="px-5 py-3 text-xs font-bold tracking-widest text-white/80 bg-black/25">LEARN ISLAM · ISLAMIC SCHOOL</div>
        <div className="p-5 flex gap-4 items-center">
          {user.photoURL ? <img loading="lazy" decoding="async" src={user.photoURL} alt="" className="w-20 h-20 rounded-2xl object-cover border-2 border-white/40" /> : <div className="w-20 h-20 rounded-2xl bg-white/15 flex items-center justify-center text-3xl">🎓</div>}
          <div className="min-w-0"><p className="text-xl font-extrabold leading-tight break-words">{user.displayName || "Student"}</p><p className="text-sm text-white/70 break-all">{user.email}</p><p className="mt-2 inline-block rounded-lg bg-black/30 px-3 py-1 font-mono font-bold tracking-wider">{schoolId(user.uid)}</p></div>
        </div>
        <div className="px-5 pb-5 flex items-end justify-between gap-3"><p className="text-xs text-white/60">Show this ID to your teacher. It is linked to your login, so joining a class session marks you present.</p>{qr && <img loading="lazy" decoding="async" src={qr} alt="QR" className="w-24 h-24 rounded-lg bg-white p-1" />}</div>
      </div>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">My attendance</p>
      {cls.length === 0 && <Card><p className="text-sm text-white/70">You have not joined a class yet. <Link href="/school" className="underline">Open Islamic School</Link>.</p></Card>}
      {cls.map(({ c, present, total }) => <Link key={c.id} href={`/school/class/${c.id}`}><Card><div className="flex items-center gap-3"><div className="flex-1 min-w-0"><p className="font-bold truncate">{c.title}</p><p className="text-xs text-white/55">Present {present} of {total} sessions · Absent {total - present}</p></div><span className="text-lg font-extrabold text-emerald-300">{total ? Math.round((present / total) * 100) : 0}%</span></div></Card></Link>)}
    </Shell>
  );
}
