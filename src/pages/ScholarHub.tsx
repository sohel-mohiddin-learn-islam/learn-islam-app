import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import BookingsPanel from "@/components/BookingsPanel";
import { useAuth } from "@/contexts/AuthContext";
import { hostEvents, isScholar, type EventItem } from "@/lib/events";
import { classSessions, teacherClasses, type SClass } from "@/lib/school";
import { shareContent } from "@/lib/share";
import { shareImage } from "@/lib/shareCard";
import {
  TEMPLATES, THEMES, attendanceCsv, classLink, deleteRoomMsg, drawPoster, getBookingProfile, hubStats, saveBookingProfile, scholarLink, scholarOfMonth,
  sendBlob, sendRoom, sessionLink, watchRoom, type BookingProfile, type HubStats, type Monthly, type RoomMsg,
} from "@/lib/scholarHub";

const TABS = [["dash", "📊 Dashboard"], ["tools", "🧰 Tools"], ["room", "💬 Community"], ["book", "📅 Bookings"]] as const;
type Tab = (typeof TABS)[number][0];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ScholarHub() {
  const { user } = useAuth();
  const [ok, setOk] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>(() => { const t = new URLSearchParams(location.search).get("tab"); return (TABS.find((x) => x[0] === t)?.[0] || "dash") as Tab; });
  useEffect(() => { if (user) isScholar(user.uid).then(setOk); }, [user?.uid]);
  if (!user) return <Shell title="Scholar Hub"><p>Please sign in.</p></Shell>;
  if (ok === null) return <Shell title="Scholar Hub"><p className="text-white/60">Loading…</p></Shell>;
  if (!ok) return <Shell title="Scholar Hub"><Card><p className="font-semibold">The Scholar Hub is for Learn Islam scholars.</p><p className="text-sm text-white/60 mt-1">If you were invited, accept the invitation in Settings → Scholar invitation first.</p></Card></Shell>;
  return (
    <Shell title="Scholar Hub">
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{l}</button>)}
      </div>
      {tab === "dash" && <Dashboard uid={user.uid} />}
      {tab === "tools" && <Tools uid={user.uid} name={user.displayName || "Scholar"} />}
      {tab === "room" && <Room uid={user.uid} name={user.displayName || "Scholar"} />}
      {tab === "book" && <BookTab uid={user.uid} name={user.displayName || "Scholar"} />}
    </Shell>
  );
}

/* ---------------- dashboard ---------------- */
function Stat({ icon, v, l, to }: { icon: string; v: string | number; l: string; to?: string }) {
  const inner = <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3"><p className="text-xl">{icon}</p><p className="text-2xl font-bold mt-1">{v}</p><p className="text-xs text-white/55">{l}</p></div>;
  return to ? <Link href={to}>{inner}</Link> : inner;
}
function Dashboard({ uid }: { uid: string }) {
  const [s, setS] = useState<HubStats | null>(null), [m, setM] = useState<Monthly | null>(null);
  useEffect(() => { hubStats(uid).then(setS); scholarOfMonth().then(setM); }, [uid]);
  if (!s) return <p className="text-white/60">Loading your numbers…</p>;
  return (
    <>
      {m && <Card className="!border-amber-400/40"><p className="text-sm">🏆 <b>Scholar of the month:</b> {m.name}{m.uid === uid ? " — that is you, JazakAllah khair!" : ""}</p></Card>}
      <Hero>
        <p className="text-xs uppercase tracking-wider text-white/60">Available balance</p>
        <p className="text-4xl font-bold mt-1">₹{s.balance}</p>
        <p className="text-sm text-white/65 mt-1">This week ₹{s.week} · last 30 days ₹{s.month} · all time ₹{s.total}</p>
        <Link href="/earnings" className="inline-block mt-3 rounded-full bg-white/15 text-sm font-semibold px-4 py-1.5">Withdraw / see details →</Link>
      </Hero>
      {s.pending > 0 && <Link href="/scholar-hub?tab=book"><Card className="!border-amber-400/40"><p className="font-semibold">📅 {s.pending} booking request{s.pending === 1 ? "" : "s"} waiting for you</p></Card></Link>}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <Stat icon="👥" v={s.followers ?? "—"} l="Followers" />
        <Stat icon="🎓" v={s.students} l="Students in your classes" to="/school" />
        <Stat icon="🏫" v={s.classes} l="Classes" to="/school" />
        <Stat icon="🔴" v={s.upcoming} l="Upcoming sessions" to="/events" />
        <Stat icon="✅" v={s.sessionsDone} l="Sessions finished" />
        <Stat icon="⭐" v={s.ratings ? s.rating : "—"} l={s.ratings ? `Rating from ${s.ratings}` : "No ratings yet"} />
      </div>
      <p className="text-xs text-white/50 px-1">Tips: a regular weekly class, a good photo and short bio, and answering questions in Ask a Scholar help students find you.</p>
    </>
  );
}

/* ---------------- tools ---------------- */
function Tools({ uid, name }: { uid: string; name: string }) {
  const [ev, setEv] = useState<EventItem[]>([]), [cls, setCls] = useState<SClass[]>([]);
  const [src, setSrc] = useState("profile"), [theme, setTheme] = useState(0), [img, setImg] = useState(""), [blob, setBlob] = useState<Blob | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState("");
  const [cid, setCid] = useState(""), [sess, setSess] = useState<EventItem[]>([]), [openT, setOpenT] = useState(-1);
  useEffect(() => { hostEvents(uid).then((l) => setEv(l.filter((e) => e.endAt >= Date.now()).sort((a, b) => a.startAt - b.startAt))).catch(() => {}); teacherClasses(uid).then((l) => setCls(l.filter((c) => c.active !== false))).catch(() => {}); }, [uid]);
  useEffect(() => { if (cid) classSessions(cid).then((l) => setSess(l.sort((a, b) => b.startAt - a.startAt))).catch(() => setSess([])); else setSess([]); }, [cid]);
  const when = (t: number) => new Date(t).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const target = () => {
    const [k, id] = src.split(":");
    if (k === "e") { const e = ev.find((x) => x.id === id); if (e) return { p: { kicker: e.kind === "live" ? "Live online session" : "Masjid event", title: e.title, who: name, when: when(e.startAt), line: (e.price || 0) > 0 ? `₹${e.price}` : "Free for everyone", url: sessionLink(e.id), theme }, text: `${e.title} with ${name} · ${when(e.startAt)}\n${sessionLink(e.id)}` }; }
    if (k === "c") { const c = cls.find((x) => x.id === id); if (c) return { p: { kicker: "Islamic School class", title: c.title, who: name, when: c.schedule || "Join anytime", line: c.fee > 0 ? `Fee ₹${c.fee}` : "Free class", url: classLink(c.id), theme }, text: `${c.title} with ${name}\n${c.schedule || ""}\nJoin on Learn Islam: ${classLink(c.id)}` }; }
    return { p: { kicker: "Learn Islam scholar", title: name, who: "Classes, live sessions and answers", when: "Follow me on the Learn Islam app", line: "", url: scholarLink(uid), theme }, text: `Follow ${name} on Learn Islam for classes and live sessions: ${scholarLink(uid)}` };
  };
  const make = async () => { setBusy("p"); setMsg(""); try { const b = await drawPoster(target().p); setBlob(b); setImg((o) => { if (o) URL.revokeObjectURL(o); return URL.createObjectURL(b); }); } catch { setMsg("Could not draw the poster."); } setBusy(""); };
  const sheet = async (e: EventItem) => {
    setBusy(e.id); setMsg("");
    try { const r = await attendanceCsv(cid, e.id); const m = await sendBlob(new Blob([r.csv], { type: "text/csv" }), `attendance-${e.startAt ? new Date(e.startAt).toISOString().slice(0, 10) : "session"}.csv`, `${e.title}: ${r.present} of ${r.total} present`); setMsg(m || `Sheet ready: ${r.present} of ${r.total} present.`); }
    catch { setMsg("Could not make the sheet."); }
    setBusy("");
  };
  return (
    <>
      <Card>
        <p className="font-semibold">🖼 Poster maker</p>
        <p className="text-xs text-white/55 mb-2">A picture with a QR code. Post it on WhatsApp, Instagram or the masjid board.</p>
        <select value={src} onChange={(e) => setSrc(e.target.value)} className={inputCls + " mb-2"}>
          <option value="profile">About me (follow me)</option>
          {ev.map((e) => <option key={e.id} value={"e:" + e.id}>Session: {e.title}</option>)}
          {cls.map((c) => <option key={c.id} value={"c:" + c.id} >Class: {c.title}</option>)}
        </select>
        <div className="flex gap-2 mb-2">{THEMES.slice(0, 6).map((t, i) => <button key={i} onClick={() => setTheme(i)} aria-label={"Style " + (i + 1)} className={`w-9 h-9 rounded-full border-2 ${theme === i ? "border-white" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />)}</div>
        <Btn disabled={!!busy} onClick={make} className="w-full">{busy === "p" ? "Drawing…" : "Make poster"}</Btn>
        {img && <img loading="lazy" decoding="async" src={img} alt="Poster" className="w-full rounded-xl mt-3" />}
        {img && blob && <div className="grid grid-cols-2 gap-2 mt-2">
          <Btn onClick={async () => { const r = await shareImage(blob, target().text); setMsg(r === "failed" ? "Could not share the poster." : ""); }}>🖼 Share / save</Btn>
          <button onClick={async () => { const r = await shareContent({ title: name, text: target().text }); setMsg(r === "copied" ? "Message copied." : r === "failed" ? "Could not share." : ""); }} className="rounded-2xl bg-white/10 font-semibold py-3">💬 Share message</button>
        </div>}
      </Card>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      <Card>
        <p className="font-semibold">📋 Attendance sheet</p>
        <p className="text-xs text-white/55 mb-2">Download who was present and for how many minutes, as a spreadsheet file.</p>
        <select value={cid} onChange={(e) => setCid(e.target.value)} className={inputCls + " mb-2"}><option value="">Choose a class</option>{cls.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        {cid && sess.length === 0 && <p className="text-sm text-white/55">No sessions in this class yet.</p>}
        {sess.slice(0, 10).map((e) => <button key={e.id} disabled={!!busy} onClick={() => sheet(e)} className="w-full flex items-center gap-2 text-left rounded-xl bg-white/10 px-3 py-2.5 mb-1.5 text-sm"><span className="flex-1 truncate">{e.title}</span><span className="text-xs text-white/55">{new Date(e.startAt).toLocaleDateString()}</span><span>{busy === e.id ? "…" : "⬇️"}</span></button>)}
      </Card>
      <p className="font-semibold mt-3 mb-1 px-1">📝 Ready-made outlines</p>
      {TEMPLATES.map((t, i) => (
        <Card key={t.title}>
          <button onClick={() => setOpenT(openT === i ? -1 : i)} className="w-full text-left font-semibold">{t.icon} {t.title}</button>
          {openT === i && <>
            <p className="text-sm text-white/80 mt-2 whitespace-pre-wrap">{t.body}</p>
            <button onClick={async () => { const r = await shareContent({ title: t.title, text: t.body }); setMsg(r === "copied" ? "Copied." : ""); }} className="mt-2 rounded-xl bg-white/10 text-sm px-3 py-1.5">📋 Copy / share</button>
          </>}
        </Card>
      ))}
    </>
  );
}

/* ---------------- community ---------------- */
function Room({ uid, name }: { uid: string; name: string }) {
  const [msgs, setMsgs] = useState<RoomMsg[]>([]), [t, setT] = useState(""), [q, setQ] = useState(false), [err, setErr] = useState(""), [m, setM] = useState<Monthly | null>(null);
  const end = useRef<HTMLDivElement>(null), last = useRef(0);
  useEffect(() => { scholarOfMonth().then(setM); return watchRoom(setMsgs, () => setErr("Could not load the chat. Check your internet.")); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const send = async () => {
    const x = t.trim(); if (!x) return;
    if (Date.now() - last.current < 2000) return;
    last.current = Date.now(); setErr("");
    try { await sendRoom({ uid, name }, (q ? "❓ " : "") + x); setT(""); setQ(false); } catch { setErr("Could not send. Please try again."); }
  };
  return (
    <>
      {m && <Card className="!border-amber-400/40"><p className="text-sm">🏆 <b>Scholar of the month:</b> {m.name}. Send them a dua!</p></Card>}
      <p className="text-xs text-white/50 mb-2 px-1">Only Learn Islam scholars can read and write here. Ask each other, share ideas, support one another. Keep it respectful.</p>
      <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3 h-[48vh] overflow-y-auto space-y-2 mb-2">
        {msgs.length === 0 && <p className="text-sm text-white/50">No messages yet. Say salam to your fellow scholars 👋</p>}
        {msgs.map((x) => (
          <div key={x.id} className={`flex ${x.from === uid ? "justify-end" : ""}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${x.from === uid ? "bg-emerald-400/20" : "bg-white/10"}`}>
              {x.from !== uid && <p className="text-[11px] text-emerald-300 font-semibold">{x.name}</p>}
              <p className="whitespace-pre-wrap break-words">{x.text}</p>
              <p className="text-[10px] text-white/40 mt-0.5">{new Date(x.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{x.from === uid && <button onClick={() => deleteRoomMsg(x.id).catch(() => {})} className="ml-2 underline">delete</button>}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      {err && <p className="text-amber-300 text-sm mb-1">{err}</p>}
      <label className="flex items-center gap-2 text-xs text-white/60 mb-1"><input type="checkbox" checked={q} onChange={(e) => setQ(e.target.checked)} /> Mark as a question ❓</label>
      <div className="flex gap-2"><input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} maxLength={600} placeholder="Write to scholars…" className={inputCls} /><button onClick={send} className="shrink-0 rounded-xl bg-emerald-400 text-black font-bold px-4">Send</button></div>
    </>
  );
}

/* ---------------- bookings ---------------- */
function BookTab({ uid, name }: { uid: string; name: string }) {
  const [p, setP] = useState<BookingProfile>({ uid, name, on: false, mins: 30, note: "", tz: 0, slots: [] });
  const [day, setDay] = useState(1), [time, setTime] = useState("18:00"), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [k, setK] = useState(0);
  useEffect(() => { getBookingProfile(uid).then((x) => { if (x) setP({ ...x, name }); }); }, [uid]);
  const save = async (n: BookingProfile) => { setP(n); setBusy(true); setMsg(""); try { await saveBookingProfile({ ...n, name }); setMsg("Saved ✓"); } catch { setMsg("Could not save. Try again."); } setBusy(false); };
  const add = () => { if (!/^\d{2}:\d{2}$/.test(time) || p.slots.some((s) => s.d === day && s.t === time)) return; save({ ...p, slots: [...p.slots, { d: day, t: time }].sort((a, b) => a.d - b.d || a.t.localeCompare(b.t)) }); };
  return (
    <>
      <Card>
        <label className="flex items-center gap-3"><input type="checkbox" checked={p.on} onChange={(e) => save({ ...p, on: e.target.checked })} className="w-5 h-5" /><span className="flex-1"><b>Accept free 1-to-1 bookings</b><br /><span className="text-xs text-white/55">Students will see a “Book a 1-to-1” button on your profile.</span></span></label>
        <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mt-3 mb-1">Length of each meeting</p>
        <div className="flex gap-2 mb-3">{[15, 30, 45, 60].map((m) => <button key={m} onClick={() => save({ ...p, mins: m })} className={`flex-1 rounded-xl py-2 text-sm ${p.mins === m ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{m} min</button>)}</div>
        <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-1">Weekly free times (your phone's clock)</p>
        <div className="flex gap-2 mb-2">
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={inputCls + " !w-24"}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />
          <button onClick={add} className="shrink-0 rounded-xl bg-emerald-400 text-black font-bold px-4">+</button>
        </div>
        <div className="flex flex-wrap gap-2 mb-3">{p.slots.map((s) => <span key={s.d + s.t} className="bg-white/10 rounded-full pl-3 pr-1 py-1 text-sm flex items-center gap-1">{DAYS[s.d]} {s.t}<button onClick={() => save({ ...p, slots: p.slots.filter((x) => x !== s) })} className="w-5 h-5 text-white/60" aria-label="Remove">✕</button></span>)}{p.slots.length === 0 && <p className="text-sm text-white/50">No times yet.</p>}</div>
        <textarea value={p.note} onChange={(e) => setP({ ...p, note: e.target.value })} onBlur={() => save(p)} rows={2} maxLength={300} placeholder="What can students talk to you about? (shown to them)" className={inputCls} />
        {msg && <p className="text-xs text-emerald-300 mt-2">{busy ? "Saving…" : msg}</p>}
      </Card>
      <p className="font-semibold mt-3 mb-2 px-1">Requests from students</p>
      <BookingsPanel key={k} uid={uid} role="scholar" onChange={() => setK((x) => x + 1)} />
      <p className="text-xs text-white/45 mt-3 px-1">You confirm each request with your own meeting link (Google Meet, Zoom or WhatsApp call). Bookings are free; Learn Islam does not take any payment for them.</p>
    </>
  );
}
