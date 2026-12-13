import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { useLocal } from "@/lib/local";
import { scheduleNote, cancelNote } from "@/lib/notify";
import { SCHOLAR_SHARE, checkPendingTicket, getPendingTicket, myTickets, startTicket } from "@/lib/tickets";
import { getPrivateMedia, isGated, answerInSession, askInSession, createEvent, notifyFollowers, deleteEvent, deleteQA, getQA, isScholar, myEvents, pastEvents, setRecording, upcomingEvents, type EventItem, type QA } from "@/lib/events";

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
/** Questions from the audience, each with the host's answer shown clearly underneath. */
export function QABox({ e, past }: { e: EventItem; past: boolean }) {
  const { user } = useAuth();
  const [list, setList] = useState<QA[] | null>(null), [text, setText] = useState(""), [ans, setAns] = useState<Record<string, string>>({}), [err, setErr] = useState("");
  const load = () => getQA(e.id).then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, [e.id]);
  const host = user?.uid === e.hostId;
  const ask = async () => { if (!user || text.trim().length < 3) return; setErr(""); try { await askInSession(e.id, user.uid, user.displayName || "User", text); setText(""); load(); } catch (x: any) { setErr(x?.message?.startsWith("Please") || x?.message?.startsWith("You are") ? x.message : "Could not send."); } };
  const reply = async (q: QA) => { const a = (ans[q.id] || "").trim(); if (a.length < 2 || !user) return; await answerInSession(e.id, q.id, a, e.hostName).catch(() => {}); setAns({ ...ans, [q.id]: "" }); load(); };
  const answered = (list || []).filter((q) => q.answer), waiting = (list || []).filter((q) => !q.answer);
  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <p className="text-sm font-semibold mb-2">Questions and answers</p>
      {list === null && <p className="text-xs text-white/50">Loading…</p>}
      {answered.map((q) => <div key={q.id} className="mb-3"><p className="text-sm"><span className="text-white/50">Q · {q.name}:</span> {q.text}</p><div className="rounded-xl bg-emerald-400/10 border border-emerald-400/30 px-3 py-2 mt-1"><p className="text-xs font-bold text-emerald-300">✔ Answer by {q.answeredBy || e.hostName}</p><p className="text-sm whitespace-pre-wrap mt-0.5">{q.answer}</p></div></div>)}
      {waiting.map((q) => <div key={q.id} className="mb-3"><p className="text-sm"><span className="text-white/50">Q · {q.name}:</span> {q.text}</p>{host ? <div className="mt-1"><textarea value={ans[q.id] || ""} onChange={(x) => setAns({ ...ans, [q.id]: x.target.value })} rows={2} placeholder="Write a clear answer with the reference…" className={inputCls} /><button onClick={() => reply(q)} className="mt-1 rounded-full bg-white text-black text-sm font-semibold px-4 py-1.5">Send answer</button></div> : <p className="text-xs text-amber-200/80 mt-0.5">Waiting for the scholar to answer</p>}{(host || q.uid === user?.uid) && <button onClick={async () => { await deleteQA(e.id, q.id).catch(() => {}); load(); }} className="text-xs text-white/35 underline mt-1">Delete</button>}</div>)}
      {list?.length === 0 && <p className="text-xs text-white/50 mb-2">No questions yet.</p>}
      {!past && user && <div className="flex gap-2"><input value={text} onChange={(x) => setText(x.target.value)} maxLength={300} placeholder="Ask a question for the scholar" className={inputCls} /><button onClick={ask} className="rounded-xl bg-white/10 px-4">Ask</button></div>}
      {err && <p className="text-xs text-amber-200 mt-1">{err}</p>}
    </div>
  );
}
const hashId = (s: string) => 9600 + (s.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7) % 9000);

/** Live online sessions and masjid events. New ones are checked by the admin before they show. */
export default function Events() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [list, setList] = useState<EventItem[] | null>(null), [mine, setMine] = useState<EventItem[]>([]), [scholar, setScholar] = useState(false);
  const [past, setPast] = useState<EventItem[] | null>(null), [tab, setTab] = useState<"live" | "soon" | "past" | "add">("soon"), [rem, setRem] = useLocal<string[]>("li_event_rem", []), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ kind: "masjid" as "live" | "masjid", title: "", desc: "", date: "", time: "", mins: "90", place: "", link: "", price: "" });
  const [tix, setTix] = useState<string[]>([]), [media, setMedia] = useState<Record<string, { link?: string; recordingUrl?: string } | null>>({}), [paying, setPaying] = useState("");
  const load = () => { upcomingEvents().then(setList).catch(() => setList([])); if (user) myEvents(user.uid).then(setMine).catch(() => {}); };
  useEffect(() => { if (tab === "past" && past === null) pastEvents().then(setPast).catch(() => setPast([])); }, [tab]);
  useEffect(() => { load(); if (user) isScholar(user.uid).then(setScholar); }, [user?.uid]);
  const now = Date.now();
  const loadTix = () => { if (user) myTickets(user.uid).then((t) => setTix(t.map((x) => x.targetId))).catch(() => {}); };
  useEffect(() => { loadTix(); }, [user?.uid]);
  // Coming back from the payment page: confirm the ticket automatically.
  useEffect(() => { if (!user || !getPendingTicket()) return; let n = 0; const t = setInterval(async () => { n++; const r = await checkPendingTicket().catch(() => "wait" as const); if (r === "paid") { clearInterval(t); setMsg("Payment received. Your ticket is ready."); loadTix(); } else if (r === "failed" || r === "none" || n > 60) { clearInterval(t); if (r === "failed") setMsg("Payment was not completed."); } }, 4000); return () => clearInterval(t); }, [user?.uid]);
  // Link and recording of paid sessions come from a private document, only for people who may see it.
  useEffect(() => { const all = [...(list || []), ...(past || []), ...mine]; all.forEach((e) => { if (isGated(e) && !(e.id in media) && user && (user.uid === e.hostId || tix.includes(e.id))) { setMedia((m) => ({ ...m, [e.id]: null })); getPrivateMedia(e.id).then((x) => setMedia((m) => ({ ...m, [e.id]: x }))); } }); }, [list, past, mine, tix, user?.uid]);
  const buy = async (e: EventItem) => { if (!user) return setMsg("Please sign in."); setPaying(e.id); setMsg(""); try { await startTicket(user, "event", e.id, e.title, e.price || 0); setMsg("Complete the payment in the browser, then come back here. The ticket unlocks by itself."); } catch (x: any) { setMsg(x?.message || "Could not start the payment."); } setPaying(""); };
  const remind = async (e: EventItem) => {
    const id = hashId(e.id);
    if (rem.includes(e.id)) { cancelNote(id); setRem(rem.filter((x) => x !== e.id)); return; }
    const at = new Date(e.startAt - 30 * 60000); if (at.getTime() < Date.now()) return setMsg("This event is about to start.");
    const ok = await scheduleNote(id, e.title + " 🕌", `Starts in 30 minutes${e.place ? " at " + e.place : ""}.`, at);
    if (ok) setRem([...rem, e.id]); else setMsg("Could not set the reminder. Allow notifications in the app.");
  };
  const submit = async () => {
    if (!user) return setMsg("Please sign in.");
    const start = new Date(`${f.date}T${f.time || "00:00"}`).getTime();
    if (f.title.trim().length < 4 || !f.date || !start || start < Date.now() - 3600000) return setMsg("Add a title and a future date and time.");
    if (f.kind === "live" && f.link.trim() && !/^https:\/\//i.test(f.link.trim())) return setMsg("The link must start with https://");
    if (f.kind === "masjid" && f.place.trim().length < 3) return setMsg("Add the masjid name or address.");
    setBusy(true); setMsg("");
    try { const ref = await createEvent({ kind: f.kind, title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 400), startAt: start, endAt: start + Math.max(15, parseInt(f.mins) || 90) * 60000, place: f.place.trim().slice(0, 120), link: f.link.trim().slice(0, 300), ...(scholar && parseInt(f.price) > 0 ? { price: Math.min(5000, parseInt(f.price)) } : {}), hostId: user.uid, hostName: user.displayName || "Host", status: scholar ? "approved" : "pending" }); if (scholar) notifyFollowers(user.uid, `${user.displayName || "Scholar"} planned a session`, `${f.title.trim().slice(0, 80)} · ${fmt(start)}`, f.kind === "live" ? `/live/${ref.id}` : "/events"); setMsg(scholar ? "Published." : "Sent. It appears after the admin checks it."); setF({ ...f, title: "", desc: "", place: "", link: "", price: "" }); load(); setTab("soon"); }
    catch { setMsg("Could not save. Try again."); }
    setBusy(false);
  };
  const Item = ({ e, own, old }: { e: EventItem; own?: boolean; old?: boolean }) => { const paid = (e.price || 0) > 0, isHost = user?.uid === e.hostId, locked = paid && !isHost && !tix.includes(e.id), cls = !!e.classId, pm = media[e.id], link = e.link || pm?.link || "", rec = e.recordingUrl || pm?.recordingUrl || ""; const live = (e.startAt <= now && now <= e.endAt) || (!!e.liveNow && now < e.endAt + 3 * 3600000); return (
    <Card className={live ? "border-emerald-400/60" : ""}>
      <div className="flex items-start gap-2"><span className="text-2xl">{e.kind === "live" ? "🎙️" : "🕌"}</span><div className="flex-1 min-w-0"><p className="font-bold">{e.title}</p><p className="text-xs text-white/55">{fmt(e.startAt)} · by {e.hostName}</p></div>{paid ? <span className="rounded-full bg-amber-400 text-black text-xs font-bold px-2 py-0.5">₹{e.price}</span> : e.kind === "live" && <span className="rounded-full bg-white/15 text-xs px-2 py-0.5">Free</span>}{cls && <span className="rounded-full bg-sky-400 text-black text-xs font-bold px-2 py-0.5">🏫 Class</span>}{live && <span className="rounded-full bg-emerald-400 text-black text-xs font-bold px-2 py-0.5">LIVE</span>}{own && <span className="text-xs text-white/45">{e.status}</span>}</div>
      {e.place && <p className="text-sm mt-2">📍 {e.place}</p>}{e.desc && <p className="text-sm text-white/75 mt-1 whitespace-pre-wrap">{e.desc}</p>}
      <div className="flex gap-2 mt-3 flex-wrap">
        {locked && !old && e.endAt > now && <button disabled={paying === e.id} onClick={() => buy(e)} className="rounded-full px-4 py-1.5 text-sm font-bold text-black bg-amber-400">🎟 Buy ticket ₹{e.price}</button>}
        {cls && !isHost && <button onClick={() => go(`/school/class/${e.classId}`)} className="rounded-full px-4 py-1.5 text-sm font-bold text-black bg-sky-400">🏫 Open class</button>}
        {!locked && e.kind === "live" && !old && now >= e.startAt - 30 * 60000 && <button onClick={() => go(`/live/${e.id}`)} className="rounded-full px-4 py-1.5 text-sm font-bold text-white bg-red-500">{user?.uid === e.hostId ? "🔴 Go live" : live || e.liveNow ? "▶ Watch live in the app" : "Open live room"}</button>}
        {link && !old && !locked && <a href={link} target="_blank" rel="noreferrer" className="rounded-full px-4 py-1.5 text-sm font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{live ? "Join now" : "Open link"}</a>}
        {e.place && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}`} target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-4 py-1.5 text-sm">Map</a>}
        {!own && e.endAt > now && <button onClick={() => remind(e)} className={`rounded-full px-4 py-1.5 text-sm ${rem.includes(e.id) ? "bg-emerald-400 text-black font-semibold" : "bg-white/10"}`}>{rem.includes(e.id) ? "🔔 On" : "🔕 Remind me"}</button>}
        {(own || user?.uid === e.hostId) && <button onClick={async () => { if (confirm("Delete this event?")) { await deleteEvent(e.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline px-2">Delete</button>}
      </div>
      {old && locked && <button disabled={paying === e.id} onClick={() => buy(e)} className="mt-3 rounded-full px-4 py-1.5 text-sm font-bold text-black bg-amber-400">🎟 Buy to watch the recording ₹{e.price}</button>}
      {old && rec && !locked && <a href={rec} target="_blank" rel="noreferrer" className="inline-block mt-3 rounded-full px-4 py-1.5 text-sm font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>▶ Watch the recording</a>}
      {old && user?.uid === e.hostId && <button onClick={async () => { const u = prompt("Paste the recording link (https://…)"); if (u && /^https:\/\//i.test(u.trim())) { await setRecording(e.id, u.trim(), isGated(e)).catch(() => {}); setMedia((m) => { const c = { ...m }; delete c[e.id]; return c; }); pastEvents().then(setPast); } }} className="block text-xs underline text-white/50 mt-2">{rec ? "Change recording link" : "Add recording link"}</button>}
      {e.kind === "live" && !own && (e.startAt <= now || old) && <QABox e={e} past={!!old} />}
    </Card>); };
  return (
    <Shell title="Events and live sessions">
      <Hero><p className="text-2xl font-bold">What is on near you</p><p className="text-sm text-white/70 mt-1">Masjid programmes, lectures and live online sessions. Scholars can go live right inside the app. You can watch and ask questions here.</p></Hero>
      <div className="flex gap-2 mb-3">{([["live", "🔴 Live now"], ["soon", "Upcoming"], ["past", "Past"], ["add", "+ Add"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full py-2 text-xs ${tab === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      {tab === "live" && <>{list === null && <p className="text-white/60">Loading…</p>}{list && list.filter((e) => e.startAt <= now).length === 0 && <p className="text-white/60 text-center py-6">Nothing is live right now. See Upcoming.</p>}{list?.filter((e) => e.startAt <= now).map((e) => <Item key={e.id} e={e} />)}</>}
      {tab === "past" && <>{past === null && <p className="text-white/60">Loading…</p>}{past?.length === 0 && <p className="text-white/60 text-center py-6">No past sessions yet.</p>}{past?.map((e) => <Item key={e.id} e={e} old />)}</>}
      {tab === "soon" && <>{list === null && <p className="text-white/60">Loading…</p>}{list?.length === 0 && <p className="text-white/60 text-center py-6">No events yet.</p>}{list?.map((e) => <Item key={e.id} e={e} />)}
        {mine.some((m) => m.status === "pending") && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-4 px-1">Waiting for approval</p>{mine.filter((m) => m.status === "pending").map((e) => <Item key={e.id} e={e} own />)}</>}</>}
      {tab === "add" && <Card>
        <div className="flex gap-2 mb-2">{([["masjid", "🕌 At a masjid"], ["live", "🎙️ Live online"]] as const).map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={`flex-1 rounded-full py-2 text-sm ${f.kind === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
        <div className="space-y-2"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title (e.g. Friday night lecture)" className={inputCls} /><textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="Details (speaker, topic, language…)" className={inputCls} />
          <div className="flex gap-2"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inputCls} /><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={inputCls} /></div>
          <input value={f.mins} inputMode="numeric" onChange={(e) => setF({ ...f, mins: e.target.value.replace(/\D/g, "") })} placeholder="Length in minutes" className={inputCls} />
          {f.kind === "masjid" ? <input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder="Masjid name and address" className={inputCls} /> : <input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="Optional: YouTube live link. Leave empty to stream inside the app" className={inputCls} />}
          {scholar && <div><input value={f.price} inputMode="numeric" onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="Price in ₹ (leave empty for FREE)" className={inputCls} /><p className="text-xs text-white/50 mt-1">{parseInt(f.price) > 0 ? `Viewers pay ₹${Math.min(5000, parseInt(f.price))} for the live session and the recording. You get ${Math.round(SCHOLAR_SHARE * 100)}%.` : "Free for everyone."}</p></div>}
          <Btn disabled={busy} onClick={submit} className="w-full">{busy ? "Sending…" : scholar ? "Publish" : "Send for approval"}</Btn></div></Card>}
    </Shell>
  );
}
