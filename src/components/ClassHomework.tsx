import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Btn, Card, inputCls } from "@/components/Shell";
import { classHomework, createHomework, mySub, notifyClass, type Homework, type Sub } from "@/lib/classwork";
import type { SClass, Student } from "@/lib/school";

const KINDS = [["text", "✍️ Write"], ["audio", "🎙️ Voice"], ["both", "✍️+🎙️ Both"], ["files", "📷 Photo/PDF"]] as const;
const dstr = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Homework and recitation tasks for one class. */
export default function ClassHomework({ c, teacher, me, stu, uid }: { c: SClass; teacher: boolean; me: Student | null; stu: Student[]; uid: string }) {
  const [, go] = useLocation();
  const [list, setList] = useState<Homework[]>([]), [subs, setSubs] = useState<Record<string, Sub | null>>({}), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const [f, setF] = useState({ title: "", desc: "", kind: "text" as Homework["kind"], due: "", outOf: "10", notify: true }), [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const stop = useRef(false);
  const load = () => classHomework(c.id).then(async (l) => { setList(l); if (!teacher && me) { const r: Record<string, Sub | null> = {}; await Promise.all(l.slice(0, 20).map(async (h) => { r[h.id] = await mySub(c.id, h.id, uid); })); setSubs(r); } }).catch(() => {});
  useEffect(() => { load(); return () => { stop.current = true; }; }, [c.id, !!me, teacher]);
  if (!teacher && !me) return null;
  const create = async () => {
    if (f.title.trim().length < 3) return setMsg("Write a title for the homework.");
    const due = f.due ? new Date(f.due + "T23:59:00").getTime() : 0, outOf = Math.max(1, Math.min(1000, parseInt(f.outOf) || 10));
    setBusy(true); setMsg("");
    try {
      const id = await createHomework(c.id, { title: f.title.trim().slice(0, 120), desc: f.desc.trim().slice(0, 2000), kind: f.kind, dueAt: due, outOf, teacherId: uid });
      setOpen(false); setF({ title: "", desc: "", kind: "text", due: "", outOf: "10", notify: true }); load(); setMsg("Homework added.");
      if (f.notify) { stop.current = false; setProg({ done: 0, total: stu.length }); notifyClass(c, stu, "📚 New homework", `${c.teacherName}: "${f.title.trim()}"${due ? ` · due ${dstr(due)}` : ""}`, `/school/homework/${c.id}/${id}`, (done, total) => setProg({ done, total }), () => stop.current).finally(() => setProg(null)); }
    } catch { setMsg("Could not add the homework. Publish the latest Firestore rules."); }
    setBusy(false);
  };
  return (
    <>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">📚 Homework and recitation</p>
      <Card>
        {list.length === 0 && <p className="text-sm text-white/60">{teacher ? "No homework yet. Give your students a written task or a Quran recitation to record." : "No homework yet."}</p>}
        {list.map((h) => { const s = subs[h.id], late = h.dueAt && Date.now() > h.dueAt; return (
          <button key={h.id} onClick={() => go(`/school/homework/${c.id}/${h.id}`)} className="w-full flex items-center gap-2 py-2 border-b border-white/5 last:border-0 text-left text-sm">
            <span className="text-xl">{h.kind === "audio" ? "🎙️" : "📝"}</span>
            <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{h.title}</span><span className="block text-xs text-white/50">{h.dueAt ? `Due ${dstr(h.dueAt)}` : "No due date"} · {h.outOf} marks</span></span>
            {!teacher && (s?.gradedAt ? <span className="text-xs rounded-full bg-emerald-400 text-black font-bold px-2 py-0.5">{s.marks}/{s.outOf}</span> : s ? <span className="text-xs rounded-full bg-sky-400/25 text-sky-200 px-2 py-0.5">Submitted</span> : <span className={`text-xs rounded-full px-2 py-0.5 ${late ? "bg-red-500/25 text-red-200" : "bg-amber-400/25 text-amber-200"}`}>{late ? "Late" : "To do"}</span>)}
            {teacher && <span className="text-white/40">›</span>}
          </button>); })}
        {teacher && !open && <button onClick={() => setOpen(true)} className="w-full mt-2 rounded-2xl bg-white/10 py-2.5 text-sm font-semibold">+ New homework</button>}
        {teacher && open && <div className="mt-3 rounded-2xl bg-white/5 p-3 space-y-2">
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={120} placeholder="Title (e.g. Recite Surah Al-Fatiha with Tajweed)" className={inputCls} />
          <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} maxLength={2000} placeholder="Instructions (optional)" className={inputCls} />
          <div className="flex gap-1.5">{KINDS.map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${f.kind === k ? "bg-white text-black" : "bg-white/10"}`}>{l}</button>)}</div>
          <div className="flex gap-2"><label className="flex-1 text-xs text-white/60">Due date<input type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} className={inputCls + " mt-1"} /></label><label className="w-24 text-xs text-white/60">Marks<input value={f.outOf} onChange={(e) => setF({ ...f, outOf: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" className={inputCls + " mt-1"} /></label></div>
          <label className="flex items-center gap-2 text-sm text-white/70"><input type="checkbox" checked={f.notify} onChange={(e) => setF({ ...f, notify: e.target.checked })} /> Notify all students</label>
          <div className="flex gap-2"><Btn disabled={busy} className="flex-1" onClick={create}>{busy ? "Adding…" : "Add homework"}</Btn><button onClick={() => setOpen(false)} className="rounded-2xl bg-white/10 px-4 text-sm">Close</button></div>
        </div>}
        {prog && <p className="text-xs text-white/60 mt-2">🔔 Notifying students… {prog.done}/{prog.total} <button onClick={() => { stop.current = true; }} className="underline ml-1">stop</button></p>}
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
      </Card>
    </>
  );
}
