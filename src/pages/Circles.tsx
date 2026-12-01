import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { addProgress, createCircle, joinByCode, leaveOrDeleteCircle, myCircles, type Circle } from "@/lib/community";

/** Study circles: friends share a goal and see each other's progress. */
export default function Circles() {
  const { user } = useAuth();
  const [list, setList] = useState<Circle[]>([]), [form, setForm] = useState({ name: "", goal: "", unit: "pages", target: "100" }), [code, setCode] = useState(""), [msg, setMsg] = useState(""), [mk, setMk] = useState(false);
  const load = () => { if (user) myCircles(user.uid).then(setList).catch(() => {}); };
  useEffect(load, [user?.uid]);
  if (!user) return <Shell title="Study circles"><p>Please sign in to join a circle.</p></Shell>;
  const create = async () => { const t = parseInt(form.target); if (!form.name.trim() || !form.goal.trim() || !t) return setMsg("Fill in the name, goal and target."); await createCircle({ name: form.name.trim(), goal: form.goal.trim(), unit: form.unit.trim() || "pages", target: t }, user.uid, user.displayName || "User").catch(() => setMsg("Could not create.")); setMk(false); setForm({ name: "", goal: "", unit: "pages", target: "100" }); load(); };
  const join = async () => { setMsg(""); try { const ok = await joinByCode(code, user.uid, user.displayName || "User"); setMsg(ok ? "Joined!" : "No circle with that code."); setCode(""); load(); } catch { setMsg("Could not join."); } };
  const add = async (c: Circle, n: number) => { try { navigator.vibrate?.(15); } catch { /* */ } await addProgress(c.id, user.uid, n).catch(() => {}); load(); };
  return (
    <Shell title="Study circles">
      <Hero><p className="text-2xl font-bold">Learn together</p><p className="text-sm text-white/70 mt-1">Create a circle for a shared goal, such as finishing a book or memorising a surah, and invite friends with a code. <Link href="/group/new" className="underline">Make a group chat</Link> for the same people.</p></Hero>
      <Card><div className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Join with a code" maxLength={6} className={inputCls} /><button onClick={join} className="rounded-xl bg-white/10 px-4">Join</button></div>
        <button onClick={() => setMk(!mk)} className="mt-3 text-sm underline text-white/70">{mk ? "Cancel" : "+ Create a circle"}</button>
        {mk && <div className="space-y-2 mt-2"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Circle name" className={inputCls} /><input value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="Goal (e.g. Read Surah Al-Baqarah)" className={inputCls} />
          <div className="flex gap-2"><input value={form.target} inputMode="numeric" onChange={(e) => setForm({ ...form, target: e.target.value.replace(/\D/g, "") })} placeholder="Target" className={inputCls} /><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="Unit" className={inputCls} /></div><Btn onClick={create} className="w-full">Create circle</Btn></div>}
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}</Card>
      {list.map((c) => { const mine = c.progress?.[user.uid] || 0; const total = Object.values(c.progress || {}).reduce((a, b) => a + b, 0); const rows = c.members.map((m) => ({ m, n: c.names?.[m] || "Member", p: c.progress?.[m] || 0 })).sort((a, b) => b.p - a.p);
        return <Card key={c.id}><div className="flex items-start gap-2"><div className="flex-1"><p className="font-bold text-lg">{c.name}</p><p className="text-sm text-white/65">{c.goal}</p></div><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-mono">{c.code}</span></div>
          <p className="text-xs text-white/50 mt-1">Together: {total} {c.unit} · {c.members.length} member{c.members.length > 1 ? "s" : ""} · target {c.target} each</p>
          {rows.map((r) => <div key={r.m} className="mt-2"><div className="flex text-sm"><span className="flex-1 truncate">{r.m === user.uid ? "You" : r.n}</span><span className="text-white/60">{r.p}/{c.target}</span></div><div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full" style={{ width: Math.min(100, (r.p / c.target) * 100) + "%", background: "linear-gradient(90deg,#34d399,#a3e635)" }} /></div></div>)}
          <div className="flex gap-2 mt-3">{[1, 5, 10].map((n) => <button key={n} onClick={() => add(c, n)} className="flex-1 rounded-xl bg-white/10 py-2 text-sm">+{n} {c.unit}</button>)}</div>{mine >= c.target && <p className="text-emerald-300 text-sm mt-2">🎉 You reached the target, mashaAllah!</p>}
          {c.ownerId === user.uid && <button onClick={async () => { if (confirm("Delete this circle for everyone?")) { await leaveOrDeleteCircle(c.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline mt-2">Delete circle</button>}</Card>; })}
    </Shell>
  );
}
