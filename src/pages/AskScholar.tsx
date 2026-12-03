import { useEffect, useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { answerQuestion, askQuestion, deleteQuestion, myQuestions, openQuestions, publicAnswers, type Question } from "@/lib/scholar";
import { isScholar } from "@/lib/events";

/** Send a question to be answered by a scholar. Public answers help everyone. */
export default function AskScholar() {
  const { user } = useAuth();
  const [text, setText] = useState(""), [pub, setPub] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const [mine, setMine] = useState<Question[]>([]), [feed, setFeed] = useState<Question[]>([]);
  const [sch, setSch] = useState(false), [open, setOpen] = useState<Question[]>([]), [ans, setAns] = useState<Record<string, string>>({});
  useEffect(() => { if (user) isScholar(user.uid).then((v) => { setSch(v); if (v) openQuestions().then(setOpen).catch(() => {}); }); }, [user?.uid]);
  const reply = async (q: Question) => { const a = (ans[q.id] || "").trim(); if (a.length < 3 || !user) return; await answerQuestion(q.id, a, (user.displayName || "Scholar") + " (scholar)").catch(() => {}); openQuestions().then(setOpen).catch(() => {}); load(); };
  const load = () => { if (user) myQuestions(user.uid).then(setMine).catch(() => {}); publicAnswers().then(setFeed).catch(() => {}); };
  useEffect(load, [user?.uid]);
  const send = async () => {
    if (!user) return setMsg("Please sign in first.");
    if (text.trim().length < 10) return setMsg("Write your question in a little more detail.");
    setBusy(true); setMsg("");
    try { await askQuestion({ askerId: user.uid, askerName: pub ? user.displayName || "User" : "Anonymous", text: text.trim().slice(0, 800), isPublic: pub }); setText(""); setMsg("Your question was sent. You will see the answer here."); load(); }
    catch (e: any) { setMsg(e?.message?.startsWith("Please") || e?.message?.startsWith("You are") ? e.message : "Could not send. Try again."); }
    setBusy(false);
  };
  const QA = ({ q, own }: { q: Question; own?: boolean }) => (
    <Card><p className="text-xs text-white/50">{q.askerName} · {new Date(q.createdAt).toLocaleDateString()}{own && !q.isPublic ? " · private" : ""}</p><p className="font-semibold mt-1">{q.text}</p>
      {q.status === "answered" ? <div className="mt-2 rounded-xl bg-emerald-400/10 border border-emerald-400/25 p-3"><p className="text-sm whitespace-pre-wrap">{q.answer}</p><p className="text-xs text-emerald-300/80 mt-1">— {q.answeredBy || "Scholar"}</p></div> : <p className="text-xs text-amber-300 mt-2">Waiting for an answer</p>}
      {own && <button onClick={async () => { if (confirm("Delete this question?")) { await deleteQuestion(q.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline mt-2">Delete</button>}</Card>);
  return (
    <Shell title="Ask a scholar">
      <Hero><p className="text-2xl font-bold">Ask your question</p><p className="text-sm text-white/70 mt-1">A person answers, not a machine. It can take a few days. For a quick answer with sources, try the <Link href="/ai-tutor" className="underline">AI tutor</Link>. For urgent or personal matters, please also ask a local scholar.</p></Hero>
      <Card><textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={800} placeholder="Type your question…" className={inputCls} />
        <label className="flex items-center gap-2 mt-2 text-sm"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> Share the question and answer publicly with my name</label>
        <p className="text-xs text-white/45 mt-1">Otherwise only you see the answer, and your name stays hidden from others.</p>
        <Btn disabled={busy} onClick={send} className="w-full mt-3">{busy ? "Sending…" : "Send question"}</Btn>{msg && <p className="text-sm text-white/75 mt-2">{msg}</p>}</Card>
      {sch && <><p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold mb-2 px-1">🎓 Questions waiting for you ({open.length})</p>{open.filter((q) => q.askerId !== user?.uid).map((q) => <Card key={q.id}><p className="font-semibold">{q.text}</p><textarea value={ans[q.id] || ""} onChange={(e) => setAns({ ...ans, [q.id]: e.target.value })} rows={3} placeholder="Write your answer with references…" className={inputCls + " mt-2"} /><Btn onClick={() => reply(q)} className="mt-2">Send answer</Btn></Card>)}</>}
      {mine.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">My questions</p>{mine.map((q) => <QA key={q.id} q={q} own />)}</>}
      {feed.length > 0 && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-4 px-1">Answered for everyone</p>{feed.map((q) => <QA key={q.id} q={q} />)}</>}
    </Shell>
  );
}
