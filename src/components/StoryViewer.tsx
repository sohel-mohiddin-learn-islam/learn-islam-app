import VerifiedBadge from "@/components/VerifiedBadge";
import { useEffect, useRef, useState } from "react";
import { deleteStory, getStoryViewers, markSeen, type Story, type StoryViewer } from "@/lib/stories";
import { getProfile, type UserProfile } from "@/lib/social";
import BoostStory from "./BoostStory";
import { sendMessage } from "@/lib/chat";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import OverlayLayer from "./OverlayLayer";
import { useBackClose } from "@/lib/backButton";
import { likeStory, recordStoryView } from "@/lib/analytics";
import { getAsks, voteCounts, weekInsights, type Ask, type StoryRef } from "@/lib/storyInteract";
import { getFollowingIds } from "@/lib/social";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Props = {
  ownerName: string;
  stories: Story[];
  onClose: () => void;
  onChanged?: () => void;
  /** highlights: no view tracking, no replies */
  readOnly?: boolean;
  /** highlights: owner can delete the whole highlight */
  onDeleteAll?: () => void;
};

const IMAGE_MS = 5000;

export default function StoryViewer({ ownerName, stories: initial, onClose, onChanged, readOnly, onDeleteAll }: Props) {
  const [, setLocation] = useLocation();
  useBackClose(onClose);
  const [stories, setStories] = useState<Story[]>(initial);
  const { user } = useAuth();
  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0);
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [paused, setPaused] = useState(false);
  const [viewers, setViewers] = useState<StoryViewer[] | null>(null);
  const [showViewers, setShowViewers] = useState(false);
  const [vProfiles, setVProfiles] = useState<Record<string, UserProfile>>({});
  const [boost, setBoost] = useState(false);
  const [liked, setLiked] = useState(false);
  const [asks, setAsks] = useState<Ask[]>([]), [results, setResults] = useState<Record<string, number[]>>({}), [week, setWeek] = useState<{ stories: number; views: number; likes: number } | null>(null);
  const [share, setShare] = useState<{ uid: string; name: string; photo: string | null }[] | null>(null), [sent, setSent] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (paused) audioRef.current?.pause();
    else audioRef.current?.play().catch(() => {});
  }, [paused, i]);

  const story = stories[i];
  const own = !!user && story?.ownerId === user.uid;

  useEffect(() => {
    if (!story) return onClose();
    const future = story.createdAt > Date.now(); // scheduled: only the owner sees it early
    if (!readOnly && !future) markSeen(story.ownerId, story.createdAt);
    if (!readOnly && !future && user) recordStoryView(story.ownerId, story.id, user.uid, story.closeOnly);
    setProgress(0);
    setLiked(false);
    setViewers(null);
    if (!readOnly && user && story.ownerId === user.uid) {
      getStoryViewers(user.uid, story).then(setViewers).catch(() => setViewers([]));
    }
  }, [i]);

  // viewers' names and pictures
  useEffect(() => {
    if (!showViewers || !viewers) return;
    viewers.forEach((v) => { if (!vProfiles[v.uid]) getProfile(v.uid).then((p) => setVProfiles((o) => ({ ...o, [v.uid]: p }))).catch(() => {}); });
  }, [showViewers, viewers?.length]);

  useEffect(() => { setPaused(showViewers || boost || !!share); }, [showViewers, boost, share]);

  // owner: answers to my stickers and my 7-day reach
  useEffect(() => {
    if (!showViewers || !own || !story) return;
    const ref: StoryRef = { owner: story.ownerId, id: story.id, closeOnly: story.closeOnly };
    setAsks([]); setResults({});
    getAsks(ref).then(setAsks).catch(() => {});
    (story.overlays || []).filter((o: any) => o.kind === "poll" || o.kind === "quiz").forEach((o: any) => voteCounts(ref, o.id, o.opts?.length || 2).then((c) => setResults((r) => ({ ...r, [o.id]: c }))));
    weekInsights(story.ownerId).then(setWeek).catch(() => {});
  }, [showViewers, story?.id]);

  const openShare = async () => {
    if (!user) return;
    const priv = await getDoc(doc(db, "users", story.ownerId)).then((s) => !!(s.data() as any)?.isPrivate).catch(() => false);
    if (priv) return setNote("Stories of private accounts cannot be shared.");
    setShare([]);
    const ids = (await getFollowingIds(user.uid).catch(() => [])).slice(0, 40);
    setShare((await Promise.all(ids.map((id) => getProfile(id).then((p) => ({ uid: id, name: p.displayName, photo: p.photoURL })).catch(() => null)))).filter(Boolean) as any);
  };
  const sendStory = async (to: string) => {
    if (!user || sent.includes(to)) return;
    try {
      await sendMessage(user.uid, to, `📖 ${ownerName}'s story`, null, { media: { kind: story.type, url: story.mediaUrl, name: "story", size: 0, mime: story.type === "video" ? "video/mp4" : "image/jpeg" }, label: "📖 Story" });
      setSent((l) => [...l, to]);
    } catch (e: any) { setNote(e?.message || "Could not send."); }
  };

  // image timer
  useEffect(() => {
    if (!story || story.type !== "image" || paused) return;
    const start = Date.now() - progress * IMAGE_MS;
    const t = setInterval(() => {
      const p = (Date.now() - start) / IMAGE_MS;
      if (p >= 1) next();
      else setProgress(p);
    }, 80);
    return () => clearInterval(t);
  }, [i, paused]);

  const next = () => (i + 1 < stories.length ? setI(i + 1) : onClose());
  const prev = () => (i > 0 ? setI(i - 1) : setProgress(0));

  const sendReply = async () => {
    if (!user || !reply.trim()) return;
    try {
      await sendMessage(user.uid, story.ownerId, `↩️ Replied to your story: ${reply.trim()}`);
      setReply("");
      setNote("Reply sent");
    } catch (e: any) {
      setNote(e?.message || "Could not send reply.");
    }
  };

  const remove = async () => {
    if (!user || !confirm("Delete this story?")) return;
    await deleteStory(user.uid, story).catch(() => {});
    onChanged?.();
    const rest = stories.filter((x) => x.id !== story.id);
    if (rest.length === 0) return onClose();
    setStories(rest);
    setI(Math.min(i, rest.length - 1));
    setProgress(0);
  };

  if (!story) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col">
      <div className="absolute top-0 left-0 right-0 z-10 p-3 pt-6">
        <div className="flex gap-1">
          {stories.map((_, idx) => (
            <div key={idx} className="flex-1 h-1 bg-white/30 rounded overflow-hidden">
              <div
                className="h-full bg-white"
                style={{ width: idx < i ? "100%" : idx === i ? `${progress * 100}%` : "0%" }}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-3 text-white">
          <span className="font-semibold drop-shadow">
            {ownerName}<VerifiedBadge uid={story?.ownerId} size={14} /> {story.closeOnly && <span className="text-xs bg-green-600 rounded px-1.5 py-0.5 ml-1">Close friends</span>}{story.createdAt > Date.now() && <span className="text-xs bg-amber-400 text-black rounded px-1.5 py-0.5 ml-1">⏰ {new Date(story.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
          </span>
          <div className="flex items-center gap-4">
            {onDeleteAll && <button onClick={() => { if (confirm("Delete this highlight?")) { onDeleteAll(); onClose(); } }} aria-label="Delete highlight" className="text-xl">🗑</button>}
            {own && !readOnly && <button onClick={remove} aria-label="Delete story" className="text-xl">🗑</button>}
            <button onClick={onClose} aria-label="Close" className="text-3xl leading-none">×</button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)}>
        {(() => {
          const designed = Array.isArray(story.overlays);
          const fit = designed ? "object-cover" : "object-contain";
          const hasAudio = !!story.audioUrl;
          return (
            <div
              className="relative bg-black overflow-hidden"
              style={designed ? { aspectRatio: "9 / 16", height: "100%", maxWidth: "100%", containerType: "inline-size" } : { maxWidth: "100%", maxHeight: "100%" }}
            >
              {story.type === "video" ? (
                <video
                  key={story.id}
                  ref={videoRef}
                  src={story.mediaUrl}
                  className={designed ? `absolute inset-0 w-full h-full ${fit}` : "max-w-full max-h-full"}
                  autoPlay
                  muted={hasAudio}
                  playsInline
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration) setProgress(v.currentTime / v.duration);
                  }}
                  onEnded={next}
                  onLoadedData={(e) => {
                    const v = e.currentTarget;
                    if (hasAudio) return;
                    v.muted = false;
                    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
                  }}
                />
              ) : (
                <img loading="lazy" decoding="async" key={story.id} src={story.mediaUrl} alt="" className={designed ? `absolute inset-0 w-full h-full ${fit}` : "max-w-full max-h-full object-contain"} />
              )}
              {designed && <div className="absolute inset-y-24 left-0 w-1/3 z-[5]" onClick={prev} />}
              {designed && <div className="absolute inset-y-24 right-0 w-1/3 z-[5]" onClick={next} />}
              {designed && (
                <div className="absolute inset-0 z-10 pointer-events-none">
                  <OverlayLayer
                    overlays={story.overlays as any[]}
                    onMention={(u) => { onClose(); setLocation(`/user/${u}`); }}
                    ctx={readOnly ? undefined : { ref: { owner: story.ownerId, id: story.id, closeOnly: story.closeOnly }, uid: user?.uid || null, name: user?.displayName || "User", own, setPaused }}
                  />
                </div>
              )}
              {hasAudio && <audio key={`a-${story.id}`} ref={audioRef} src={story.audioUrl} autoPlay loop />}
              {hasAudio && (
                <div className="absolute bottom-2 left-3 right-3 text-xs bg-black/50 rounded-full px-3 py-1 truncate text-white">🎵 {story.audioTitle}</div>
              )}
            </div>
          );
        })()}
        {!Array.isArray(story.overlays) && <div className="absolute inset-y-24 left-0 w-1/3" onClick={prev} />}
        {!Array.isArray(story.overlays) && <div className="absolute inset-y-24 right-0 w-1/3" onClick={next} />}
      </div>

      {story.caption && (
        <div className="absolute left-0 right-0 bottom-24 px-6 text-center pointer-events-none">
          <span className="inline-block bg-black/60 text-white rounded-lg px-3 py-2 text-lg">{story.caption}</span>
        </div>
      )}
      {story.reelId && (
        <button
          onClick={() => { try { sessionStorage.setItem("reel-start", story.reelId!); } catch { /* ignore */ } onClose(); setLocation("/reels"); }}
          className="absolute left-1/2 -translate-x-1/2 bottom-36 z-10 bg-white/90 text-black rounded-full px-4 py-1.5 text-sm font-semibold"
        >
          ▶ Watch reel
        </button>
      )}

      {!own && !readOnly && user && (
        <div className="p-3 flex gap-2 bg-black/70">
          <input
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            placeholder={`Reply to ${ownerName}…`}
            className="flex-1 bg-white/10 text-white rounded-full px-4 py-2 outline-none"
          />
          <button onClick={sendReply} className="text-white font-semibold px-3">Send</button>
          {!story.closeOnly && <button onClick={openShare} aria-label="Send to a friend" className="text-2xl px-1">✈️</button>}
          <button
            onClick={() => { const v = !liked; setLiked(v); likeStory(story.ownerId, story.id, user.uid, v, story.closeOnly); }}
            aria-label="Like story" className="text-2xl px-2"
          >{liked ? "❤️" : "🤍"}</button>
        </div>
      )}
      {own && !readOnly && (
        <div className="p-3 flex items-center gap-3 bg-black/70 text-white">
          <button onClick={() => setShowViewers(true)} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10">
            👁 <span className="font-semibold">{viewers ? viewers.length : "…"}</span> <span className="text-sm text-white/70">viewers</span>
          </button>
          <button onClick={() => setBoost(true)} className="ml-auto flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500 font-semibold">📈 Boost</button>
        </div>
      )}
      {share && (
        <div className="absolute inset-0 z-30 bg-black/70 flex flex-col justify-end" onClick={() => setShare(null)}>
          <div className="bg-neutral-900 text-white rounded-t-3xl max-h-[70%] overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
            <p className="font-semibold mb-3">Send to a friend</p>
            {share.length === 0 && <p className="text-white/60 text-sm">Loading… (people you follow appear here)</p>}
            {share.map((p) => (
              <div key={p.uid} className="flex items-center gap-3 py-2">
                <span className="w-10 h-10 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">{p.photo ? <img loading="lazy" decoding="async" src={p.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span>
                <span className="flex-1 truncate">{p.name}</span>
                <button onClick={() => sendStory(p.uid)} disabled={sent.includes(p.uid)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${sent.includes(p.uid) ? "bg-white/10 text-white/50" : "bg-white text-black"}`}>{sent.includes(p.uid) ? "Sent" : "Send"}</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {boost && <BoostStory story={story} ownerName={ownerName} onClose={() => setBoost(false)} />}
      {showViewers && (
        <div className="absolute inset-0 z-30 bg-neutral-950 text-white flex flex-col">
          <div className="flex items-center justify-between px-4 pt-6 pb-3 border-b border-white/10">
            <span className="font-semibold text-lg">👁 {viewers?.length ?? 0}</span>
            <div className="flex items-center gap-5">
              <button onClick={() => { setShowViewers(false); remove(); }} aria-label="Delete story" className="text-xl">🗑</button>
              <button onClick={() => setShowViewers(false)} aria-label="Close" className="text-3xl leading-none">×</button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <button onClick={() => { setShowViewers(false); setBoost(true); }} className="w-full flex items-center gap-4 px-4 py-4 text-left">
              <span className="w-14 h-14 rounded-full border border-white/30 flex items-center justify-center text-2xl">📈</span>
              <span className="flex-1 text-lg font-semibold">Boost this story</span><span className="text-xl text-white/60">›</span>
            </button>
            {week && <div className="mx-4 mb-3 rounded-2xl bg-white/10 p-3"><p className="text-xs uppercase tracking-wider text-white/50 mb-1">Last 7 days</p><p className="text-sm">{week.stories} stories · <b>{week.views}</b> views · <b>{week.likes}</b> likes</p></div>}
            {(story.overlays || []).filter((o: any) => o.kind === "poll" || o.kind === "quiz").map((o: any) => {
              const c = results[o.id] || [], t = c.reduce((a, b) => a + b, 0);
              return (
                <div key={o.id} className="mx-4 mb-3 rounded-2xl bg-white/10 p-3">
                  <p className="font-semibold mb-1">{o.kind === "quiz" ? "🧠" : "📊"} {o.text}</p>
                  {(o.opts || []).map((x: string, i: number) => <p key={i} className="text-sm flex justify-between"><span>{x}{o.kind === "quiz" && o.correct === i ? " ✓" : ""}</span><span className="text-white/70">{c[i] ?? 0}{t ? ` · ${Math.round(((c[i] || 0) / t) * 100)}%` : ""}</span></p>)}
                  <p className="text-xs text-white/45 mt-1">{t} vote{t === 1 ? "" : "s"}</p>
                </div>
              );
            })}
            {(story.overlays || []).some((o: any) => o.kind === "ask") && (
              <div className="mx-4 mb-3 rounded-2xl bg-white/10 p-3">
                <p className="font-semibold mb-1">❓ Questions ({asks.length})</p>
                {asks.length === 0 && <p className="text-sm text-white/55">No questions yet.</p>}
                {asks.map((a) => (
                  <div key={a.id} className="border-t border-white/10 py-2"><p className="text-sm">{a.text}</p>
                    <div className="flex items-center gap-3 mt-0.5"><span className="text-xs text-white/50">{a.name}</span><button onClick={() => { setShowViewers(false); onClose(); setLocation(`/chat/${a.uid}`); }} className="text-xs underline text-white/70">Reply in chat</button></div></div>
                ))}
              </div>
            )}
            <p className="px-4 py-3 text-xl font-semibold">Who viewed your story</p>
            {viewers === null && <p className="px-4 text-white/60">Loading…</p>}
            {viewers?.length === 0 && <p className="px-4 text-white/60">No views yet.</p>}
            {viewers?.map((v) => (
              <button key={v.uid} onClick={() => { onClose(); setLocation(`/user/${v.uid}`); }} className="w-full flex items-center gap-4 px-4 py-3 text-left">
                <span className="relative w-14 h-14 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <span className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center">{vProfiles[v.uid]?.photoURL ? <img loading="lazy" decoding="async" src={vProfiles[v.uid].photoURL!} alt="" className="w-full h-full object-cover" /> : "👤"}</span>
                  {v.liked && <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-pink-600 flex items-center justify-center text-xs">♥</span>}
                </span>
                <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{vProfiles[v.uid]?.displayName || "…"}</span>
                  <span className="block text-sm text-white/50">{v.at ? new Date(v.at).toLocaleString() : ""}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
      {note && <p className="text-center text-white/80 text-sm pb-2 bg-black/70">{note}</p>}
    </div>
  );
}
