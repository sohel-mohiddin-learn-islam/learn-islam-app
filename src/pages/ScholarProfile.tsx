import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { teacherClasses, type SClass } from "@/lib/school";
import { Stars } from "@/components/ClassReviews";
import { avg, scholarReviews, type Review } from "@/lib/reviews";
import { SITE } from "@/lib/certs";
import { shareContent } from "@/lib/share";
import BookScholar from "@/components/BookScholar";
import { scholarOfMonth } from "@/lib/scholarHub";
import { followerCount, followScholar, getScholar, hostEvents, isFollowingScholar, unfollowScholar, type EventItem, type Scholar } from "@/lib/events";

const when = (t: number) => new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** One scholar: who they are, what they will host next, and what they hosted before. */
export default function ScholarProfile() {
  const { uid } = useParams<{ uid: string }>();
  const [s, setS] = useState<Scholar | null | undefined>(undefined);
  const [ev, setEv] = useState<EventItem[]>([]), [cls, setCls] = useState<SClass[]>([]);
  const { user } = useAuth();
  const [revs, setRevs] = useState<Review[]>([]), [shareMsg, setShareMsg] = useState("");
  const [isMonth, setIsMonth] = useState(false);
  useEffect(() => { scholarOfMonth().then((m) => setIsMonth(m?.uid === uid)); }, [uid]);
  const [fol, setFol] = useState(false), [n, setN] = useState<number | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    getScholar(uid).then(setS);
    hostEvents(uid).then(setEv).catch(() => setEv([]));
    teacherClasses(uid).then((l) => setCls(l.filter((c) => c.active !== false))).catch(() => {});
    if (user) scholarReviews(uid).then(setRevs).catch(() => {});
    if (user) { isFollowingScholar(uid, user.uid).then(setFol); if (user.uid === uid) followerCount(uid).then(setN); }
  }, [uid, user?.uid]);
  const toggleFollow = async () => {
    if (!user || busy) return; setBusy(true);
    try { if (fol) await unfollowScholar(uid, user.uid); else await followScholar(uid, user.uid); setFol(!fol); } catch { /* */ }
    setBusy(false);
  };
  const now = Date.now();
  const next = ev.filter((e) => e.endAt >= now).sort((a, b) => a.startAt - b.startAt);
  const past = ev.filter((e) => e.endAt < now).sort((a, b) => b.startAt - a.startAt);
  const Row = ({ e, live }: { e: EventItem; live?: boolean }) => (
    <Card>
      <p className="font-semibold">{e.title} {(e.price || 0) > 0 ? <span className="ml-1 rounded-full bg-amber-400 text-black text-xs font-bold px-2 py-0.5">₹{e.price}</span> : e.kind === "live" && <span className="ml-1 rounded-full bg-white/15 text-xs px-2 py-0.5">Free</span>}{e.classId && <span className="ml-1 rounded-full bg-sky-400 text-black text-xs font-bold px-2 py-0.5">🏫 Class</span>}</p>
      <p className="text-xs text-white/60 mt-0.5">{when(e.startAt)}{e.kind === "live" ? " · 🔴 Online" : e.place ? " · 📍 " + e.place : ""}</p>
      {live && e.kind === "live" && e.startAt - 30 * 60000 <= now && <Link href={`/live/${e.id}`} className="inline-block mt-2 rounded-full bg-red-500 text-white text-sm font-semibold px-4 py-1.5">▶ Watch live</Link>}
      {!live && !e.recordingUrl && (e.price || 0) > 0 && <Link href="/events" className="inline-block mt-2 rounded-full bg-amber-400 text-black font-semibold text-sm px-4 py-1.5">🎟 Recording: buy in Events</Link>}
      {!live && e.recordingUrl && <a href={e.recordingUrl} target="_blank" rel="noreferrer" className="inline-block mt-2 rounded-full bg-white/10 text-sm px-4 py-1.5">▶ Watch the recording</a>}
    </Card>
  );
  return (
    <Shell title="Scholar">
      {s === undefined && <p className="text-white/60">Loading…</p>}
      {s === null && <Card className="text-center"><p className="font-semibold">This person is not a scholar here</p><Link href="/scholars" className="underline text-sm text-white/60">See all scholars</Link></Card>}
      {s && <>
        <Hero>
          <div className="flex items-center gap-3">
            <span className="w-16 h-16 rounded-full bg-white/10 overflow-hidden flex items-center justify-center text-2xl shrink-0">{s.photo ? <img loading="lazy" decoding="async" src={s.photo} alt="" className="w-full h-full object-cover" /> : "🎓"}</span>
            <div className="min-w-0"><p className="text-xl font-bold">{s.name}</p><p className="text-emerald-300 text-xs">✔ Scholar on Learn Islam</p>{isMonth && <p className="text-amber-300 text-xs font-semibold mt-0.5">🏆 Scholar of the month</p>}</div>
          </div>
          {s.bio && <p className="text-sm text-white/80 mt-3 whitespace-pre-wrap">{s.bio}</p>}
        </Hero>
        {user && revs.length > 0 && <Card><div className="flex items-center gap-2"><span className="text-2xl font-bold">{avg(revs)}</span><Stars n={avg(revs)} size="text-xl" /><span className="text-xs text-white/55">{revs.length} rating{revs.length === 1 ? "" : "s"} from students</span></div>
          {revs.filter((r) => r.text).slice(0, 3).map((r) => <div key={r.classId + r.id} className="mt-2 border-t border-white/5 pt-2 text-sm"><p><Stars n={r.stars} size="text-sm" /> <span className="text-xs text-white/50 ml-1">{r.name} · {r.classTitle}</span></p><p className="text-white/80">{r.text}</p></div>)}</Card>}
        <button onClick={async () => { const r = await shareContent({ title: s.name, text: `${s.name} teaches on Learn Islam. See classes, sessions and ratings:`, url: `${SITE}/scholar/${s.uid}` }); setShareMsg(r === "copied" ? "Link copied." : r === "failed" ? "Could not share." : ""); }} className="w-full rounded-2xl py-3 font-semibold bg-white/10 mb-2">🔗 Share this profile{shareMsg ? ` · ${shareMsg}` : ""}</button>
        {user && user.uid !== s.uid && <button onClick={toggleFollow} disabled={busy} className={`w-full rounded-2xl py-3 font-semibold mb-2 ${fol ? "bg-white/10" : "bg-white text-black"}`}>{fol ? "🔔 Following · tap to unfollow" : "🔔 Follow for session alerts"}</button>}
        {user?.uid === s.uid && n !== null && <p className="text-sm text-white/70 mb-2">👥 {n} follower{n === 1 ? "" : "s"} get an alert when you plan a session or go live.</p>}
        <BookScholar scholarId={s.uid} />
        <div className="grid grid-cols-2 gap-2">
          <Link href="/ask-scholar" className="text-center rounded-2xl py-3 font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Ask a question</Link>
          <Link href={`/user/${s.uid}`} className="text-center rounded-2xl py-3 font-semibold bg-white/10">Social profile</Link>
        </div>
        {cls.length > 0 && <><p className="font-bold mt-3">🏫 Classes in the Islamic School</p>{cls.map((c) => <Link key={c.id} href={`/school/class/${c.id}`}><Card><div className="flex items-center gap-2"><div className="flex-1 min-w-0"><p className="font-semibold">{c.title}</p>{c.schedule && <p className="text-xs text-white/55">{c.schedule}</p>}</div><span className={`rounded-full text-xs font-bold px-2 py-0.5 ${c.fee > 0 ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"}`}>{c.fee > 0 ? `₹${c.fee}` : "Free"}</span></div></Card></Link>)}</>}
        <p className="font-bold mt-3">Upcoming and live</p>
        {next.length === 0 ? <p className="text-sm text-white/55">No sessions planned right now.</p> : next.map((e) => <Row key={e.id} e={e} live />)}
        <p className="font-bold mt-3">Past sessions</p>
        {past.length === 0 ? <p className="text-sm text-white/55">No past sessions yet.</p> : past.slice(0, 20).map((e) => <Row key={e.id} e={e} />)}
      </>}
    </Shell>
  );
}
