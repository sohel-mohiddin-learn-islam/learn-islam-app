import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import Shell, { Btn, Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { authedPost } from "@/lib/ads";
import { markPresent } from "@/lib/school";
import { getEvent, getScholars, grantSpeak, setCoHosts, type Scholar, notifyFollowers, lowerHand, raiseHand, sendChat, setChatOff, setChatSlow, banFromSession, unbanFromSession, isBanned, sessionBans, kickFromLive, type Ban, setLiveNow, type EventItem } from "@/lib/events";
import { shareContent } from "@/lib/share";
import TipSheet from "@/components/TipSheet";
import { ChatTab, HandsTab, PollTab, useLiveData } from "@/components/LiveExtras";
import { QABox } from "@/pages/Events";

type LK = typeof import("livekit-client");
const SITE = "https://sohel-mohiddin-learn-islam.github.io/learn-islam-app";
/** Video id of a YouTube watch / live / short / youtu.be link, or null. */
const youtubeId = (u?: string) => { const m = (u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|embed\/|shorts\/))([A-Za-z0-9_-]{11})/); return m ? m[1] : null; };

/** In-app live stream: the host broadcasts from the phone camera, everyone else watches. Quality adapts to each viewer's network. */
export default function LivePlayer() {
  const [, params] = useRoute("/live/:id");
  const id = params?.id || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [ev, setEv] = useState<EventItem | null | undefined>(undefined);
  const [state, setState] = useState<"idle" | "connecting" | "live" | "waiting" | "ended">("idle");
  const [err, setErr] = useState(""), [viewers, setViewers] = useState(0), [mic, setMic] = useState(true), [cam, setCam] = useState(true), [front, setFront] = useState(true);
  const [big, setBig] = useState(false), [tab, setTab] = useState<"chat" | "qa" | "hands" | "poll" | "people">("chat"), [people, setPeople] = useState<string[]>([]), [peopleIds, setPeopleIds] = useState<{ id: string; name: string }[]>([]), [bans, setBans] = useState<Ban[]>([]), [floats, setFloats] = useState<{ k: number; e: string; x: number }[]>([]), [chatOff, setChatOffS] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false), [speaking, setSpeaking] = useState(false), [speakers, setSpeakers] = useState<string[]>([]), [cams, setCams] = useState<string[]>([]), [canCam, setCanCam] = useState(false), [camOn, setCamOn] = useState(false), [names, setNames] = useState<Record<string, string>>({});
  const [scholars, setScholars] = useState<Scholar[]>([]), [showCo, setShowCo] = useState(false);
  const lastReact = useRef(0), wake = useRef<any>(null);
  const addFloat = (e: string) => { const k = Date.now() + Math.random(); setFloats((f) => [...f.slice(-14), { k, e, x: 8 + Math.random() * 80 }]); setTimeout(() => setFloats((f) => f.filter((x) => x.k !== k)), 2600); };
  const data = useLiveData(id, addFloat);
  const roomRef = useRef<any>(null), lkRef = useRef<LK | null>(null), boxRef = useRef<HTMLDivElement>(null), audioBox = useRef<HTMLDivElement>(null);
  useEffect(() => { getEvent(id).then((e) => { setEv(e); setChatOffS(!!e?.chatOff); }).catch(() => setEv(null)); }, [id]);
  const host = !!user && ev?.hostId === user.uid;
  const cohost = !!user && !host && !!ev?.coHosts?.includes(user.uid);
  const caster = host || cohost; // may broadcast camera and mic
  // School class: being inside the live room marks the student present, and keeps "last seen" fresh.
  useEffect(() => {
    if (state !== "live" || !ev?.classId || !user || caster) return;
    const ping = () => markPresent(ev.classId!, ev.id, user).catch(() => {});
    ping(); const t = setInterval(ping, 90000); return () => clearInterval(t);
  }, [state, ev?.classId, user?.uid, caster]);
  const leaving = useRef(false), lkIdx = useRef(-2), retries = useRef(0);
  const lockUp = (on: boolean) => { try { (window as any).LiOrient?.lock(on); } catch { /* */ } };
  useEffect(() => () => { leaving.current = true; lockUp(false); try { wake.current?.release(); } catch { /* */ } try { roomRef.current?.disconnect(); } catch { /* */ } }, []);

  /** One tile per broadcaster (host and co-scholars), laid out like a video call. */
  const layout = () => {
    const b = boxRef.current; if (!b) return;
    const n = b.children.length;
    b.style.display = "grid"; b.style.gap = "2px";
    b.style.gridTemplateColumns = n <= 1 ? "1fr" : n <= 4 ? "1fr 1fr" : "1fr 1fr 1fr";
  };
  const tileFor = (id: string, name: string) => {
    const b = boxRef.current!; let t = Array.from(b.children).find((c) => (c as HTMLElement).dataset.id === id) as HTMLElement | undefined;
    if (!t) {
      t = document.createElement("div"); t.dataset.id = id; t.style.cssText = "position:relative;background:#000;overflow:hidden;min-height:0";
      const l = document.createElement("span"); l.textContent = name; l.style.cssText = "position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:2px 8px;border-radius:999px;z-index:2";
      t.appendChild(l); b.appendChild(t); layout();
    }
    return t;
  };
  const dropTile = (id: string) => { const b = boxRef.current; if (!b) return; Array.from(b.children).forEach((c) => { if ((c as HTMLElement).dataset.id === id) c.remove(); }); layout(); };
  const attach = (track: any, who?: string, name?: string, self = false) => {
    if (track.kind === "video" && boxRef.current) {
      const t = tileFor(who || "host", name || ev?.hostName || "Host"); t.querySelectorAll("video").forEach((v) => v.remove());
      const el = track.attach() as HTMLVideoElement; el.setAttribute("playsinline", "true"); if (self) { el.muted = true; el.className = "li-self"; }
      el.style.cssText = "width:100%;height:100%;object-fit:" + (boxRef.current.children.length > 1 ? "cover" : "contain") + ";background:#000"; t.insertBefore(el, t.firstChild);
    }
    if (track.kind === "audio" && audioBox.current) audioBox.current.appendChild(track.attach());
  };

  const join = async (publish: boolean, moveFrom?: number) => {
    if (moveFrom === undefined) { retries.current = 0; leaving.current = false; }
    let connecting = false;
    setErr(""); setState("connecting");
    try {
      if (!host && !cohost && user && await isBanned(id, user.uid)) { setState("idle"); setErr("The host removed you from this session."); return; }
      const { token, url, idx } = await authedPost("/live/token", { eventId: id, publish, moveFrom });
      if (typeof idx === "number") lkIdx.current = idx;
      if (!token || !url) throw new Error("NOTOKEN");
      const lk = (lkRef.current = await import("livekit-client"));
      const room = new lk.Room({
        adaptiveStream: true, dynacast: true,
        videoCaptureDefaults: { resolution: lk.VideoPresets.h720.resolution, facingMode: "user" },
        publishDefaults: { simulcast: true, videoSimulcastLayers: [lk.VideoPresets.h360, lk.VideoPresets.h216], videoEncoding: { maxBitrate: 1_400_000, maxFramerate: 30 }, dtx: true, red: true },
      });
      roomRef.current = room;
      const count = () => { setViewers(Math.max(0, room.numParticipants - 1)); setPeople(Array.from(room.remoteParticipants.values()).map((p: any) => p.name || "User")); setPeopleIds(Array.from(room.remoteParticipants.values()).slice(0, 300).map((p: any) => ({ id: p.identity, name: p.name || "User" }))); setNames(Object.fromEntries(Array.from(room.remoteParticipants.values()).map((p: any) => [p.identity, p.name || "User"]))); setSpeakers((s) => s.filter((x) => room.remoteParticipants.has(x))); };
      try { wake.current = await (navigator as any).wakeLock?.request("screen"); } catch { /* */ }
      // with hundreds of students joining at once, update the list at most every 1.5 s (otherwise the phone freezes)
      let ct: any = null; const countSoon = () => { if (!ct) ct = setTimeout(() => { ct = null; count(); }, 1500); };
      room.on(lk.RoomEvent.ParticipantConnected, countSoon).on(lk.RoomEvent.ParticipantDisconnected, countSoon);
      // reactions travel inside the live connection (no database writes), so 1000 students can send hearts
      room.on(lk.RoomEvent.DataReceived, (payload: Uint8Array, _p: any, _k: any, topic?: string) => { if (topic === "react") { try { addFloat(new TextDecoder().decode(payload).slice(0, 8)); } catch { /* */ } } });
      room.on(lk.RoomEvent.ParticipantPermissionsChanged, (_prev: any, p: any) => {
        if (p.identity === room.localParticipant.identity) {
          const can = !!room.localParticipant.permissions?.canPublish && !publish;
          const cam = can && ((room.localParticipant.permissions as any)?.canPublishSources || []).includes(1);
          setCanSpeak(can); setCanCam(cam);
          if (!cam && !publish) { room.localParticipant.setCameraEnabled(false).catch(() => {}); setCamOn(false); dropTile(room.localParticipant.identity); }
          if (!can) { setSpeaking(false); if (!publish) room.localParticipant.setMicrophoneEnabled(false).catch(() => {}); }
        } else {
          const pc = !!p.permissions?.canPublish && ((p.permissions as any)?.canPublishSources || []).includes(1);
          setCams((c) => (pc && p.identity !== ev?.hostId && !ev?.coHosts?.includes(p.identity) ? Array.from(new Set([...c, p.identity])) : c.filter((x) => x !== p.identity)));
        }
        if (p.identity !== room.localParticipant.identity) setSpeakers((s) => (p.permissions?.canPublish && p.identity !== ev?.hostId && !ev?.coHosts?.includes(p.identity) ? Array.from(new Set([...s, p.identity])) : s.filter((x) => x !== p.identity)));
      });
      room.on(lk.RoomEvent.TrackSubscribed, (t: any, _pub: any, p: any) => { attach(t, p?.identity, p?.name); setState("live"); });
      room.on(lk.RoomEvent.TrackUnsubscribed, (t: any, _pub: any, p: any) => { try { t.detach().forEach((e: HTMLElement) => e.remove()); } catch { /* */ } if (t.kind === "video") { dropTile(p?.identity || "host"); if (!publish && !boxRef.current?.children.length) setState("waiting"); } });
      room.on(lk.RoomEvent.Disconnected, (reason?: number) => {
        const D = (lk as any).DisconnectReason || {};
        const final = [D.CLIENT_INITIATED, D.PARTICIPANT_REMOVED, D.DUPLICATE_IDENTITY, D.ROOM_DELETED].filter((x) => x !== undefined);
        // the live server dropped us (down / quota finished): ask the Worker for a healthy server and come back automatically
        if (!leaving.current && !final.includes(reason as any) && retries.current < 3) {
          retries.current++; setState("connecting");
          setTimeout(() => { if (!leaving.current) join(publish, lkIdx.current); }, 2000 * retries.current);
          return;
        }
        setState((s) => (s === "idle" ? s : "ended"));
      });
      connecting = true;
      await room.connect(url, token);
      retries.current = 0;
      count();
      if (publish) {
        lockUp(true);
        await room.localParticipant.setMicrophoneEnabled(true);
        const pub = await room.localParticipant.setCameraEnabled(true);
        if (pub?.track && boxRef.current) attach(pub.track, room.localParticipant.identity, host ? ev?.hostName : uname, true);
        if (host) await setLiveNow(id, true).catch(() => {});
        try { if (host && !localStorage.getItem("li_ln_" + id)) { localStorage.setItem("li_ln_" + id, "1"); notifyFollowers(uid, `🔴 ${uname} is live now`, ev?.title || "Live session", `/live/${id}`); } } catch { /* */ }
        room.remoteParticipants.forEach((p: any) => p.trackPublications.forEach((pb: any) => { if (pb.track) attach(pb.track, p.identity, p.name); }));
        setState("live");
      } else {
        await room.startAudio().catch(() => {});
        // the host may already be broadcasting
        room.remoteParticipants.forEach((p: any) => p.trackPublications.forEach((pb: any) => { if (pb.track) attach(pb.track, p.identity, p.name); }));
        setState(room.remoteParticipants.size ? "live" : "waiting");
      }
    } catch (e: any) {
      if (connecting && !leaving.current && retries.current < 2) { retries.current++; setTimeout(() => { if (!leaving.current) join(publish, lkIdx.current); }, 1500); return; }
      setState("idle");
      const m = String(e?.message || "");
      setErr(m === "NOTOKEN" ? "The server did not send a live token. The Worker code is old or was not deployed." : m.includes("not set up yet") ? "The Worker is missing LIVEKIT_URL, LIVEKIT_API_KEY or LIVEKIT_API_SECRET." : /Please sign in|401/.test(m) ? "Please sign in again." : /Only the host/.test(m) ? m : /permission|denied|NotAllowed/i.test(m) ? "Allow the camera and microphone for Learn Islam in your phone settings." : m || "Could not connect. Check your internet and try again.");
    }
  };
  const stop = async () => { leaving.current = true; lockUp(false); try { wake.current?.release(); } catch { /* */ } try { roomRef.current?.disconnect(); } catch { /* */ } if (host) await setLiveNow(id, false).catch(() => {}); setState("ended"); };
  const flip = async () => {
    try {
      const lk = lkRef.current!, next = !front;
      const pub = roomRef.current.localParticipant.getTrackPublication(lk.Track.Source.Camera);
      await (pub?.track as any)?.restartTrack({ facingMode: next ? "user" : "environment", resolution: lk.VideoPresets.h720.resolution });
      setFront(next);
    } catch { setErr("Could not switch the camera on this phone."); }
  };
  const toggleMic = async () => { await roomRef.current?.localParticipant.setMicrophoneEnabled(!mic).catch(() => {}); setMic(!mic); };
  const toggleCam = async () => { await roomRef.current?.localParticipant.setCameraEnabled(!cam).catch(() => {}); setCam(!cam); };

  const uid = user?.uid || "", uname = user?.displayName || "User";
  const grant = async (who: string, allow: boolean, video = false) => {
    setErr("");
    if (allow && video && !cams.includes(who) && cams.length >= 4) return setErr("Up to 4 students can use the camera together. Take one back first.");
    try { await grantSpeak(id, who, allow, video); if (allow) lowerHand(id, who).catch(() => {}); setSpeakers((s) => (allow ? Array.from(new Set([...s, who])) : s.filter((x) => x !== who))); setCams((c) => (allow && video ? Array.from(new Set([...c, who])) : c.filter((x) => x !== who))); }
    catch (e: any) { setErr(/not found|not in/i.test(String(e?.message)) ? "That person is not in the live session right now." : String(e?.message || "Could not change the mic. Is the Worker updated?")); }
  };
  const refreshBans = () => { if (host) sessionBans(id).then(setBans); };
  useEffect(() => { if (host && tab === "people") refreshBans(); }, [host, tab]);
  const mute = async (who: string, name: string) => { setErr(""); try { await banFromSession(id, who, name); setBans((b) => [...b.filter((x) => x.uid !== who), { uid: who, name, at: Date.now() }]); } catch { setErr("Could not mute."); } };
  const remove = async (who: string, name: string) => {
    if (!confirm(`Remove ${name} from this session? They will not be able to chat or join again.`)) return;
    setErr(""); try { await banFromSession(id, who, name); await kickFromLive(id, who).catch(() => setErr("Muted in chat. Removing from the video needs the Worker update (liveKick).")); setBans((b) => [...b.filter((x) => x.uid !== who), { uid: who, name, at: Date.now() }]); } catch { setErr("Could not remove."); }
  };
  const toggleStudentCam = async () => {
    const lp = roomRef.current?.localParticipant; if (!lp) return;
    try {
      if (camOn) { await lp.setCameraEnabled(false); dropTile(lp.identity); setCamOn(false); }
      else { const pub = await lp.setCameraEnabled(true); if (pub?.track && boxRef.current) attach(pub.track, lp.identity, uname, true); setCamOn(true); }
    } catch { setErr("Allow the camera for Learn Islam in your phone settings."); }
  };
  const toggleSpeak = async () => { try { await roomRef.current?.localParticipant.setMicrophoneEnabled(!speaking); setSpeaking(!speaking); } catch { setErr("Allow the microphone for Learn Islam in your phone settings."); } };
  useEffect(() => { setChatSlow(viewers > 100); return () => setChatSlow(false); }, [viewers > 100]);
  const [tipTo, setTipTo] = useState<{ id: string; name: string } | null>(null), [pick, setPick] = useState(false);
  const tipTargets = ev ? [{ id: ev.hostId, name: ev.hostName }, ...(ev.coHosts || []).map((c) => ({ id: c, name: ev.coHostNames?.[c] || "Scholar" }))] : [];
  const openTip = () => { if (!user) return setErr("Please sign in to send a tip."); if (tipTargets.length > 1) setPick(true); else setTipTo(tipTargets[0]); };
  const myHand = data.hands.some((h) => h.uid === uid);
  const react = (e: string) => { if (!user || Date.now() - lastReact.current < 1200) return; lastReact.current = Date.now(); addFloat(e); const lkp = roomRef.current?.localParticipant; if (lkp) lkp.publishData(new TextEncoder().encode(e), { reliable: false, topic: "react" }).catch(() => {}); else sendChat(id, uid, uname, e, "react").catch(() => {}); };
  const toggleHand = () => (myHand ? lowerHand(id, uid) : raiseHand(id, uid, uname)).catch(() => {});

  if (ev === undefined) return <Shell title="Live"><p className="text-white/60">Loading…</p></Shell>;
  if (!ev || ev.kind !== "live" || ev.status !== "approved") return <Shell title="Live"><Card><p>This session was not found.</p></Card></Shell>;
  const yt = youtubeId(ev.link);
  const running = !!yt || state === "live" || state === "waiting" || state === "connecting";
  const share = () => shareContent({ title: ev.title, text: `Join the live session "${ev.title}" by ${ev.hostName} on Learn Islam: ${SITE}/live/${id}` });
  const REACTS = ["👍", "❤️", "👏", "🤲", "☝️"];
  const stage = (
    <div className={big ? "fixed inset-0 z-[60] bg-black" : "relative rounded-2xl overflow-hidden bg-black mb-3 border border-white/10 h-[58vh] min-h-[320px]"}>
      <style>{"@keyframes liFloat{0%{transform:translateY(0) scale(.8);opacity:0}15%{opacity:1}100%{transform:translateY(-260px) scale(1.4);opacity:0}}"}</style>
      {yt && <iframe title="YouTube live" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&playsinline=1&rel=0`} className="absolute inset-0 w-full h-full border-0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
      <div ref={boxRef} className={`absolute inset-0 ${front && caster ? "[&_.li-self]:[transform:scaleX(-1)]" : ""}`} />
      <div ref={audioBox} className="hidden" />
      <div className="absolute inset-0 pointer-events-none overflow-hidden">{floats.map((f) => <span key={f.k} className="absolute text-3xl" style={{ left: `${f.x}%`, bottom: 70, animation: "liFloat 2.6s ease-out forwards" }}>{f.e}</span>)}</div>
      {(state === "live" || !!yt) && <span className="absolute top-2 left-2 rounded-full bg-red-500 text-white text-xs font-bold px-2.5 py-1">● LIVE</span>}
      {running && <span className="absolute top-2 left-20 rounded-full bg-black/60 text-white text-xs px-2.5 py-1">👁 {viewers + (host ? 0 : 1)}</span>}
      {!host && !!user && <button onClick={openTip} className="absolute top-2 right-20 rounded-full bg-emerald-500 text-black text-sm font-bold px-3 py-1">💚 Tip</button>}
      {pick && <div className="absolute inset-0 z-10 bg-black/70 flex items-center justify-center p-4" onClick={() => setPick(false)}><div className="w-full max-w-xs rounded-2xl bg-neutral-900 text-white p-4" onClick={(e) => e.stopPropagation()}><p className="font-bold mb-2">Tip which scholar?</p>{tipTargets.map((t) => <button key={t.id} onClick={() => { setPick(false); setTipTo(t); }} className="w-full text-left rounded-xl bg-white/10 px-3 py-2 mb-2">💚 {t.name}</button>)}</div></div>}
      {tipTo && <TipSheet to={tipTo} onClose={() => setTipTo(null)} onDone={(a) => { addFloat("💚"); sendChat(id, uid, uname, `💚 sent ₹${a} tip to ${tipTo.name}`, "msg").catch(() => {}); }} />}
      <button onClick={() => setBig(!big)} className="absolute top-2 right-2 rounded-full bg-black/60 text-white text-sm px-3 py-1">{big ? "✕ Close" : "⤢ Full"}</button>
      {!yt && (state === "idle" || state === "waiting" || state === "ended" || state === "connecting") && <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-white">
        <p className="text-4xl mb-2">{state === "ended" ? "🕌" : "🎙️"}</p>
        <p className="font-semibold">{state === "connecting" ? "Connecting…" : state === "waiting" ? "Waiting for the scholar to start…" : state === "ended" ? "The live session has ended" : host ? "You are the host of this session" : cohost ? "The host added you as a co-scholar. Join to teach together." : "Ready to watch"}</p>
        {state === "ended" && <p className="text-sm text-white/60 mt-1">Questions and answers stay below.</p>}
      </div>}
      {big && <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-white">
        <div className="max-h-28 overflow-hidden mb-2 space-y-0.5 text-sm">{data.chat.filter((m) => m.kind === "msg").slice(-4).map((m) => <p key={m.id}><b className="text-emerald-300">{m.name}</b> {m.text}</p>)}</div>
        <div className="flex gap-2 items-center">{!host && REACTS.map((e) => <button key={e} onClick={() => react(e)} className="text-2xl">{e}</button>)}{!host && <button onClick={toggleHand} className={`ml-auto rounded-full px-3 py-1 text-sm ${myHand ? "bg-amber-400 text-black" : "bg-white/15"}`}>✋ {myHand ? "Lower" : "Raise"}</button>}</div>
      </div>}
    </div>
  );
  const TABS: [typeof tab, string][] = [["chat", "💬 Chat"], ["qa", "❓ Q&A"], ["hands", `✋ ${data.hands.length || ""}`], ["poll", "📊 Poll"], ["people", `👥 ${running ? viewers + 1 : ""}`]];
  return (
    <Shell title={ev.title}>
      {stage}
      <p className="text-xs text-white/55 mb-3">{ev.hostName} · {new Date(ev.startAt).toLocaleString()}</p>
      <button onClick={share} className="w-full rounded-2xl bg-white/10 py-2.5 text-sm font-semibold mb-3">🔗 Share link to this session</button>
      {yt && host && <p className="rounded-xl bg-white/10 text-xs px-3 py-2 mb-3">This session shows your YouTube live. Start the live in the YouTube app or on a computer. People watch it here and can chat, raise hands and answer polls.</p>}
      {err && <p className="rounded-xl bg-red-500/15 text-red-200 text-sm px-3 py-2 mb-3">{err}</p>}
      {yt ? null : caster ? (running ? <><div className="grid grid-cols-4 gap-2 mb-2">
          <button onClick={toggleMic} className={`rounded-2xl py-3 text-sm ${mic ? "bg-white/10" : "bg-red-500/30"}`}>{mic ? "🎤 Mic" : "🔇 Muted"}</button>
          <button onClick={toggleCam} className={`rounded-2xl py-3 text-sm ${cam ? "bg-white/10" : "bg-red-500/30"}`}>{cam ? "📷 Cam" : "🚫 Off"}</button>
          <button onClick={flip} className="rounded-2xl py-3 text-sm bg-white/10">🔄 Flip</button>
          <button onClick={stop} className="rounded-2xl py-3 text-sm bg-red-500 font-bold">{host ? "End" : "Leave"}</button></div>
          {host && <label className="flex items-center gap-2 text-sm text-white/70 mb-3"><input type="checkbox" checked={chatOff} onChange={(e) => { setChatOffS(e.target.checked); setChatOff(id, e.target.checked).catch(() => {}); }} /> Turn chat off for viewers</label>}</>
        : <><Btn onClick={() => join(true)} className="w-full mb-2">{state === "ended" ? (host ? "Go live again" : "Rejoin") : host ? "🔴 Go live now" : "🎙️ Join as co-scholar"}</Btn><p className="text-xs text-white/50 mb-3">Tips for good quality: use Wi-Fi or strong 4G, sit in a quiet place with light in front of you, and keep the phone steady.</p></>)
        : (<>{!running && state !== "ended" && <Btn onClick={() => join(false)} className="w-full mb-3">▶ Watch live</Btn>}{state === "ended" && <Btn onClick={() => join(false)} className="w-full mb-3">Rejoin</Btn>}
          {canSpeak && <div className="rounded-2xl bg-emerald-400/15 border border-emerald-400/40 p-3 mb-3 flex items-center gap-3"><p className="text-sm flex-1">🎤 The host allowed you to speak. Everyone will hear you.</p><button onClick={toggleSpeak} className={`rounded-full px-4 py-2 text-sm font-semibold ${speaking ? "bg-red-500 text-white" : "bg-emerald-400 text-black"}`}>{speaking ? "Stop" : "Start speaking"}</button></div>}
          {canCam && <div className="rounded-2xl bg-sky-400/15 border border-sky-400/40 p-3 mb-3 flex items-center gap-3"><p className="text-sm flex-1">🎥 The host allowed your camera. Everyone will see you.</p><button onClick={toggleStudentCam} className={`rounded-full px-4 py-2 text-sm font-semibold ${camOn ? "bg-red-500 text-white" : "bg-sky-400 text-black"}`}>{camOn ? "Stop camera" : "Start camera"}</button></div>}
          {running && <div className="flex items-center gap-2 mb-3">{REACTS.map((e) => <button key={e} onClick={() => react(e)} className="text-2xl rounded-full bg-white/10 w-11 h-11">{e}</button>)}<button onClick={toggleHand} className={`ml-auto rounded-full px-3 py-2 text-sm ${myHand ? "bg-amber-400 text-black font-semibold" : "bg-white/10"}`}>✋ {myHand ? "Lower" : "Raise"}</button></div>}</>)}
      {host && !yt && <div className="mb-3">
        <button onClick={() => { setShowCo(!showCo); if (!scholars.length) getScholars().then(setScholars).catch(() => {}); }} className="w-full rounded-2xl bg-white/10 py-2.5 text-sm font-semibold">👥 Co-scholars ({ev.coHosts?.length || 0}) {showCo ? "▲" : "▼"}</button>
        {showCo && <Card><p className="text-xs text-white/55 mb-2">Add up to 6 scholars. They can join this same live with their own camera and mic, like a video call. Everyone sees all of you.</p>
          {scholars.filter((x) => x.uid !== uid).length === 0 && <p className="text-xs text-white/45">No other scholars found.</p>}
          <div className="divide-y divide-white/10">{scholars.filter((x) => x.uid !== uid).map((x) => { const on = !!ev.coHosts?.includes(x.uid); return <div key={x.uid} className="flex items-center gap-2 py-2 text-sm"><span className="flex-1 truncate">{x.name}</span>
            <button onClick={async () => { const cur = ev.coHosts || [], nm = { ...(ev.coHostNames || {}) }; const next = on ? cur.filter((c) => c !== x.uid) : [...cur, x.uid]; if (on) delete nm[x.uid]; else nm[x.uid] = x.name; if (!on && cur.length >= 6) return setErr("You can add up to 6 co-scholars."); try { await setCoHosts(id, next, nm); setEv({ ...ev, coHosts: next, coHostNames: nm }); } catch { setErr("Could not save. Publish the latest Firestore rules."); } }} className={`rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-red-500/30" : "bg-emerald-400 text-black"}`}>{on ? "Remove" : "Add"}</button></div>; })}</div></Card>}
      </div>}
      <div className="flex gap-1.5 mb-2 overflow-x-auto">{TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm ${tab === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      <Card>
        {tab === "chat" && <ChatTab eventId={id} data={data} uid={uid} name={uname} host={host} chatOff={chatOff || !!ev.chatOff} />}
        {tab === "qa" && <QABox e={ev} past={false} />}
        {tab === "hands" && <HandsTab eventId={id} data={data} host={host} speakers={speakers} cams={cams} names={names} onGrant={grant} />}
        {tab === "poll" && <PollTab eventId={id} data={data} uid={uid} host={host} />}
        {tab === "people" && <div className="text-sm">{running ? <><p className="py-1">🎙️ {ev.hostName} <span className="text-white/45">(host)</span></p>{Object.entries(ev.coHostNames || {}).map(([k, n]) => <p key={k} className="py-1">🎙️ {n} <span className="text-white/45">(co-scholar)</span></p>)}{peopleIds.filter((x) => x.id !== ev.hostId && !(ev.coHosts || []).includes(x.id)).map((x) => <p key={x.id} className="py-1 flex items-center gap-2">👤 <span className="flex-1 truncate">{x.name}{bans.some((b) => b.uid === x.id) && <span className="text-amber-300 text-xs"> · muted</span>}</span>{host && <><button onClick={() => mute(x.id, x.name)} className="text-xs rounded-full bg-white/10 px-2.5 py-1">🔇 Mute chat</button><button onClick={() => remove(x.id, x.name)} className="text-xs rounded-full bg-red-500/30 px-2.5 py-1">🚪 Remove</button></>}</p>)}
        {host && bans.length > 0 && <div className="mt-3 border-t border-white/10 pt-2"><p className="text-xs text-white/50 mb-1">Muted / removed</p>{bans.map((b) => <p key={b.uid} className="py-1 flex items-center gap-2 text-white/70"><span className="flex-1 truncate">{b.name}</span><button onClick={async () => { await unbanFromSession(id, b.uid).catch(() => {}); refreshBans(); }} className="text-xs rounded-full bg-emerald-400/80 text-black px-2.5 py-1">Allow again</button></p>)}</div>}{people.length === 0 && <p className="text-xs text-white/45">Nobody else has joined yet.</p>}</> : <p className="text-xs text-white/45">Join the session to see who is here.</p>}</div>}
      </Card>
      <button onClick={() => go("/events")} className="block mx-auto text-xs underline text-white/40 mt-3">All events</button>
    </Shell>
  );
}
