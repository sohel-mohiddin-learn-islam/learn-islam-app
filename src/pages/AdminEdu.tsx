import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { collection, deleteDoc, doc, getDocs, limit, query, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Ticket } from "@/lib/tickets";
import { dismissBookReports, listBookReports, removeReportedBook, type BookReport } from "@/lib/books";
import { SCHOLAR_SHARE } from "@/lib/tickets";

const load = async (c: string) => { try { return (await getDocs(query(collection(db, c), limit(300)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })); } catch { return null; } };
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Admin: education overview and ticket money (paid sessions, classes, books). mode "edu" = manage content, "money" = revenue. */
export default function AdminEdu({ mode }: { mode: "edu" | "money" }) {
  const [, go] = useLocation();
  const [classes, setClasses] = useState<any[] | null>(null), [exams, setExams] = useState<any[] | null>(null), [books, setBooks] = useState<any[] | null>(null), [tix, setTix] = useState<Ticket[] | null>(null), [msg, setMsg] = useState("");
  const reload = () => { load("classes").then(setClasses); load("exams").then(setExams); load("books").then(setBooks); load("tickets").then((t) => setTix(t as Ticket[] | null)); };
  useEffect(() => { reload(); }, []);

  const money = useMemo(() => {
    const list = tix || [];
    const gross = list.reduce((a, t) => a + (t.amount || 0), 0), scholar = Math.floor(gross * SCHOLAR_SHARE);
    const names = new Map<string, string>();
    (classes || []).forEach((c) => names.set(c.teacherId, c.teacherName)); (books || []).forEach((b) => names.set(b.authorId, b.author)); (exams || []).forEach((e) => names.set(e.teacherId, e.teacherName));
    const by = new Map<string, { n: number; sum: number }>();
    list.forEach((t) => { const x = by.get(t.hostId) || { n: 0, sum: 0 }; x.n++; x.sum += t.amount || 0; by.set(t.hostId, x); });
    const kinds = { event: 0, class: 0, book: 0 } as Record<string, number>; list.forEach((t) => { kinds[t.targetKind] = (kinds[t.targetKind] || 0) + (t.amount || 0); });
    const week = list.filter((t) => Date.now() - t.createdAt < 7 * 86400000).reduce((a, t) => a + (t.amount || 0), 0);
    return { gross, scholar, platform: gross - scholar, week, kinds, rows: [...by.entries()].map(([id, x]) => ({ id, name: names.get(id) || id.slice(0, 6), ...x, share: Math.floor(x.sum * SCHOLAR_SHARE) })).sort((a, b) => b.sum - a.sum), recent: list.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 15) };
  }, [tix, classes, books, exams]);

  const act = async (fn: () => Promise<any>) => { try { await fn(); reload(); } catch { setMsg("Could not do that. Check the Firestore rules are published."); } };
  const Stat = ({ k, v, c }: { k: string; v: string; c?: string }) => <div className="rounded-xl bg-muted p-3 text-center"><p className={`text-lg font-extrabold ${c || ""}`}>{v}</p><p className="text-xs text-foreground/60">{k}</p></div>;
  const none = (l: any[] | null) => l === null ? <p className="text-sm text-foreground/50">Could not load. Publish the latest Firestore rules.</p> : l.length === 0 ? <p className="text-sm text-foreground/50">Nothing yet.</p> : null;

  if (mode === "money") return (
    <>
      <h2 className="font-bold mt-4 mb-2">Ticket revenue (sessions, classes, books)</h2>
      {tix === null ? <p className="text-sm text-foreground/50">Could not load tickets. Publish the latest Firestore rules.</p> : <>
        <div className="grid grid-cols-2 gap-2"><Stat k="Total sold" v={inr(money.gross)} /><Stat k="Last 7 days" v={inr(money.week)} /><Stat k={`Scholars (${Math.round(SCHOLAR_SHARE * 100)}%)`} v={inr(money.scholar)} c="text-amber-600" /><Stat k={`You (${Math.round((1 - SCHOLAR_SHARE) * 100)}%)`} v={inr(money.platform)} c="text-emerald-600" /></div>
        <p className="text-xs text-foreground/50 mt-2">Sessions {inr(money.kinds.event || 0)} · Classes {inr(money.kinds.class || 0)} · Books {inr(money.kinds.book || 0)}. Razorpay's own fee is taken from your side.</p>
        <p className="font-semibold mt-4 mb-1 text-sm">Owed to each scholar (from tickets)</p>
        {money.rows.length === 0 && <p className="text-sm text-foreground/50">No tickets sold yet.</p>}
        <div className="divide-y divide-border">{money.rows.map((r) => <div key={r.id} className="flex items-center gap-2 py-2 text-sm"><span className="flex-1 truncate">{r.name}</span><span className="text-xs text-foreground/50">{r.n} sold</span><b>{inr(r.share)}</b></div>)}</div>
        <p className="text-xs text-foreground/50 mt-1">The scholar asks for this from Earnings. Pay by UPI, then mark the request paid in "Creator payouts".</p>
        <p className="font-semibold mt-4 mb-1 text-sm">Latest tickets</p>
        <div className="divide-y divide-border">{money.recent.map((t) => <div key={t.id} className="flex items-center gap-2 py-1.5 text-xs"><span className="w-12 text-foreground/50">{day(t.createdAt)}</span><span className="flex-1 truncate">{t.title}</span><span className="text-foreground/50">{t.targetKind}</span><b>{inr(t.amount)}</b></div>)}</div></>}
    </>
  );

  return (
    <>
      {msg && <p className="text-sm text-primary mt-2">{msg}</p>}
      <h2 className="font-bold mt-4 mb-2">Education overview</h2>
      <div className="grid grid-cols-3 gap-2"><Stat k="Classes" v={String(classes?.length ?? "?")} /><Stat k="Exams" v={String(exams?.length ?? "?")} /><Stat k="Books" v={String(books?.length ?? "?")} /></div>

      <h2 className="font-bold mt-6 mb-2">Classes</h2>{none(classes)}
      <div className="divide-y divide-border">{(classes || []).map((c) => <div key={c.id} className="py-2 text-sm"><p className="font-semibold truncate">{c.title}</p><p className="text-xs text-foreground/55">{c.teacherName} · {c.fee > 0 ? inr(c.fee) : "Free"} · {c.active === false ? "closed" : "open"}</p>
        <div className="flex gap-3 text-xs mt-1"><button onClick={() => act(() => updateDoc(doc(db, "classes", c.id), { active: c.active === false }))} className="underline">{c.active === false ? "Open" : "Close"}</button><button onClick={() => confirm("Delete this class?") && act(() => deleteDoc(doc(db, "classes", c.id)))} className="underline text-red-500">Delete</button></div></div>)}</div>

      <h2 className="font-bold mt-6 mb-2">Exams</h2>{none(exams)}
      <div className="divide-y divide-border">{(exams || []).map((e) => <div key={e.id} className="py-2 text-sm"><p className="font-semibold truncate">{e.title}</p><p className="text-xs text-foreground/55">{e.teacherName} · {e.qCount || 0} questions · {e.status} · results {e.resultsLive ? "live" : "hidden"}</p>
        <div className="flex gap-3 text-xs mt-1"><button onClick={() => go(`/exam/${e.id}`)} className="underline">Open</button><button onClick={() => act(() => updateDoc(doc(db, "exams", e.id), { resultsLive: !e.resultsLive }))} className="underline">{e.resultsLive ? "Hide results" : "Show results"}</button><button onClick={() => confirm("Delete this exam?") && act(() => deleteDoc(doc(db, "exams", e.id)))} className="underline text-red-500">Delete</button></div></div>)}</div>

      <h2 className="font-bold mt-6 mb-2">Digital books</h2>{none(books)}
      <div className="divide-y divide-border">{(books || []).map((b) => <div key={b.id} className="flex items-center gap-2 py-2 text-sm"><div className="flex-1 min-w-0"><p className="font-semibold truncate">{b.title}</p><p className="text-xs text-foreground/55">{b.author} · {b.price > 0 ? inr(b.price) : "Free"}</p></div><button onClick={() => confirm("Delete this book?") && act(() => deleteDoc(doc(db, "books", b.id)))} className="text-xs underline text-red-500">Delete</button></div>)}</div>
    </>
  );
}

/** Admin: books that readers have reported. Remove the book, or dismiss the reports. */
export function BookReports() {
  const [list, setList] = useState<BookReport[] | null>(null), [open, setOpen] = useState("");
  const [, go] = useLocation();
  const load = () => listBookReports().then(setList).catch(() => setList(null));
  useEffect(() => { load(); }, []);
  const groups = useMemo(() => { const m = new Map<string, BookReport[]>(); (list || []).forEach((r) => m.set(r.bookId, [...(m.get(r.bookId) || []), r])); return [...m.entries()].sort((a, b) => b[1].length - a[1].length); }, [list]);
  return (
    <>
      <h2 className="font-bold mt-8 mb-2">Reported books ({groups.length})</h2>
      {list === null && <p className="text-sm text-foreground/50">Could not load. Publish the latest Firestore rules.</p>}
      {list && groups.length === 0 && <p className="text-sm text-foreground/50">No reported books.</p>}
      {groups.map(([id, rs]) => (
        <div key={id} className="rounded-2xl bg-muted p-3 mb-2 text-sm">
          <p className="font-semibold">{rs[0].title} <span className="ml-1 rounded-full bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5">{rs.length} report{rs.length > 1 ? "s" : ""}</span></p>
          <p className="text-xs text-foreground/60 mt-1">{[...new Set(rs.map((r) => r.reason))].join(" · ")}</p>
          {open === id && <div className="mt-2 space-y-1">{rs.map((r) => <p key={r.id} className="text-xs"><b>{r.reporterName}</b>: {r.reason}{r.note ? ` — ${r.note}` : ""}</p>)}</div>}
          <div className="flex gap-3 text-xs mt-2"><button onClick={() => setOpen(open === id ? "" : id)} className="underline">{open === id ? "Hide details" : "Details"}</button><button onClick={() => go("/books")} className="underline">Open books</button><button onClick={async () => { await dismissBookReports(id).catch(() => {}); load(); }} className="underline">Dismiss</button><button onClick={async () => { if (confirm("Remove this book for everyone?")) { await removeReportedBook(id).catch(() => {}); load(); } }} className="underline text-red-500">Remove book</button></div>
        </div>
      ))}
    </>
  );
}
