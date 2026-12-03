import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { useLocal } from "@/lib/local";
import { scheduleNote, cancelNote } from "@/lib/notify";
import { createEvent, deleteEvent, isScholar, myEvents, upcomingEvents, type EventItem } from "@/lib/events";

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const hashId = (s: string) => 9600 + (s.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7) % 9000);

/** Live online sessions and masjid events. New ones are checked by the admin before they show. */
export default function Events() {
  const { user } = useAuth();
  const [list, setList] = useState<EventItem[] | null>(null), [mine, setMine] = useState<EventItem[]>([]), [scholar, setScholar] = useState(false);
  const [tab, setTab] = useState<"soon" | "add">("soon"), [rem, setRem] = useLocal<string[]>("li_event_rem", []), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ kind: "masjid" as "live" | "masjid", title: "", desc: "", date: "", time: "", mins: "90", place: "", link: "" });
  const load = () => { upcomingEvents().then(setList).catch(() => setList([])); if (user) myEvents(user.uid).then(setMine).catch(() => {}); };
  useEffect(() => { load(); if (user) isScholar(user.uid).then(setScholar); }, [user?.uid]);
  const now = Date.now();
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
    if (f.kind === "live" && !/^https:\/\//i.test(f.link.trim())) return setMsg("A live session needs a link that starts with https://");
    if (f.kind === "masjid" && f.place.trim().length < 3) return setMsg("Add the masjid name or address.");
    setBusy(true); setMsg("");
    try { await createEvent({ kind: f.kind, title: f.title.trim().slice(0, 100), desc: f.desc.trim().slice(0, 400), startAt: start, endAt: start + Math.max(15, parseInt(f.mins) || 90) * 60000, place: f.place.trim().slice(0, 120), link: f.link.trim().slice(0, 300), hostId: user.uid, hostName: user.displayName || "Host", status: scholar ? "approved" : "pending" }); setMsg(scholar ? "Published." : "Sent. It appears after the admin checks it."); setF({ ...f, title: "", desc: "", place: "", link: "" }); load(); setTab("soon"); }
    catch { setMsg("Could not save. Try again."); }
    setBusy(false);
  };
  const Item = ({ e, own }: { e: EventItem; own?: boolean }) => { const live = e.startAt <= now && now <= e.endAt; return (
    <Card className={live ? "border-emerald-400/60" : ""}>
      <div className="flex items-start gap-2"><span className="text-2xl">{e.kind === "live" ? "🎙️" : "🕌"}</span><div className="flex-1 min-w-0"><p className="font-bold">{e.title}</p><p className="text-xs text-white/55">{fmt(e.startAt)} · by {e.hostName}</p></div>{live && <span className="rounded-full bg-emerald-400 text-black text-xs font-bold px-2 py-0.5">LIVE</span>}{own && <span className="text-xs text-white/45">{e.status}</span>}</div>
      {e.place && <p className="text-sm mt-2">📍 {e.place}</p>}{e.desc && <p className="text-sm text-white/75 mt-1 whitespace-pre-wrap">{e.desc}</p>}
      <div className="flex gap-2 mt-3 flex-wrap">
        {e.link && <a href={e.link} target="_blank" rel="noreferrer" className="rounded-full px-4 py-1.5 text-sm font-bold text-black" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{live ? "Join now" : "Open link"}</a>}
        {e.place && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}`} target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-4 py-1.5 text-sm">Map</a>}
        {!own && e.endAt > now && <button onClick={() => remind(e)} className={`rounded-full px-4 py-1.5 text-sm ${rem.includes(e.id) ? "bg-emerald-400 text-black font-semibold" : "bg-white/10"}`}>{rem.includes(e.id) ? "🔔 On" : "🔕 Remind me"}</button>}
        {(own || user?.uid === e.hostId) && <button onClick={async () => { if (confirm("Delete this event?")) { await deleteEvent(e.id).catch(() => {}); load(); } }} className="text-xs text-white/40 underline px-2">Delete</button>}
      </div></Card>); };
  return (
    <Shell title="Events and live sessions">
      <Hero><p className="text-2xl font-bold">What is on near you</p><p className="text-sm text-white/70 mt-1">Masjid programmes, lectures and live online sessions. Live sessions open the host's own link (Zoom, Meet, YouTube and so on).</p></Hero>
      <div className="flex gap-2 mb-3">{([["soon", "Upcoming"], ["add", "+ Add an event"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full py-2 text-sm ${tab === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      {tab === "soon" && <>{list === null && <p className="text-white/60">Loading…</p>}{list?.length === 0 && <p className="text-white/60 text-center py-6">No events yet.</p>}{list?.map((e) => <Item key={e.id} e={e} />)}
        {mine.some((m) => m.status === "pending") && <><p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-4 px-1">Waiting for approval</p>{mine.filter((m) => m.status === "pending").map((e) => <Item key={e.id} e={e} own />)}</>}</>}
      {tab === "add" && <Card>
        <div className="flex gap-2 mb-2">{([["masjid", "🕌 At a masjid"], ["live", "🎙️ Live online"]] as const).map(([k, l]) => <button key={k} onClick={() => setF({ ...f, kind: k })} className={`flex-1 rounded-full py-2 text-sm ${f.kind === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
        <div className="space-y-2"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title (e.g. Friday night lecture)" className={inputCls} /><textarea value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} rows={3} placeholder="Details (speaker, topic, language…)" className={inputCls} />
          <div className="flex gap-2"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inputCls} /><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className={inputCls} /></div>
          <input value={f.mins} inputMode="numeric" onChange={(e) => setF({ ...f, mins: e.target.value.replace(/\D/g, "") })} placeholder="Length in minutes" className={inputCls} />
          {f.kind === "masjid" ? <input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} placeholder="Masjid name and address" className={inputCls} /> : <input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="Join link (https://…)" className={inputCls} />}
          <Btn disabled={busy} onClick={submit} className="w-full">{busy ? "Sending…" : scholar ? "Publish" : "Send for approval"}</Btn></div></Card>}
    </Shell>
  );
}
