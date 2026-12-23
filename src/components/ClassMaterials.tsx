import { useEffect, useRef, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { addMaterial, classMaterials, deleteMaterial, notifyClass, pinMaterial, type Material } from "@/lib/classwork";
import { uploadDocument } from "@/lib/posts";
import type { SClass, Student } from "@/lib/school";

const KINDS = [["announcement", "📣 Announcement"], ["note", "📝 Note"], ["file", "📎 Notes (PDF/photo)"], ["link", "🔗 Link"], ["replay", "▶ Replay"]] as const;
const ICON: Record<string, string> = { announcement: "📣", note: "📝", file: "📎", link: "🔗", replay: "▶️" };
const safeUrl = (u: string) => /^https?:\/\//i.test(u.trim());

/** Notes, files, links, class announcements and session replays, only for the class's students. */
export default function ClassMaterials({ c, teacher, me, stu }: { c: SClass; teacher: boolean; me: Student | null; stu: Student[] }) {
  const [list, setList] = useState<Material[]>([]), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [pct, setPct] = useState(0);
  const [f, setF] = useState({ kind: "announcement" as Material["kind"], title: "", body: "", url: "", notify: true }), [file, setFile] = useState<File | null>(null), [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const stop = useRef(false);
  const load = () => classMaterials(c.id).then(setList).catch(() => {});
  useEffect(() => { load(); return () => { stop.current = true; }; }, [c.id, !!me, teacher]);
  if (!teacher && !me) return null;
  const add = async () => {
    const t = f.title.trim(); if (t.length < 3) return setMsg("Write a title.");
    if ((f.kind === "link" || f.kind === "replay") && !safeUrl(f.url)) return setMsg("Paste a full link that starts with https://");
    if (f.kind === "file" && !file) return setMsg("Choose a file.");
    if (f.kind === "file" && file && file.size > 10 * 1024 * 1024) return setMsg("The file is too big. The limit is 10 MB.");
    if ((f.kind === "note" || f.kind === "announcement") && f.body.trim().length < 2) return setMsg("Write the message.");
    setBusy(true); setMsg(""); setPct(0);
    try {
      const url = f.kind === "file" ? await uploadDocument(file!, setPct) : f.kind === "link" || f.kind === "replay" ? f.url.trim() : undefined;
      await addMaterial(c.id, { kind: f.kind, title: t, body: f.body, url });
      const n = f.notify; const title = f.kind === "announcement" ? "📣 " + c.title : "📎 New in " + c.title;
      setOpen(false); setF({ kind: "announcement", title: "", body: "", url: "", notify: true }); setFile(null); load();
      if (n) { stop.current = false; setProg({ done: 0, total: stu.length }); notifyClass(c, stu, title, f.kind === "announcement" ? `${c.teacherName}: ${t}` : `${c.teacherName} added "${t}"`, `/school/class/${c.id}`, (done, total) => setProg({ done, total }), () => stop.current).finally(() => setProg(null)); }
    } catch { setMsg("Could not add it. Publish the latest Firestore rules and check your internet."); }
    setBusy(false);
  };
  return (
    <>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-3 px-1">📎 Materials, replays and announcements</p>
      <Card>
        {list.length === 0 && <p className="text-sm text-white/60">{teacher ? "Share notes, PDFs, links, session replays and announcements with your students here." : "Nothing here yet."}</p>}
        {list.map((m) => (
          <div key={m.id} className="py-2 border-b border-white/5 last:border-0">
            <div className="flex items-start gap-2"><span className="text-xl">{ICON[m.kind]}</span>
              <div className="flex-1 min-w-0"><p className="font-semibold text-sm">{m.pinned && "📌 "}{m.title}</p>
                {m.body && <p className="text-sm text-white/75 mt-0.5 whitespace-pre-wrap">{m.body}</p>}
                {m.url && safeUrl(m.url) && <a href={m.url} target="_blank" rel="noreferrer" className="inline-block mt-1.5 rounded-full bg-sky-400 text-black text-xs font-bold px-3 py-1">{m.kind === "replay" ? "▶ Watch replay" : m.kind === "file" ? "⬇ Open file" : "Open link"}</a>}
                <p className="text-[11px] text-white/40 mt-1">{new Date(m.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p></div>
              {teacher && <div className="flex flex-col gap-1 text-[11px] text-white/45 shrink-0"><button onClick={async () => { await pinMaterial(c.id, m.id, !m.pinned).catch(() => {}); load(); }} className="underline">{m.pinned ? "Unpin" : "Pin"}</button><button onClick={async () => { if (confirm("Delete this?")) { await deleteMaterial(c.id, m.id).catch(() => {}); load(); } }} className="underline">Delete</button></div>}
            </div>
          </div>))}
        {teacher && !open && <button onClick={() => { setF({ ...f, kind: "file" }); setOpen(true); }} className="w-full mt-2 rounded-2xl bg-emerald-400 text-black py-2.5 text-sm font-bold">📤 Upload your notes here for students</button>}
        {teacher && open && <div className="mt-3 rounded-2xl bg-white/5 p-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">{KINDS.map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${f.kind === k ? "bg-white text-black" : "bg-white/10"}`}>{l}</button>)}</div>
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={120} placeholder={f.kind === "replay" ? "Which session? (e.g. Lesson 3 replay)" : "Title"} className={inputCls} />
          {(f.kind === "note" || f.kind === "announcement") && <textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} rows={4} maxLength={3000} placeholder="Write here" className={inputCls} />}
          {(f.kind === "link" || f.kind === "replay") && <><input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://… (YouTube, Google Drive, any link)" className={inputCls} />{f.kind === "replay" && <p className="text-[11px] text-white/45">Upload your recorded session to YouTube (unlisted) or Google Drive, then paste the link here.</p>}</>}
          {f.kind === "file" && <label className="block text-xs text-white/60">PDF, Word, image, or other file (up to 10 MB)<input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block mt-1 text-sm" /></label>}
          <label className="flex items-center gap-2 text-sm text-white/70"><input type="checkbox" checked={f.notify} onChange={(e) => setF({ ...f, notify: e.target.checked })} /> Notify all students</label>
          {busy && f.kind === "file" && <p className="text-xs text-white/60">Uploading… {pct}%</p>}
          <div className="flex gap-2"><Btn disabled={busy} className="flex-1" onClick={add}>{busy ? "Adding…" : "Add"}</Btn><button onClick={() => setOpen(false)} className="rounded-2xl bg-white/10 px-4 text-sm">Close</button></div>
        </div>}
        {prog && <p className="text-xs text-white/60 mt-2">🔔 Notifying students… {prog.done}/{prog.total} <button onClick={() => { stop.current = true; }} className="underline ml-1">stop</button></p>}
        {msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}
      </Card>
    </>
  );
}
