import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import AudioRecorder from "@/components/AudioRecorder";
import { useAuth } from "@/contexts/AuthContext";
import { allSubs, deleteHomework, getHomework, gradeSub, mySub, submitHomework, type Homework as HW, type Sub, type HwFile } from "@/lib/classwork";
import { uploadAudio, uploadDocument, uploadImage } from "@/lib/posts";
import { classStudents, getClass, schoolId, type SClass, type Student } from "@/lib/school";

function FileList({ files }: { files?: HwFile[] }) {
  if (!files?.length) return null;
  return <div className="flex gap-2 flex-wrap mt-2">{files.map((x) => <a key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.type === "image" ? <img loading="lazy" decoding="async" src={x.url} alt="" className="w-20 h-20 rounded-lg object-cover" /> : <span className="inline-flex items-center gap-1 rounded-lg bg-sky-400 text-black text-xs font-bold px-3 py-2">📄 {x.name.slice(0, 18)}</span>}</a>)}</div>;
}
const dt = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** One homework: students answer (typing and/or a voice recording); the teacher listens, reads and gives marks. */
export default function Homework() {
  const [, p] = useRoute("/school/homework/:cid/:hid");
  const cid = p?.cid || "", hid = p?.hid || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [c, setC] = useState<SClass | null>(null), [h, setH] = useState<HW | null | undefined>(undefined), [sub, setSub] = useState<Sub | null>(null), [all, setAll] = useState<Sub[]>([]), [stu, setStu] = useState<Student[]>([]);
  const [text, setText] = useState(""), [blob, setBlob] = useState<Blob | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [edit, setEdit] = useState(false), [files, setFiles] = useState<HwFile[]>([]), [upBusy, setUpBusy] = useState(false);
  const [gr, setGr] = useState<Record<string, { m: string; f: string }>>({});
  const teacher = !!user && !!c && (c.teacherId === user.uid || !!c.coTeachers?.includes(user.uid));
  const load = async () => {
    const [cl, hw] = await Promise.all([getClass(cid), getHomework(cid, hid)]); setC(cl); setH(hw);
    if (!user || !cl) return;
    if (cl.teacherId === user.uid || cl.coTeachers?.includes(user.uid)) { const [s, st] = await Promise.all([allSubs(cid, hid), classStudents(cid)]); setAll(s); setStu(st); setGr(Object.fromEntries(s.map((x) => [x.uid, { m: x.marks !== undefined ? String(x.marks) : "", f: x.feedback || "" }]))); }
    else { const s = await mySub(cid, hid, user.uid); setSub(s); setText(s?.text || ""); setFiles(s?.files || []); }
  };
  useEffect(() => { if (cid && hid) load().catch(() => setH(null)); }, [cid, hid, user?.uid]);
  if (!user) return <Shell title="Homework"><p>Please sign in.</p></Shell>;
  if (h === undefined) return <Shell title="Homework"><p className="text-white/60">Loading…</p></Shell>;
  if (!h || !c) return <Shell title="Homework"><Card><p>This homework was not found.</p></Card></Shell>;
  const wantText = h.kind !== "audio", wantAudio = h.kind === "audio" || h.kind === "both", late = h.dueAt && Date.now() > h.dueAt;
  const pickFiles = async (list: FileList | null) => {
    if (!list) return; setUpBusy(true); setMsg("");
    try {
      const add: HwFile[] = [];
      for (const file of Array.from(list)) {
        if (files.length + add.length >= 4) { setMsg("You can add up to 4 files."); break; }
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name), isImg = file.type.startsWith("image/");
        if (!isPdf && !isImg) { setMsg("Only photos and PDF files can be uploaded."); continue; }
        if (file.size > 10 * 1024 * 1024) { setMsg(`"${file.name}" is bigger than 10 MB.`); continue; }
        add.push({ url: isPdf ? await uploadDocument(file) : await uploadImage(file), name: file.name || (isPdf ? "homework.pdf" : "photo.jpg"), type: isPdf ? "pdf" : "image" });
      }
      setFiles((x) => [...x, ...add].slice(0, 4));
    } catch { setMsg("Upload failed. Check your internet and try again."); }
    setUpBusy(false);
  };
  const send = async () => {
    if (h.kind === "text" && text.trim().length < 2 && !files.length) return setMsg("Write your answer first.");
    if (h.kind === "audio" && !blob && !sub?.audioUrl && !files.length) return setMsg("Record your voice first.");
    if (h.kind === "files" && !files.length) return setMsg("Upload a photo or PDF of your homework first.");
    if (!text.trim() && !blob && !sub?.audioUrl && !files.length) return setMsg("Write, record or upload your answer first.");
    setBusy(true); setMsg("");
    try {
      let audioUrl = sub?.audioUrl; if (blob) audioUrl = await uploadAudio(blob);
      await submitHomework(cid, hid, { uid: user.uid, name: user.displayName || "Student" }, { text, audioUrl, files });
      setEdit(false); setBlob(null); await load(); setMsg("Submitted. Your teacher will check it.");
    } catch { setMsg("Could not submit. Check your internet and try again."); }
    setBusy(false);
  };
  const missing = stu.filter((s) => !all.some((x) => x.uid === s.uid));
  return (
    <Shell title="Homework">
      <Card>
        <p className="text-lg font-bold">{h.title}</p>
        <p className="text-xs text-white/55 mt-0.5">{c.title} · {h.dueAt ? `Due ${dt(h.dueAt)}` : "No due date"} · {h.outOf} marks</p>
        {h.desc && <p className="text-sm mt-3 whitespace-pre-wrap text-white/85">{h.desc}</p>}
      </Card>
      {!teacher && (sub && !edit ? (
        <Card>
          <p className="font-semibold">Your submission</p>
          {sub.text && <p className="text-sm mt-2 whitespace-pre-wrap rounded-xl bg-black/25 p-2">{sub.text}</p>}
          {sub.audioUrl && <audio controls src={sub.audioUrl} className="w-full mt-2" />}
          <FileList files={sub.files} />
          <p className="text-[11px] text-white/45 mt-2">Sent {dt(sub.submittedAt)}</p>
          {sub.gradedAt ? <div className="mt-3 rounded-2xl bg-emerald-400/15 p-3"><p className="font-bold text-emerald-300 text-lg">{sub.marks} / {sub.outOf}</p>{sub.feedback && <p className="text-sm mt-1">💬 {sub.feedback}</p>}</div>
            : <button onClick={() => setEdit(true)} className="mt-3 text-sm underline text-white/70">Change my answer</button>}
        </Card>
      ) : (
        <Card>
          <p className="font-semibold mb-2">{sub ? "Change your answer" : "Your answer"} {late && <span className="text-xs text-red-300 ml-1">(late)</span>}</p>
          {wantText && <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={4000} placeholder="Type your answer" className={inputCls + " mb-3"} />}
          {wantAudio && <div className="mb-3"><p className="text-xs text-white/55 mb-1">Record your voice (up to 3 minutes). Speak clearly, in a quiet place.</p>{sub?.audioUrl && !blob && <audio controls src={sub.audioUrl} className="w-full mb-2" />}<AudioRecorder onChange={setBlob} /></div>}
          <div className="mb-3 rounded-2xl bg-white/5 p-3">
            <p className="text-sm font-semibold">📤 Upload your homework here</p>
            <p className="text-[11px] text-white/50 mb-2">{h.kind === "files" ? "Take a photo of your written homework, or choose a PDF." : "Optional: add a photo or PDF."} Up to 4 files, 10 MB each.</p>
            <div className="flex gap-2 flex-wrap">{files.map((x, i) => <div key={x.url} className="relative">{x.type === "image" ? <img loading="lazy" decoding="async" src={x.url} alt="" className="w-16 h-16 rounded-lg object-cover" /> : <div className="w-16 h-16 rounded-lg bg-white/10 flex flex-col items-center justify-center text-xl">📄<span className="text-[9px] truncate w-14 text-center">{x.name}</span></div>}<button onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-xs">×</button></div>)}
              {files.length < 4 && <label className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center text-2xl cursor-pointer">{upBusy ? "…" : "＋"}<input type="file" accept="image/*,application/pdf" multiple disabled={upBusy} className="hidden" onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} /></label>}</div>
          </div>
          <Btn disabled={busy || upBusy} className="w-full" onClick={send}>{busy ? "Sending…" : "Submit homework"}</Btn>
        </Card>
      ))}
      {teacher && <>
        <p className="font-bold px-1">Submitted ({all.length}/{stu.length})</p>
        {all.length === 0 && <Card><p className="text-sm text-white/60">Nobody has submitted yet.</p></Card>}
        {all.map((s) => <Card key={s.uid}>
          <p className="font-semibold">{s.name} <span className="font-mono text-[11px] text-sky-300">{schoolId(s.uid)}</span></p>
          <p className="text-[11px] text-white/45">{dt(s.submittedAt)}{h.dueAt && s.submittedAt > h.dueAt ? " · late" : ""}</p>
          {s.text && <p className="text-sm mt-2 whitespace-pre-wrap rounded-xl bg-black/25 p-2">{s.text}</p>}
          {s.audioUrl && <audio controls src={s.audioUrl} className="w-full mt-2" />}
          <FileList files={s.files} />
          <div className="flex items-center gap-2 mt-3"><input value={gr[s.uid]?.m ?? ""} onChange={(e) => setGr({ ...gr, [s.uid]: { m: e.target.value.replace(/[^0-9.]/g, "").slice(0, 5), f: gr[s.uid]?.f || "" } })} inputMode="decimal" placeholder="Marks" className={inputCls + " !w-24"} /><span className="text-xs text-white/50">of {h.outOf}</span></div>
          <input value={gr[s.uid]?.f ?? ""} onChange={(e) => setGr({ ...gr, [s.uid]: { m: gr[s.uid]?.m || "", f: e.target.value } })} maxLength={500} placeholder="Feedback for the student (optional)" className={inputCls + " mt-2"} />
          <Btn className="w-full mt-2" onClick={async () => { const m = Math.min(h.outOf, Math.max(0, parseFloat(gr[s.uid]?.m || "") || 0)); try { await gradeSub(cid, hid, s, m, h.outOf, gr[s.uid]?.f || "", h.title); setMsg(`Saved marks for ${s.name}.`); await load(); } catch { setMsg("Could not save the marks."); } }}>{s.gradedAt ? "Update marks" : "Save marks"}</Btn>
          {s.gradedAt ? <p className="text-xs text-emerald-300 mt-1">Checked: {s.marks}/{s.outOf}</p> : null}
        </Card>)}
        {missing.length > 0 && <Card><p className="text-xs text-white/55">Not submitted yet: {missing.map((s) => `${s.name} (${schoolId(s.uid)})`).join(", ")}</p></Card>}
        <button onClick={async () => { if (confirm("Delete this homework and all answers?")) { await deleteHomework(cid, hid).catch(() => {}); go(`/school/class/${cid}`); } }} className="text-xs text-white/40 underline px-1">Delete this homework</button>
      </>}
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2">{msg}</p>}
    </Shell>
  );
}
