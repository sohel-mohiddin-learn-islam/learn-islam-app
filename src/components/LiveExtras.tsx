import { useEffect, useRef, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { inputCls } from "@/components/Shell";
import { hasContactInfo } from "@/lib/safety";
import { closePoll, createPoll, deleteChat, lowerHand, sendChat, votePoll, type ChatMsg, type Poll } from "@/lib/events";

export type LiveData = { chat: ChatMsg[]; hands: { uid: string; name: string; at: number }[]; poll: Poll | null; votes: Record<string, number> };

/** Live chat, raised hands and the newest poll of a session, updated in real time. */
export function useLiveData(eventId: string, onReact: (emoji: string) => void): LiveData {
  const [chat, setChat] = useState<ChatMsg[]>([]), [hands, setHands] = useState<LiveData["hands"]>([]), [poll, setPoll] = useState<Poll | null>(null), [votes, setVotes] = useState<Record<string, number>>({});
  const start = useRef(Date.now()), cb = useRef(onReact); cb.current = onReact;
  useEffect(() => {
    if (!eventId) return;
    const u1 = onSnapshot(query(collection(db, "events", eventId, "chat"), orderBy("createdAt", "desc"), limit(60)), (s) => {
      s.docChanges().forEach((c) => { if (c.type === "added") { const d = c.doc.data() as any; if (d.kind === "react" && d.createdAt > start.current - 1500) cb.current(d.text); } });
      setChat(s.docs.map((d) => ({ id: d.id, ...d.data() }) as ChatMsg).reverse());
    }, () => {});
    const u2 = onSnapshot(collection(db, "events", eventId, "hands"), (s) => setHands(s.docs.map((d) => d.data() as any).sort((a, b) => a.at - b.at)), () => {});
    const u3 = onSnapshot(query(collection(db, "events", eventId, "polls"), orderBy("createdAt", "desc"), limit(1)), (s) => setPoll(s.empty ? null : ({ id: s.docs[0].id, ...s.docs[0].data() } as Poll)), () => {});
    return () => { u1(); u2(); u3(); };
  }, [eventId]);
  useEffect(() => {
    if (!poll) return setVotes({});
    return onSnapshot(collection(db, "events", eventId, "polls", poll.id, "votes"), (s) => { const m: Record<string, number> = {}; s.docs.forEach((d) => { m[d.id] = (d.data() as any).choice; }); setVotes(m); }, () => {});
  }, [eventId, poll?.id]);
  return { chat, hands, poll, votes };
}

export function ChatTab({ eventId, data, uid, name, host, chatOff }: { eventId: string; data: LiveData; uid: string; name: string; host: boolean; chatOff: boolean }) {
  const [t, setT] = useState(""), [err, setErr] = useState(""), end = useRef<HTMLDivElement>(null);
  const msgs = data.chat.filter((m) => m.kind === "msg");
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length]);
  const send = async () => { if (!t.trim()) return; setErr(""); try { if (!host && hasContactInfo(t)) throw new Error("Please do not share links, phone numbers or payment details in the live chat. It is for your safety."); await sendChat(eventId, uid, name, t); setT(""); } catch (e: any) { setErr(e?.message?.startsWith("Please") || e?.message?.startsWith("You are") ? e.message : "Could not send."); } };
  return (
    <div>
      <div className="max-h-56 overflow-y-auto space-y-1.5 mb-2">
        {msgs.length === 0 && <p className="text-xs text-white/45">No messages yet. Say Salaam.</p>}
        {msgs.map((m) => <div key={m.id} className="text-sm"><span className="font-semibold text-emerald-300">{m.name}</span> <span className="text-white/85">{m.text}</span>{(host || m.uid === uid) && <button onClick={() => deleteChat(eventId, m.id).catch(() => {})} className="ml-2 text-xs text-white/30">✕</button>}</div>)}
        <div ref={end} />
      </div>
      {chatOff && !host ? <p className="text-xs text-amber-200/80">The host has turned chat off.</p> : <div className="flex gap-2"><input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} maxLength={300} placeholder="Write a message" className={inputCls} /><button onClick={send} className="rounded-xl bg-white/10 px-4">Send</button></div>}
      {err && <p className="text-xs text-amber-200 mt-1">{err}</p>}
    </div>
  );
}

export function HandsTab({ eventId, data, host, speakers, names, onGrant, cams = [] }: { eventId: string; data: LiveData; host: boolean; speakers: string[]; names: Record<string, string>; onGrant: (uid: string, allow: boolean, video?: boolean) => void; cams?: string[] }) {
  const handIds = data.hands.map((h) => h.uid), onlyMic = speakers.filter((u) => !handIds.includes(u));
  return (
    <div>
      {data.hands.length === 0 && speakers.length === 0 && <p className="text-xs text-white/45">No raised hands.</p>}
      {data.hands.map((h) => <div key={h.uid} className="flex items-center gap-2 py-1.5 text-sm"><span>{cams.includes(h.uid) ? "🎥" : speakers.includes(h.uid) ? "🎤" : "✋"}</span><span className="flex-1 truncate">{h.name}</span>
        {host && (speakers.includes(h.uid) ? <button onClick={() => onGrant(h.uid, false)} className="text-xs rounded-full bg-red-500/30 px-3 py-1">Take mic back</button> : <><button onClick={() => onGrant(h.uid, true)} className="text-xs rounded-full bg-emerald-400 text-black font-semibold px-3 py-1">🎤 Mic</button><button onClick={() => onGrant(h.uid, true, true)} className="text-xs rounded-full bg-sky-400 text-black font-semibold px-3 py-1">🎥 Camera + mic</button></>)}
        {host && <button onClick={() => lowerHand(eventId, h.uid).catch(() => {})} className="text-xs rounded-full bg-white/10 px-3 py-1">Lower</button>}</div>)}
      {onlyMic.map((u) => <div key={u} className="flex items-center gap-2 py-1.5 text-sm"><span>🎤</span><span className="flex-1 truncate">{names[u] || "Speaker"} <span className="text-white/45 text-xs">{cams.includes(u) ? "on camera" : "on mic"}</span></span>{host && !cams.includes(u) && <button onClick={() => onGrant(u, true, true)} className="text-xs rounded-full bg-sky-400 text-black font-semibold px-3 py-1">🎥 Camera</button>}{host && <button onClick={() => onGrant(u, false)} className="text-xs rounded-full bg-red-500/30 px-3 py-1">Take back</button>}</div>)}
      {host && <p className="text-xs text-white/45 mt-1">Allow a person to speak or use the camera only if you trust them. Everyone in the session will hear and see them (up to 4 students on camera). You can take the mic back at any time.</p>}
    </div>
  );
}

export function PollTab({ eventId, data, uid, host }: { eventId: string; data: LiveData; uid: string; host: boolean }) {
  const [q, setQ] = useState(""), [opts, setOpts] = useState(["", ""]);
  const p = data.poll, counts = p ? p.options.map((_, i) => Object.values(data.votes).filter((v) => v === i).length) : [], total = counts.reduce((a, b) => a + b, 0), mine = data.votes[uid];
  return (
    <div>
      {p ? <div>
        <p className="font-semibold mb-2">{p.q} {!p.open && <span className="text-xs text-white/45">(closed)</span>}</p>
        {p.options.map((o, i) => { const pc = total ? Math.round((counts[i] / total) * 100) : 0; return (
          <button key={i} disabled={!p.open} onClick={() => votePoll(eventId, p.id, uid, i).catch(() => {})} className={`relative block w-full text-left rounded-xl overflow-hidden mb-1.5 px-3 py-2 text-sm border ${mine === i ? "border-emerald-400" : "border-white/10"}`}>
            <span className="absolute inset-y-0 left-0 bg-emerald-400/20" style={{ width: `${pc}%` }} /><span className="relative flex justify-between"><span>{o}</span><span className="text-white/60">{pc}%</span></span></button>); })}
        <p className="text-xs text-white/45">{total} vote{total === 1 ? "" : "s"}</p>
        {host && p.open && <button onClick={() => closePoll(eventId, p.id).catch(() => {})} className="text-xs underline text-white/55 mt-1">Close poll</button>}
      </div> : <p className="text-xs text-white/45">No poll yet.</p>}
      {host && (!p || !p.open) && <div className="mt-3 space-y-2"><p className="text-xs uppercase tracking-wider text-white/45">New poll</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Question" className={inputCls} />
        {opts.map((o, i) => <input key={i} value={o} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Option ${i + 1}`} className={inputCls} />)}
        <div className="flex gap-2">{opts.length < 5 && <button onClick={() => setOpts([...opts, ""])} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">+ Option</button>}<button onClick={async () => { if (q.trim().length < 3 || opts.filter((o) => o.trim()).length < 2) return; await createPoll(eventId, q, opts).catch(() => {}); setQ(""); setOpts(["", ""]); }} className="rounded-full bg-white text-black font-semibold px-4 py-1.5 text-sm">Start poll</button></div></div>}
    </div>
  );
}
