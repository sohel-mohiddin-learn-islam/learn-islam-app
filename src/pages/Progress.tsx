import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { myProgress, type Prog } from "@/lib/progress";

export default function Progress() {
  const { user } = useAuth();
  const [p, setP] = useState<Prog | null>(null);
  useEffect(() => { if (user) myProgress(user.uid).then(setP).catch(() => setP({ classes: [], streak: 0, best: 0, days: 0, certs: 0, graded: 0, badges: [] })); }, [user?.uid]);
  if (!user) return <Shell title="My learning"><p>Please sign in.</p></Shell>;
  if (!p) return <Shell title="My learning"><p className="text-sm text-white/60">Loading…</p></Shell>;
  return (
    <Shell title="My learning">
      <Card><div className="grid grid-cols-3 text-center">
        <div><p className="text-3xl font-bold">🔥 {p.streak}</p><p className="text-xs text-white/60">day streak</p></div>
        <div><p className="text-3xl font-bold">{p.best}</p><p className="text-xs text-white/60">best streak</p></div>
        <div><p className="text-3xl font-bold">{p.days}</p><p className="text-xs text-white/60">active days</p></div>
      </div></Card>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">Class progress</p>
      {p.classes.length === 0 && <Card><p className="text-sm text-white/60">Join a class to see your progress.</p></Card>}
      {p.classes.map((x) => (
        <Link key={x.c.id} href={`/school/class/${x.c.id}`}><Card className="active:scale-[.99]">
          <div className="flex justify-between"><p className="font-bold">{x.c.title}</p><p className="font-bold">{x.pct}%</p></div>
          <div className="h-2 rounded-full bg-white/10 mt-2 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${x.pct}%` }} /></div>
          <p className="text-xs text-white/60 mt-2">Classes {x.attended}/{x.sessions} · Homework {x.hwDone}/{x.hw}</p>
        </Card></Link>
      ))}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">Badges</p>
      <div className="grid grid-cols-2 gap-2">
        {p.badges.map((b) => (
          <div key={b.id} className={`rounded-2xl border border-white/10 p-3 text-center ${b.got ? "bg-amber-400/15" : "bg-white/5 opacity-50"}`}>
            <p className="text-3xl">{b.got ? b.icon : "🔒"}</p><p className="font-bold text-sm">{b.name}</p><p className="text-[11px] text-white/60">{b.desc}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}
