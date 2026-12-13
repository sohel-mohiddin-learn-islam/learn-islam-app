import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { isScholar } from "@/lib/events";
import { BOOK_CATS, addBook, bookUrl, deleteBook, listBooks, type Book } from "@/lib/books";
import { checkPendingTicket, getPendingTicket, myTickets, startTicket } from "@/lib/tickets";

const openLink = async (u: string) => { try { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url: u }); } catch { window.open(u, "_blank"); } };

/** Digital library: scholars publish books, free or paid. */
export default function Books() {
  const { user } = useAuth();
  const [list, setList] = useState<Book[] | null>(null), [mine, setMine] = useState<string[]>([]), [scholar, setScholar] = useState(false), [q, setQ] = useState(""), [cat, setCat] = useState("All"), [msg, setMsg] = useState(""), [busy, setBusy] = useState("");
  const [add, setAdd] = useState(false), [f, setF] = useState({ title: "", desc: "", category: "Other", lang: "English", price: "", url: "" });
  const load = () => { listBooks().then(setList).catch(() => setList([])); if (user) myTickets(user.uid).then((t) => setMine(t.map((x) => x.targetId))).catch(() => {}); };
  useEffect(() => { load(); if (user) isScholar(user.uid).then(setScholar); }, [user?.uid]);
  useEffect(() => { if (!user || !getPendingTicket()) return; let n = 0; const t = setInterval(async () => { n++; const r = await checkPendingTicket().catch(() => "wait" as const); if (r === "paid") { clearInterval(t); setMsg("Payment received. The book is unlocked."); load(); } else if (r === "failed" || r === "none" || n > 60) clearInterval(t); }, 4000); return () => clearInterval(t); }, [user?.uid]);
  const publish = async () => {
    if (!user) return;
    if (f.title.trim().length < 3) return setMsg("Add the book title.");
    if (!/^https:\/\//i.test(f.url.trim())) return setMsg("Paste the https:// link of the PDF or online book (Google Drive, Dropbox, your website…).");
    setBusy("add"); setMsg("");
    try { await addBook({ title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 600), category: f.category, lang: f.lang.trim().slice(0, 20) || "English", price: Math.min(5000, parseInt(f.price) || 0), url: f.url.trim().slice(0, 500), author: user.displayName || "Scholar", authorId: user.uid }); setF({ ...f, title: "", desc: "", price: "", url: "" }); setAdd(false); setMsg("Book published."); load(); }
    catch { setMsg("Could not publish. Check the Firestore rules are published."); }
    setBusy("");
  };
  const read = async (b: Book) => { setBusy(b.id); const u = b.url || (await bookUrl(b.id)); setBusy(""); if (u) openLink(u); else setMsg("Could not open. Try again in a moment."); };
  const buy = async (b: Book) => { if (!user) return setMsg("Please sign in."); setBusy(b.id); setMsg(""); try { await startTicket(user, "book", b.id, b.title, b.price); setMsg("Complete the payment in the browser, then come back. The book unlocks by itself."); } catch (x: any) { setMsg(x?.message || "Could not start the payment."); } setBusy(""); };
  const shown = (list || []).filter((b) => (cat === "All" || b.category === cat) && (!q.trim() || (b.title + " " + b.author).toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Shell title="Digital books">
      <Hero><p className="text-2xl font-bold">📚 Digital Library</p><p className="text-sm text-white/70 mt-1">Books by our scholars. Some are free, some are paid. Paid books unlock for you after payment.</p></Hero>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      {scholar && <div className="mb-3">{!add ? <Btn onClick={() => setAdd(true)} className="w-full" style={{ background: "linear-gradient(90deg,#a78bfa,#38bdf8)" }}>+ Publish a book</Btn> : <Card><div className="space-y-2">
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Book title" className={inputCls} />
        <textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="About the book" className={inputCls} />
        <div className="flex gap-2"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={inputCls}>{BOOK_CATS.map((c) => <option key={c}>{c}</option>)}</select><input value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })} placeholder="Language" className={inputCls} /></div>
        <input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="Link of the PDF / online book (https://…)" className={inputCls} />
        <input value={f.price} inputMode="numeric" onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Price in ₹ (leave empty for FREE)" className={inputCls} />
        <p className="text-xs text-white/50">{parseInt(f.price) > 0 ? "Paid: the link is hidden until someone buys. You get 80%." : "Free: everyone can read it."}</p>
        <div className="flex gap-2"><Btn disabled={busy === "add"} onClick={publish} className="flex-1">{busy === "add" ? "Publishing…" : "Publish"}</Btn><button onClick={() => setAdd(false)} className="px-4 rounded-2xl bg-white/10">Cancel</button></div></div></Card>}</div>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books or authors" className={inputCls + " mb-2"} />
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">{["All", ...BOOK_CATS].map((c) => <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${cat === c ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{c}</button>)}</div>
      {list === null && <p className="text-white/60">Loading…</p>}{list && shown.length === 0 && <p className="text-white/60 text-center py-6">No books yet.</p>}
      {shown.map((b) => { const own = user?.uid === b.authorId, owned = b.price === 0 || own || mine.includes(b.id); return (
        <Card key={b.id}><div className="flex gap-3"><div className="w-14 h-20 rounded-lg shrink-0 flex items-center justify-center text-3xl" style={{ background: "linear-gradient(135deg,#7c3aed,#0ea5e9)" }}>📖</div>
          <div className="flex-1 min-w-0"><p className="font-bold leading-tight">{b.title}</p><p className="text-xs text-white/55">{b.author} · {b.category} · {b.lang}</p>{b.desc && <p className="text-sm text-white/75 mt-1 line-clamp-3">{b.desc}</p>}</div>
          <span className={`self-start rounded-full text-xs font-bold px-2 py-0.5 ${b.price > 0 ? "bg-amber-400 text-black" : "bg-emerald-400 text-black"}`}>{b.price > 0 ? `₹${b.price}` : "Free"}</span></div>
          <div className="flex gap-2 mt-3">{owned ? <button disabled={busy === b.id} onClick={() => read(b)} className="flex-1 rounded-full py-2 text-sm font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>📖 Read</button> : <button disabled={busy === b.id} onClick={() => buy(b)} className="flex-1 rounded-full py-2 text-sm font-bold text-black bg-amber-400">🔒 Buy ₹{b.price}</button>}
            {own && <button onClick={async () => { if (confirm("Delete this book?")) { await deleteBook(b.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline px-2">Delete</button>}</div></Card>); })}
    </Shell>
  );
}
