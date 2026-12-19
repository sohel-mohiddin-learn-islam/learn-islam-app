import { myClasses, myAttendance, classSessions, type SClass } from "@/lib/school";
import { classHomework, mySub } from "@/lib/classwork";
import { myCerts } from "@/lib/certs";

export type ClassProg = { c: SClass; sessions: number; attended: number; hw: number; hwDone: number; pct: number };
export type Badge = { id: string; icon: string; name: string; desc: string; got: boolean };
export type Prog = { classes: ClassProg[]; streak: number; best: number; days: number; certs: number; graded: number; badges: Badge[] };

const dayKey = (t: number) => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };

/** Consecutive days (ending today or yesterday) with at least one activity. */
function streaks(times: number[]) {
  const set = new Set(times.map(dayKey));
  const days = Array.from(new Set(times.map((t) => new Date(new Date(t).toDateString()).getTime()))).sort((a, b) => a - b);
  let best = 0, run = 0, prev = 0;
  for (const d of days) { run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  let cur = 0; const t = new Date();
  if (!set.has(dayKey(t.getTime()))) t.setDate(t.getDate() - 1);
  while (set.has(dayKey(t.getTime()))) { cur++; t.setDate(t.getDate() - 1); }
  return { cur, best, days: set.size };
}

export async function myProgress(uid: string): Promise<Prog> {
  const cls = await myClasses(uid);
  const times: number[] = [];
  let graded = 0, attendedAll = 0, hwDoneAll = 0;
  const classes: ClassProg[] = await Promise.all(cls.map(async (c) => {
    const [ses, att, hws] = await Promise.all([classSessions(c.id).catch(() => []), myAttendance(c.id, uid).catch(() => []), classHomework(c.id).catch(() => [])]);
    const subs = await Promise.all(hws.map((h) => mySub(c.id, h.id, uid).catch(() => null)));
    const now = Date.now();
    const held = ses.filter((s) => s.startAt < now).length;
    const attended = new Set(att.map((a: any) => a.eventId)).size;
    att.forEach((a: any) => times.push(a.firstJoin || a.lastSeen || 0));
    let done = 0;
    subs.forEach((s) => { if (s) { done++; times.push(s.submittedAt); if (s.gradedAt) graded++; } });
    attendedAll += attended; hwDoneAll += done;
    const parts: number[] = [];
    if (held) parts.push(Math.min(1, attended / held));
    if (hws.length) parts.push(done / hws.length);
    const pct = parts.length ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100) : 0;
    return { c, sessions: held, attended, hw: hws.length, hwDone: done, pct };
  }));
  const certs = (await myCerts(uid).catch(() => [])).length;
  const s = streaks(times.filter((t) => t > 0));
  const badges: Badge[] = [
    { id: "first", icon: "🌱", name: "First class", desc: "Attend your first class", got: attendedAll >= 1 },
    { id: "five", icon: "📚", name: "5 classes", desc: "Attend 5 class sessions", got: attendedAll >= 5 },
    { id: "hw1", icon: "✍️", name: "First homework", desc: "Submit a homework", got: hwDoneAll >= 1 },
    { id: "hw5", icon: "🏅", name: "5 homework", desc: "Submit 5 homework", got: hwDoneAll >= 5 },
    { id: "s3", icon: "🔥", name: "3-day streak", desc: "Learn 3 days in a row", got: s.best >= 3 },
    { id: "s7", icon: "⚡", name: "7-day streak", desc: "Learn 7 days in a row", got: s.best >= 7 },
    { id: "graded", icon: "⭐", name: "Teacher reviewed", desc: "Get a homework graded", got: graded >= 1 },
    { id: "cert", icon: "🎓", name: "First certificate", desc: "Complete a course", got: certs >= 1 },
  ];
  return { classes, streak: s.cur, best: s.best, days: s.days, certs, graded, badges };
}
