import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { isScholar } from "@/lib/events";
import { BOOK_CATS, MAX_DOC_MB, REPORT_REASONS, addBook, bookUrl, deleteBook, listBooks, myReportedIds, reportBook, type Book } from "@/lib/books";
import { uploadDocument } from "@/lib/posts";
import PaySheet, { type PayTarget } from "@/components/PaySheet";
import { checkPendingTicket, getPendingTicket, myTickets } from "@/lib/tickets";

const openLink = async (u: string) => { try { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url: u }); } catch { window.open(u, "_blank"); } };

/** Digital library: scholars publish books, free or paid. */
export default function Books() {
  const { user } = useAuth();
  const [list, setList] = useState<Book[] | null>(null), [mine, setMine] = useState<string[]>([]), [scholar, setScholar] = useState(false), [q, setQ] = useState(""), [cat, setCat] = useState("All"), [msg, setMsg] = useState(""), [busy, setBusy] = useState("");
  const [payT, setPayT] = useState<PayTarget | null>(null), [src, setSrc] = useState<"file" | "link">("file"), [file, setFile] = useState<File | null>(null), [pct, setPct] = useState(0), [rep, setRep] = useState<Book | null>(null), [reason, setReason] = useState(REPORT_REASONS[0]), [note, setNote] = useState(""), [reported, setReported] = useState<string[]>([]);
  const [add, setAdd] = useState(false), [f, setF] = useState({ title: "", desc: "", category: "Other", lang: "English", price: "", url: "" });
  const load = () => { listBooks().then(setList).catch(() => setList([])); if (user) { myTickets(user.uid).then((t) => setMine(t.map((x) => x.targetId))).catch(() => {}); myReportedIds(user.uid).then(setReported); } };
  useEffect(() => { load(); if (user) isScholar(user.uid).then(setScholar); }, [user?.uid]);
  useEffect(() => { if (!user || !getPendingTicket()) return; let n = 0; const t = setInterval(async () => { n++; const r = await checkPendingTicket().catch(() => "wait" as const); if (r === "paid") { clearInterval(t); setMsg("Payment received. The book is unlocked."); load(); } else if (r === "failed" || r === "none" || n > 60) clearInterval(t); }, 4000); return () => clearInterval(t); }, [user?.uid]);
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const x = e.target.files?.[0]; e.target.value = "";
    if (!x) return;
    if (x.size > MAX_DOC_MB * 1024 * 1024) return setMsg(`This file is ${(x.size / 1048576).toFixed(1)} MB. The limit is ${MAX_DOC_MB} MB. Compress the PDF, or paste a link instead.`);
    setMsg(""); setFile(x); if (!f.title.trim()) setF((v) => ({ ...v, title: x.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 100) }));
  };
  const publish = async () => {
    if (!user) return;
    if (f.title.trim().length < 3) return setMsg("Add the book title.");
    if (src === "file" && !file) return setMsg("Choose the book file first.");
    if (src === "link" && !/^https:\/\//i.test(f.url.trim())) return setMsg("Paste the https:// link of the PDF or online book (Google Drive, Dropbox, your website…).");
    setBusy("add"); setMsg(""); setPct(0);
    try {
      const url = src === "file" ? await uploadDocument(file!, setPct) : f.url.trim().slice(0, 500);
      await addBook({ title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 600), category: f.category, lang: f.lang.trim().slice(0, 20) || "English", price: Math.min(5000, parseInt(f.price) || 0), url, ...(src === "file" && file ? { fileName: file.name.slice(0, 80) } : {}), author: user.displayName || "Scholar", authorId: user.uid });
      setF({ ...f, title: "", desc: "", price: "", url: "" }); setFile(null); setAdd(false); setMsg("Book published."); load();
    } catch (x: any) { setMsg(x?.message?.includes("Cloudinary") || x?.message?.includes("upload") ? `Upload failed: ${x.message}` : "Could not publish. Check your internet and that the Firestore rules are published."); }
    setBusy(""); setPct(0);
  };
  const sendReport = async () => {
    if (!user || !rep) return;
    setBusy("rep");
    try { await reportBook(rep, user, reason, note); setReported((r) => [...r, rep.id]); setMsg("Thank you. The admin will review this book."); setRep(null); setNote(""); } catch { setMsg("Could not send the report."); }
    setBusy("");
  };
  const read = async (b: Book) => { setBusy(b.id); const u = b.url || (await bookUrl(b.id)); setBusy(""); if (u) openLink(u); else setMsg("Could not open. Try again in a moment."); };
  const buy = (b: Book) => { if (!user) return setMsg("Please sign in."); setMsg(""); setPayT({ kind: "book", id: b.id, title: b.title }); };
  const shown = (list || []).filter((b) => (cat === "All" || b.category === cat) && (!q.trim() || (b.title + " " + b.author).toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Shell title="Digital books">
      <Hero><p className="text-2xl font-bold">📚 Digital Library</p><p className="text-sm text-white/70 mt-1">Books by our scholars. Some are free, some are paid. Paid books unlock for you after payment.</p></Hero>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      {scholar && <div className="mb-3">{!add ? <Btn onClick={() => setAdd(true)} className="w-full" style={{ background: "linear-gradient(90deg,#a78bfa,#38bdf8)" }}>+ Publish a book</Btn> : <Card><div className="space-y-2">
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Book title" className={inputCls} />
        <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="About the book" className={inputCls} />
        <div className="flex gap-2"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputCls}>{BOOK_CATS.map((c) => <option key={c}>{c}</option>)}</select><input value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })} placeholder="Language" className={inputCls} /></div>
        <div className="flex gap-2">{(["file", "link"] as const).map((k) => <button key={k} onClick={() => setSrc(k)} className={`flex-1 rounded-full py-2 text-sm ${src === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{k === "file" ? "📎 Upload a file" : "🔗 Paste a link"}</button>)}</div>
        {src === "file" ? <label className="block rounded-2xl border border-dashed border-white/30 px-4 py-4 text-center cursor-pointer"><input type="file" accept=".pdf,.epub,.doc,.docx,.txt,.ppt,.pptx,.rtf,.odt,application/pdf,application/epub+zip" onChange={pick} className="hidden" />{file ? <><span className="font-semibold break-all">{file.name}</span><span className="block text-xs text-white/55 mt-1">{(file.size / 1048576).toFixed(1)} MB · tap to change</span></> : <><span className="font-semibold">Tap to choose a file</span><span className="block text-xs text-white/55 mt-1">PDF, EPUB, Word, PowerPoint or text · up to {MAX_DOC_MB} MB</span></>}</label>
          : <input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="Link of the PDF / online book (https://…)" className={inputCls} />}
        {busy === "add" && src === "file" && <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} /></div>}
        <input value={f.price} inputMode="numeric" onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Price in ₹ (leave empty for FREE)" className={inputCls} />
        <p className="text-xs text-white/50">{parseInt(f.price) > 0 ? "Paid: the link is hidden until someone buys. You get your share (set by the admin)." : "Free: everyone can read it."}</p>
        <div className="flex gap-2"><Btn disabled={busy === "add"} onClick={publish} className="flex-1">{busy === "add" ? (src === "file" ? `Uploading ${pct}%…` : "Publishing…") : "Publish"}</Btn><button onClick={() => setAdd(false)} className="px-4 rounded-2xl bg-white/10">Cancel</button></div></div></Card>}</div>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books or authors" className={inputCls + " mb-2"} />
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">{["All", ...BOOK_CATS].map((c) => <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${cat === c ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{c}</button>)}</div>
      {list === null && <p className="text-white/60">Loading…</p>}{list && shown.length === 0 && <p className="text-white/60 text-center py-6">No books yet.</p>}
      {shown.map((b) => { const own = user?.uid === b.authorId, owned = b.price === 0 || own || mine.includes(b.id); return (
        <Card key={b.id}><div className="flex gap-3"><div className="w-14 h-20 rounded-lg shrink-0 flex items-center justify-center text-3xl" style={{ background: "linear-gradient(135deg,#7c3aed,#0ea5e9)" }}>📖</div>
          <div className="flex-1 min-w-0"><p className="font-bold leading-tight">{b.title}</p><p className="text-xs text-white/55">{b.author} · {b.category} · {b.lang}</p>{b.desc && <p className="text-sm text-white/75 mt-1 line-clamp-3">{b.desc}</p>}</div>
          <span className={`self-start rounded-full text-xs font-bold px-2 py-0.5 ${b.price > 0 ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"}`}>{b.price > 0 ? `₹${b.price}` : "Free"}</span></div>
          <div className="flex gap-2 mt-3">{owned ? <button disabled={busy === b.id} onClick={() => read(b)} className="flex-1 rounded-full py-2 text-sm font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>📖 Read</button> : <button disabled={busy === b.id} onClick={() => buy(b)} className="flex-1 rounded-full py-2 text-sm font-bold text-black bg-amber-400">🔒 Buy ₹{b.price}</button>}
            {!own && <button onClick={() => { if (!user) return setMsg("Please sign in."); if (reported.includes(b.id)) return setMsg("You already reported this book."); setRep(b); }} className="text-xs text-white/45 underline px-2">{reported.includes(b.id) ? "Reported" : "⚑ Report"}</button>}
            {own && <button onClick={async () => { if (confirm("Delete this book?")) { await deleteBook(b.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline px-2">Delete</button>}</div></Card>); })}
      {rep && <div className="fixed inset-0 z-[90] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={() => setRep(null)}>
        <div className="w-full max-w-sm rounded-3xl bg-[#1a2234] border border-white/15 p-5" onClick={(e) => e.stopPropagation()}>
          <p className="text-lg font-bold">Report this book</p><p className="text-xs text-white/55 mt-0.5 truncate">{rep.title}</p>
          <div className="mt-3 space-y-1.5">{REPORT_REASONS.map((r) => <button key={r} onClick={() => setReason(r)} className={`w-full text-left rounded-xl px-3 py-2.5 text-sm border ${reason === r ? "border-red-400 bg-red-400/15" : "border-white/15"}`}>{r}</button>)}</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} placeholder="What is wrong? (optional)" className={inputCls + " mt-3"} />
          <div className="flex gap-2 mt-3"><Btn disabled={busy === "rep"} onClick={sendReport} className="flex-1" style={{ background: "#ef4444", color: "#fff" }}>{busy === "rep" ? "Sending…" : "Send report"}</Btn><button onClick={() => setRep(null)} className="px-4 rounded-2xl bg-white/10">Cancel</button></div>
        </div></div>}
      {payT && <PaySheet target={payT} onClose={() => setPayT(null)} onStarted={setMsg} />}
    </Shell>
  );
}
