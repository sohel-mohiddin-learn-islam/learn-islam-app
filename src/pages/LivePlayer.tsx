import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import Shell, { Btn, Card } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { authedPost } from "@/lib/ads";
import { getEvent, setLiveNow, type EventItem } from "@/lib/events";
import { QABox } from "@/pages/Events";

type LK = typeof import("livekit-client");

/** In-app live stream: the host broadcasts from the phone camera, everyone else watches. Quality adapts to each viewer's network. */
export default function LivePlayer() {
  const [, params] = useRoute("/live/:id");
  const id = params?.id || "";
  const { user } = useAuth();
  const [, go] = useLocation();
  const [ev, setEv] = useState<EventItem | null | undefined>(undefined);
  const [state, setState] = useState<"idle" | "connecting" | "live" | "waiting" | "ended">("idle");
  const [err, setErr] = useState(""), [viewers, setViewers] = useState(0), [mic, setMic] = useState(true), [cam, setCam] = useState(true), [front, setFront] = useState(true);
  const roomRef = useRef<any>(null), lkRef = useRef<LK | null>(null), boxRef = useRef<HTMLDivElement>(null), audioBox = useRef<HTMLDivElement>(null);
  useEffect(() => { getEvent(id).then(setEv).catch(() => setEv(null)); }, [id]);
  const host = !!user && ev?.hostId === user.uid;
  useEffect(() => () => { try { roomRef.current?.disconnect(); } catch { /* */ } }, []);

  const attach = (track: any) => {
    if (track.kind === "video" && boxRef.current) { boxRef.current.innerHTML = ""; const el = track.attach() as HTMLVideoElement; el.setAttribute("playsinline", "true"); el.style.cssText = "width:100%;height:100%;object-fit:contain;background:#000"; boxRef.current.appendChild(el); }
    if (track.kind === "audio" && audioBox.current) audioBox.current.appendChild(track.attach());
  };

  const join = async (publish: boolean) => {
    setErr(""); setState("connecting");
    try {
      const { token, url } = await authedPost("/live/token", { eventId: id, publish });
      if (!token || !url) throw new Error("NOTOKEN");
      const lk = (lkRef.current = await import("livekit-client"));
      const room = new lk.Room({
        adaptiveStream: true, dynacast: true,
        videoCaptureDefaults: { resolution: lk.VideoPresets.h720.resolution, facingMode: "user" },
        publishDefaults: { simulcast: true, videoSimulcastLayers: [lk.VideoPresets.h360, lk.VideoPresets.h216], videoEncoding: { maxBitrate: 1_400_000, maxFramerate: 30 }, dtx: true, red: true },
      });
      roomRef.current = room;
      const count = () => setViewers(Math.max(0, room.numParticipants - 1));
      room.on(lk.RoomEvent.ParticipantConnected, count).on(lk.RoomEvent.ParticipantDisconnected, count);
      room.on(lk.RoomEvent.TrackSubscribed, (t: any) => { attach(t); setState("live"); });
      room.on(lk.RoomEvent.TrackUnsubscribed, (t: any) => { try { t.detach().forEach((e: HTMLElement) => e.remove()); } catch { /* */ } if (!publish && t.kind === "video") setState("waiting"); });
      room.on(lk.RoomEvent.Disconnected, () => setState((s) => (s === "idle" ? s : "ended")));
      await room.connect(url, token);
      count();
      if (publish) {
        await room.localParticipant.setMicrophoneEnabled(true);
        const pub = await room.localParticipant.setCameraEnabled(true);
        if (pub?.track && boxRef.current) { const el = pub.track.attach() as HTMLVideoElement; el.setAttribute("playsinline", "true"); el.muted = true; el.style.cssText = "width:100%;height:100%;object-fit:contain;background:#000"; boxRef.current.innerHTML = ""; boxRef.current.appendChild(el); }
        await setLiveNow(id, true).catch(() => {});
        setState("live");
      } else {
        await room.startAudio().catch(() => {});
        // the host may already be broadcasting
        room.remoteParticipants.forEach((p: any) => p.trackPublications.forEach((pb: any) => { if (pb.track) attach(pb.track); }));
        setState(room.remoteParticipants.size ? "live" : "waiting");
      }
    } catch (e: any) {
      setState("idle");
      const m = String(e?.message || "");
      setErr(m === "NOTOKEN" ? "The server did not send a live token. The Worker code is old or was not deployed." : m.includes("not set up yet") ? "The Worker is missing LIVEKIT_URL, LIVEKIT_API_KEY or LIVEKIT_API_SECRET." : /Please sign in|401/.test(m) ? "Please sign in again." : /Only the host/.test(m) ? m : /permission|denied|NotAllowed/i.test(m) ? "Allow the camera and microphone for Learn Islam in your phone settings." : m || "Could not connect. Check your internet and try again.");
    }
  };
  const stop = async () => { try { roomRef.current?.disconnect(); } catch { /* */ } if (host) await setLiveNow(id, false).catch(() => {}); setState("ended"); };
  const flip = async () => { try { const lk = lkRef.current!; const next = !front; await roomRef.current.localParticipant.setCameraEnabled(false); await roomRef.current.localParticipant.setCameraEnabled(true, { facingMode: next ? "user" : "environment", resolution: lk.VideoPresets.h720.resolution }); setFront(next); const p = roomRef.current.localParticipant.getTrackPublication("camera"); if (p?.track && boxRef.current) { boxRef.current.innerHTML = ""; const el = p.track.attach() as HTMLVideoElement; el.muted = true; el.setAttribute("playsinline", "true"); el.style.cssText = "width:100%;height:100%;object-fit:contain;background:#000"; boxRef.current.appendChild(el); } } catch { /* */ } };
  const toggleMic = async () => { await roomRef.current?.localParticipant.setMicrophoneEnabled(!mic).catch(() => {}); setMic(!mic); };
  const toggleCam = async () => { await roomRef.current?.localParticipant.setCameraEnabled(!cam).catch(() => {}); setCam(!cam); };

  if (ev === undefined) return <Shell title="Live"><p className="text-white/60">Loading…</p></Shell>;
  if (!ev || ev.kind !== "live" || ev.status !== "approved") return <Shell title="Live"><Card><p>This session was not found.</p></Card></Shell>;
  const running = state === "live" || state === "waiting" || state === "connecting";
  return (
    <Shell title={ev.title}>
      <div className="relative rounded-2xl overflow-hidden bg-black aspect-video mb-3 border border-white/10">
        <div ref={boxRef} className="absolute inset-0" />
        <div ref={audioBox} className="hidden" />
        {state === "live" && <span className="absolute top-2 left-2 rounded-full bg-red-500 text-white text-xs font-bold px-2.5 py-1">● LIVE</span>}
        {running && <span className="absolute top-2 right-2 rounded-full bg-black/60 text-white text-xs px-2.5 py-1">👁 {viewers + (host ? 0 : 1)}</span>}
        {(state === "idle" || state === "waiting" || state === "ended" || state === "connecting") && <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-4xl mb-2">{state === "ended" ? "🕌" : "🎙️"}</p>
          <p className="font-semibold">{state === "connecting" ? "Connecting…" : state === "waiting" ? "Waiting for the scholar to start…" : state === "ended" ? "The live session has ended" : host ? "You are the host of this session" : "Ready to watch"}</p>
          {state === "ended" && <p className="text-sm text-white/60 mt-1">Questions and answers stay below.</p>}
        </div>}
      </div>
      <p className="text-xs text-white/55 mb-3">{ev.hostName} · {new Date(ev.startAt).toLocaleString()}</p>
      {err && <p className="rounded-xl bg-red-500/15 text-red-200 text-sm px-3 py-2 mb-3">{err}</p>}
      {host ? (running ? <div className="grid grid-cols-4 gap-2 mb-3">
          <button onClick={toggleMic} className={`rounded-2xl py-3 text-sm ${mic ? "bg-white/10" : "bg-red-500/30"}`}>{mic ? "🎤 Mic" : "🔇 Muted"}</button>
          <button onClick={toggleCam} className={`rounded-2xl py-3 text-sm ${cam ? "bg-white/10" : "bg-red-500/30"}`}>{cam ? "📷 Cam" : "🚫 Off"}</button>
          <button onClick={flip} className="rounded-2xl py-3 text-sm bg-white/10">🔄 Flip</button>
          <button onClick={stop} className="rounded-2xl py-3 text-sm bg-red-500 font-bold">End</button></div>
        : <><Btn onClick={() => join(true)} className="w-full mb-2">{state === "ended" ? "Go live again" : "🔴 Go live now"}</Btn><p className="text-xs text-white/50 mb-3">Tips for good quality: use Wi-Fi or strong 4G, sit in a quiet place with light in front of you, and keep the phone steady.</p></>)
        : (!running && state !== "ended" ? <Btn onClick={() => join(false)} className="w-full mb-3">▶ Watch live</Btn> : state === "ended" ? <Btn onClick={() => join(false)} className="w-full mb-3">Rejoin</Btn> : null)}
      <Card><QABox e={ev} past={state === "ended" && !host ? false : false} /></Card>
      <button onClick={() => go("/events")} className="block mx-auto text-xs underline text-white/40 mt-3">All events</button>
    </Shell>
  );
}
