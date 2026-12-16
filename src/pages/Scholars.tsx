import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Card, Hero } from "@/components/Shell";
import { getScholars, type Scholar } from "@/lib/events";

/** The scholars who answer questions in the app. */
export default function Scholars() {
  const [list, setList] = useState<Scholar[] | null>(null), [q, setQ] = useState("");
  useEffect(() => { getScholars().then(setList).catch(() => setList([])); }, []);
  return (
    <Shell title="Our scholars">
      <Hero><p className="text-2xl font-bold">Answers from people of knowledge</p><p className="text-sm text-white/70 mt-1">These accounts were checked and chosen by the Learn Islam team to answer questions.</p></Hero>
      {list === null && <p className="text-white/60">Loading…</p>}
      {list?.length === 0 && <Card className="text-center"><p className="text-4xl">🎓</p><p className="font-semibold mt-1">Scholars will appear here soon</p></Card>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a scholar" className="w-full bg-white/10 rounded-xl px-3 py-2.5 outline-none placeholder:text-white/40 mb-3" />
      <Link href="/school" className="block text-center rounded-2xl py-3 font-bold text-black mb-3" style={{ background: "linear-gradient(90deg,#38bdf8,#34d399)" }}>🏫 Islamic School: classes, ID card, attendance</Link>
      {list?.filter((s) => !q.trim() || (s.name + " " + (s.bio || "")).toLowerCase().includes(q.trim().toLowerCase())).map((s) => <Card key={s.uid}><div className="flex gap-3"><span className="w-12 h-12 rounded-full bg-white/10 overflow-hidden flex items-center justify-center shrink-0">{s.photo ? <img loading="lazy" decoding="async" src={s.photo} alt="" className="w-full h-full object-cover" /> : "🎓"}</span><div className="flex-1 min-w-0"><p className="font-bold">{s.name} <span className="text-emerald-300 text-xs">✔ scholar</span></p><p className="text-sm text-white/70 mt-0.5">{s.bio}</p><Link href={`/scholar/${s.uid}`} className="text-xs underline text-white/55">View profile and sessions</Link></div></div></Card>)}
      <Link href="/ask-scholar" className="block text-center rounded-2xl py-3 font-bold text-black mt-2" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Ask a question</Link>
    </Shell>
  );
}
