import VerifiedBadge from "@/components/VerifiedBadge";
import { ReactionPicker, ReactionGlyph, useLongPress } from "@/components/Reactions";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { setPrefs, toggleSaved, usePrefs } from "@/lib/prefs";
import { getRelations } from "@/lib/social";
import ShareSheet from "@/components/ShareSheet";
import CommentsSheet from "@/components/CommentsSheet";
import CommentSettings from "@/components/CommentSettings";
import { notify } from "@/lib/notifications";
import { compact, getReelCounts, recordReelView, recordShares, countOf, setSaveMarker, type ReelCounts } from "@/lib/analytics";
import { follow as followUser, getFollowingIds } from "@/lib/social";
import { db } from "@/lib/firebase";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { Plus } from "lucide-react";
import TipSheet from "@/components/TipSheet";
import ReportSheet, { type ReportTarget } from "@/components/ReportSheet";
import { reportNaat } from "@/lib/naatReports";
import { getActiveAds, type Ad } from "@/lib/ads";
import { deviceInfo } from "@/lib/analytics";

import { safeUrl } from "@/lib/safeUrl";
import CollectionSheet from "@/components/CollectionSheet";
import { savePostCloud, unsavePostCloud } from "@/lib/collections";
import { markSeen, postTime, rankForYou, rankTrending, warmQuality } from "@/lib/reelRank";
import { signal, SIG, watched } from "@/lib/reelTaste";
import { deletePost, getPosts, optimizedVideoUrl, postThumbnail } from "@/lib/posts";

type Reel = {
  id: string;
  at?: number;
  src: string;
  original?: string;
  poster?: string;
  caption?: string;
  userName?: string;
  userId?: string;
  extra?: any;
};

// shared sound setting for all reels
let soundMuted = (() => { try { return sessionStorage.getItem("li_reels_muted") !== "0"; } catch { return true; } })();
const soundSubs = new Set<(m: boolean) => void>();

function getLiked(id: string) {
  return localStorage.getItem(`reel-like-${id}`) === "1";
}

const MAX_AUTO_RETRIES = 2;

function ReelItem({ reel, isOwn, onDelete, followingIds, onFollowed, onNotInterested, onActive }: { onActive?: (id: string) => void; reel: Reel; isOwn?: boolean; onDelete?: (reel: Reel) => void; followingIds: string[]; onFollowed: (uid: string) => void; onNotInterested: (id: string) => void }) {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const prefs = usePrefs();
  const saved = prefs.saved.includes(reel.id);
  const [showComments, setShowComments] = useState(false);
  const [counts, setCounts] = useState<ReelCounts>({ likes: 0, comments: 0, shares: 0, saves: 0 });
  const [menu, setMenu] = useState(false);
  const [cSet, setCSet] = useState(false);
  const [subLine, setSubLine] = useState("");
  const [rep, setRep] = useState<ReportTarget | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showCols, setShowCols] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const holdSave = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldSave = useRef(false);
  const viewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCommunity = !reel.id.startsWith("local-");
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [muted, setMuted] = useState(soundMuted);
  // one sound setting for every reel: unmute once and all reels play with sound
  useEffect(() => {
    const fn = (m: boolean) => setMuted(m);
    soundSubs.add(fn);
    return () => { soundSubs.delete(fn); };
  }, []);
  const [liked, setLiked] = useState(() => getLiked(reel.id));
  const [myReaction, setMyReaction] = useState<string>(() => { try { return localStorage.getItem(`reel-react-${reel.id}`) || ""; } catch { return ""; } });
  const [pickOpen, setPickOpen] = useState(false);
  const likeHold = useLongPress(() => setPickOpen(true));
  const [failed, setFailed] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [useOriginal, setUseOriginal] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cover, setCover] = useState(true); // portrait video fills the screen like Instagram, wide video stays whole
  const barRef = useRef<HTMLDivElement>(null);
  const activeAt = useRef<number | null>(null);
  const endWatch = () => {
    if (activeAt.current === null) return;
    const dwell = Date.now() - activeAt.current; activeAt.current = null;
    if (!isOwn) watched(reel, dwell, videoRef.current?.duration || 0);
  };
  useEffect(() => () => endWatch(), []);
  const [reveal, setReveal] = useState(false);
  const covered = !!reel.extra?.sensitive && !reveal && !isOwn;
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted || covered || !!reel.extra?.naat?.url;
    if (!muted && !covered && v.paused === false) v.play().catch(() => { v.muted = true; });
  }, [muted, covered, shouldLoad, retryKey]);
  // naat / music chosen by the creator plays along with the reel
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const musicUrl: string = reel.extra?.naat?.url || "";
  useEffect(() => {
    const v = videoRef.current;
    if (!musicUrl || !v || !shouldLoad) return;
    const a = new Audio(musicUrl); a.loop = true; a.muted = soundMuted; musicRef.current = a;
    const on = () => { a.play().catch(() => {}); };
    const off = () => a.pause();
    v.addEventListener("play", on); v.addEventListener("pause", off);
    if (!v.paused) on();
    return () => { v.removeEventListener("play", on); v.removeEventListener("pause", off); a.pause(); a.src = ""; musicRef.current = null; };
  }, [musicUrl, shouldLoad, retryKey]);
  useEffect(() => { if (musicRef.current) musicRef.current.muted = muted || covered; }, [muted, covered, musicUrl, shouldLoad]);

  const autoRetryCountRef = useRef(0);
  const countsLoaded = useRef(false);

  useEffect(() => {
    if (shouldLoad && isCommunity && !countsLoaded.current) { countsLoaded.current = true; getReelCounts(reel.id).then(setCounts); }
  }, [shouldLoad]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // reels far away from the screen are unloaded again, so a long scroll does not fill the phone's memory
          setShouldLoad(entry.isIntersecting);
        });
      },
      { rootMargin: "150% 0px 150% 0px" }
    );

    loadObserver.observe(container);

    return () => loadObserver.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;

    if (!video || !container || !shouldLoad) return;

    const playObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            video.play().catch(() => {});
            setPaused(false);
            if (activeAt.current === null) { activeAt.current = Date.now(); onActive?.(reel.id); }
            if (user && isCommunity && reel.userId && !viewTimer.current) {
              viewTimer.current = setTimeout(() => { markSeen(reel.id); recordReelView(reel.id, reel.userId!, user.uid); }, 1500);
            }
          } else {
            video.pause();
            endWatch();
            if (entry.intersectionRatio < 0.05) { try { video.currentTime = 0; } catch { /* ignore */ } }
            if (viewTimer.current) {
              clearTimeout(viewTimer.current);
              viewTimer.current = null;
            }
          }
        });
      },
      {
        threshold: [0, 0.6, 1],
      }
    );

    playObserver.observe(container);

    return () => playObserver.disconnect();
  }, [shouldLoad, retryKey]);

  const toggleMute = () => {
    if (!videoRef.current) return;

    soundMuted = !muted;
    try { sessionStorage.setItem("li_reels_muted", soundMuted ? "1" : "0"); } catch {}
    soundSubs.forEach((fn) => fn(soundMuted));
  };

  // single tap = mute / unmute, double tap = like (with a heart)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [heart, setHeart] = useState<{ x: number; y: number; k: number } | null>(null);
  // press and hold = 2x speed while the finger is down (like Instagram)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const [fast, setFast] = useState(false);
  const holdStart = () => {
    held.current = false;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      held.current = true;
      if (videoRef.current) videoRef.current.playbackRate = 2;
      setFast(true);
      navigator.vibrate?.(15);
    }, 350);
  };
  const holdEnd = () => {
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; }
    if (videoRef.current) videoRef.current.playbackRate = 1;
    setFast(false);
  };
  const onTap = (e: React.MouseEvent) => {
    if (held.current) { held.current = false; return; } // the press was a hold, not a tap
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setHeart({ x: e.clientX - r.left, y: e.clientY - r.top, k: Date.now() });
      setTimeout(() => setHeart(null), 800);
      if (!liked) toggleLike();
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      const v = videoRef.current;
      if (!v) return;
      if (v.paused) { v.play().catch(() => {}); setPaused(false); } else { v.pause(); setPaused(true); }
    }, 260);
  };

  const toggleLike = () => {
    const next = !liked;
    if (!isOwn) signal(reel, next ? SIG.like : -SIG.like);

    setLiked(next);
    localStorage.setItem(
      `reel-like-${reel.id}`,
      next ? "1" : "0"
    );

    // real like: stored for the reel and the owner gets a notification
    if (user && !reel.id.startsWith("local-")) {
      const likeRef = doc(db, "posts", reel.id, "likes", user.uid);
      if (next) {
        setDoc(likeRef, { userId: user.uid, createdAt: Date.now() }).catch(() => {});
        setCounts((c) => ({ ...c, likes: c.likes + 1 }));
        if (reel.userId) notify(reel.userId, user.uid, "like", { postId: reel.id, thumb: reel.poster });
      } else {
        deleteDoc(likeRef).catch(() => {});
        setCounts((c) => ({ ...c, likes: Math.max(0, c.likes - 1) }));
      }
    }
  };

  const chooseReaction = (id: string | null) => {
    setMyReaction(id || "");
    try { if (id) localStorage.setItem(`reel-react-${reel.id}`, id); else localStorage.removeItem(`reel-react-${reel.id}`); } catch { /* ignore */ }
    if (id && !liked) { toggleLike(); }
    if (!id && liked) { toggleLike(); return; }
    if (user && !reel.id.startsWith("local-") && id) {
      setDoc(doc(db, "posts", reel.id, "likes", user.uid), { userId: user.uid, createdAt: Date.now(), emoji: id }).catch(() => {});
    }
  };

  const handleError = () => {
    // the phone-friendly copy may not exist yet: fall back to the original file
    if (reel.original && !useOriginal) {
      setUseOriginal(true);
      setRetryKey((key) => key + 1);
      return;
    }
    if (autoRetryCountRef.current < MAX_AUTO_RETRIES) {
      autoRetryCountRef.current += 1;

      setTimeout(() => {
        setRetryKey((key) => key + 1);
      }, 800);
    } else {
      setFailed(true);
    }
  };

  const manualRetry = () => {
    autoRetryCountRef.current = 0;
    setFailed(false);
    setRetryKey((key) => key + 1);
  };

  // thin progress line at the bottom, updated without re-rendering
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const t = () => { if (barRef.current && v.duration) barRef.current.style.width = `${Math.min(100, (v.currentTime / v.duration) * 100)}%`; };
    v.addEventListener("timeupdate", t);
    return () => v.removeEventListener("timeupdate", t);
  }, [shouldLoad, retryKey]);

  // subtitles: show the line whose time has come (times are saved against the original video)
  useEffect(() => {
    const subs: { t: number; x: string }[] | undefined = reel.extra?.subs;
    const v = videoRef.current;
    if (!subs?.length || !v) { setSubLine(""); return; }
    const off = reel.extra?.trimStart || 0;
    const tick = () => {
      const now = (v.currentTime + off) * 10;
      let cur = "";
      for (let i = 0; i < subs.length; i++) {
        const end = i + 1 < subs.length ? subs[i + 1].t : subs[i].t + 40;
        if (now >= subs[i].t && now < Math.min(end, subs[i].t + 60)) { cur = subs[i].x; break; }
      }
      setSubLine((p) => (p === cur ? p : cur));
    };
    v.addEventListener("timeupdate", tick);
    return () => v.removeEventListener("timeupdate", tick);
  }, [shouldLoad, retryKey, reel.id]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full snap-start snap-always shrink-0 bg-black flex items-center justify-center overflow-hidden"
    >
      {failed ? (
        <button
          onClick={manualRetry}
          className="text-white/70 text-sm px-6 text-center flex flex-col items-center gap-2"
        >
          <span className="text-3xl">↻</span>
          <span>Couldn't load this reel. Tap to retry.</span>
        </button>
      ) : shouldLoad ? (
        <video
          key={retryKey}
          ref={videoRef}
          src={useOriginal && reel.original ? reel.original : reel.src}
          poster={reel.poster}
          className={`w-full h-full select-none ${cover ? "object-cover" : "object-contain"}`}
          style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
          loop
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setCover(v.videoWidth / v.videoHeight < 0.8); }}
          onClick={onTap}
          onPointerDown={holdStart}
          onPointerUp={holdEnd}
          onPointerCancel={holdEnd}
          onPointerLeave={holdEnd}
          onContextMenu={(e) => e.preventDefault()}
          onError={handleError}
        />
      ) : (
        <div className="w-full h-full bg-black" />
      )}

      {reel.extra?.overlayText && shouldLoad && !failed && (
        <div className={`absolute left-4 right-4 pointer-events-none text-center z-10 ${reel.extra.overlayPos === "top" ? "top-24" : reel.extra.overlayPos === "middle" ? "top-1/2 -translate-y-1/2" : "bottom-44"}`}>
          <span className="inline-block max-w-full rounded-xl bg-black/45 px-3 py-1.5 text-white text-xl font-bold leading-snug drop-shadow-lg break-words">{reel.extra.overlayText}</span>
        </div>
      )}
      {subLine && shouldLoad && !failed && (
        <div className="absolute left-4 right-4 bottom-28 pointer-events-none text-center z-10">
          <span className="inline-block max-w-full rounded-lg bg-black/60 px-3 py-1 text-white text-base font-semibold leading-snug break-words">{subLine}</span>
        </div>
      )}
      {covered && (
        <div className="absolute inset-0 z-30 backdrop-blur-3xl bg-black/80 flex flex-col items-center justify-center text-white text-center px-8 gap-3">
          <span className="text-4xl">⚠️</span>
          <p className="font-bold">Sensitive content</p>
          <p className="text-sm text-white/70">The creator marked this reel as sensitive.</p>
          <button onClick={() => setReveal(true)} className="rounded-full bg-white text-black font-semibold px-5 py-2">Watch anyway</button>
          <button onClick={() => onNotInterested(reel.id)} className="text-sm underline text-white/70">Not interested</button>
        </div>
      )}
      {fast && (
        <span className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none text-white font-semibold text-sm bg-black/50 rounded-full px-3 py-1">⏩ 2x</span>
      )}
      {heart && (
        <span
          key={heart.k}
          className="absolute pointer-events-none text-7xl drop-shadow-lg animate-ping"
          style={{ left: heart.x - 36, top: heart.y - 48 }}
        >
          ❤️
        </span>
      )}
      {shouldLoad && !failed && (
        <>
          <div className="absolute inset-x-0 top-0 h-28 pointer-events-none bg-gradient-to-b from-black/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-56 pointer-events-none bg-gradient-to-t from-black/70 to-transparent" />
        </>
      )}
      {paused && shouldLoad && !failed && (
        <span className="absolute inset-0 m-auto h-20 w-20 pointer-events-none rounded-full bg-black/40 text-white text-4xl flex items-center justify-center">▶</span>
      )}
      {shouldLoad && !failed && (
        <button onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="absolute top-16 right-4 z-20 h-9 w-9 rounded-full bg-black/45 text-white text-base flex items-center justify-center">
          {muted ? "🔇" : "🔊"}
        </button>
      )}
      {shouldLoad && !failed && (
        <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-white/25 pointer-events-none z-20"><div ref={barRef} className="h-full bg-white" style={{ width: "0%" }} /></div>
      )}

      {(reel.caption || reel.userName) && (
        <div className="absolute left-4 bottom-8 right-20 text-white drop-shadow-lg">
          {reel.userName && (
            <div className="flex items-center gap-3 mb-1">
              <p
                className="font-semibold cursor-pointer"
                onClick={() => reel.userId && setLocation(`/user/${reel.userId}`)}
              >
                @{reel.userName}<VerifiedBadge uid={reel.userId} size={15} />
              </p>
              {user && reel.userId && !isOwn && !followingIds.includes(reel.userId) && (
                <button
                  onClick={async () => {
                    onFollowed(reel.userId!); signal(reel, SIG.follow);
                    const res = await followUser(user.uid, reel.userId!).catch(() => null);
                    if (res) notify(reel.userId!, user.uid, res === "requested" ? "request" : "follow");
                  }}
                  className="border border-white rounded-lg px-3 py-0.5 text-sm font-semibold"
                >
                  Follow
                </button>
              )}
            </div>
          )}

          <p className="text-sm">
            {(reel.caption || "").split(/(#[\p{L}\p{N}_]+)/u).map((part, i) =>
              part.startsWith("#") ? (
                <button
                  key={i}
                  onClick={() => { try { sessionStorage.setItem("search-q", part); } catch { /* ignore */ } setLocation("/search"); }}
                  className="font-semibold text-sky-300"
                >
                  {part}
                </button>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </p>
          {(reel.extra?.location || reel.extra?.aiLabel || reel.extra?.audioName || reel.extra?.naat || reel.extra?.link || reel.extra?.tagged?.length) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
              {reel.extra?.location && <span className="bg-black/40 rounded-full px-2 py-0.5">📍 {reel.extra.location}</span>}
              {reel.extra?.aiLabel && <span className="bg-black/40 rounded-full px-2 py-0.5">✨ AI info</span>}
              {reel.extra?.naat?.title ? <span className="bg-black/40 rounded-full px-2 py-0.5"><button onClick={() => { try { setLocation(`/sound?u=${encodeURIComponent(reel.extra.naat.url)}&t=${encodeURIComponent(reel.extra.naat.title)}`); } catch { /* ignore */ } }} className="underline-offset-2">🎵 {reel.extra.naat.title}</button> <button onClick={() => reportNaat(reel.extra.naat)} aria-label="Report this naat" className="ml-1 opacity-70">⚑</button></span> : reel.extra?.audioName && <span className="bg-black/40 rounded-full px-2 py-0.5">🎵 {reel.extra.audioName}</span>}
              {reel.extra?.link && /^https?:\/\//.test(reel.extra.link) && (
                <a href={reel.extra.link} target="_blank" rel="noopener noreferrer" className="bg-black/40 rounded-full px-2 py-0.5 text-sky-300 max-w-[60vw] truncate">🔗 {reel.extra.link.replace(/^https?:\/\//, "")}</a>
              )}
              {(reel.extra?.tagged || []).map((t: any) => (
                <button key={t.uid} onClick={() => setLocation(`/user/${t.uid}`)} className="bg-black/40 rounded-full px-2 py-0.5">👤 {t.name}</button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-4 text-white">
        <div className="relative flex flex-col items-center">
          {pickOpen && (
            <div className="absolute right-12 bottom-0 w-max">
              <ReactionPicker dark mine={myReaction} onClose={() => setPickOpen(false)} onPick={chooseReaction} />
            </div>
          )}
        <button onClick={() => { if (!pickOpen) toggleLike(); }} {...likeHold} onDoubleClick={undefined} className="flex flex-col items-center select-none" aria-label="Like (hold to react)">
          <span className="text-3xl drop-shadow-lg">{liked ? (myReaction ? <ReactionGlyph id={myReaction} size={34} /> : "❤️") : "🤍"}</span>
          {isCommunity && !(reel.extra?.hideLikes && !isOwn) && <span className="text-xs drop-shadow">{compact(counts.likes)}</span>}
        </button>
        </div>

        {isCommunity && (
          <button onClick={() => { if (!reel.extra?.commentsOff) setShowComments(true); signal(reel, SIG.comment); }} className={`flex flex-col items-center ${reel.extra?.commentsOff ? "opacity-40" : ""}`} aria-label="Comments">
            <span className="text-3xl drop-shadow-lg">💬</span>
            <span className="text-xs drop-shadow">{reel.extra?.commentsOff ? "Off" : compact(counts.comments)}</span>
          </button>
        )}

        {isCommunity && (
          <button
            onClick={() => { setShowShare(true); signal(reel, SIG.share); }}
            className="flex flex-col items-center"
            aria-label="Share"
          >
            <span className="text-3xl drop-shadow-lg">📤</span>
            {!(reel.extra?.hideShares && !isOwn) && <span className="text-xs drop-shadow">{compact(counts.shares)}</span>}
          </button>
        )}

        {isCommunity && (
          <button
            onPointerDown={() => { heldSave.current = false; holdSave.current = setTimeout(() => { heldSave.current = true; if (user) { if (!saved) { toggleSaved(reel.id); savePostCloud(user.uid, reel.id).catch(() => {}); } setShowCols(true); } }, 450); }}
            onPointerUp={() => { if (holdSave.current) clearTimeout(holdSave.current); }}
            onPointerLeave={() => { if (holdSave.current) clearTimeout(holdSave.current); }}
            onClick={() => {
              if (heldSave.current) return;
              const next = toggleSaved(reel.id);
              if (next && !isOwn) signal(reel, SIG.save);
              if (user) {
                setSaveMarker(reel.id, user.uid, next);
                setCounts((c) => ({ ...c, saves: Math.max(0, c.saves + (next ? 1 : -1)) }));
                if (next) { savePostCloud(user.uid, reel.id).catch(() => {}); setSaveToast(true); setTimeout(() => setSaveToast(false), 3500); }
                else { unsavePostCloud(user.uid, reel.id).catch(() => {}); setSaveToast(false); }
              }
            }}
            className="flex flex-col items-center"
            aria-label="Save"
          >
            <span className="text-3xl drop-shadow-lg">{saved ? "🔖" : "📑"}</span>
            <span className="text-xs drop-shadow">{compact(counts.saves)}</span>
          </button>
        )}

        <button onClick={toggleMute} className="flex flex-col items-center" aria-label="Mute">
          <span className="text-2xl drop-shadow-lg">{muted ? "🔇" : "🔊"}</span>
        </button>

        {isCommunity && (
          <div className="relative">
            {rep && <ReportSheet target={rep} onClose={() => setRep(null)} />}
            {tipOpen && <TipSheet to={{ id: reel.userId || "", name: reel.userName || "Creator" }} postId={reel.id} onClose={() => setTipOpen(false)} />}
            <button onClick={() => setMenu((m) => !m)} className="text-2xl drop-shadow-lg" aria-label="More">⋯</button>
            {menu && (
              <div className="absolute right-0 bottom-9 z-20 bg-black/85 rounded-lg overflow-hidden text-sm whitespace-nowrap">
                {isOwn && (
                  <button onClick={() => { setMenu(false); setCSet(true); }} className="block w-full text-left px-4 py-2.5">
                    🛡 Comment filter
                  </button>
                )}
                {isOwn && onDelete && (
                  <button onClick={() => { setMenu(false); onDelete(reel); }} className="block w-full text-left px-4 py-2.5 text-red-400">
                    🗑 Delete
                  </button>
                )}
                {!isOwn && reel.userId && (
                  <button onClick={() => { setMenu(false); setTipOpen(true); }} className="block w-full text-left px-4 py-2.5 text-emerald-300">
                    💚 Send a tip
                  </button>
                )}
                {!isOwn && (
                  <button onClick={() => { setMenu(false); setRep({ kind: "reel", targetId: reel.id, ownerId: reel.userId || "", ownerName: reel.userName, preview: reel.caption || "" }); }} className="block w-full text-left px-4 py-2.5 text-red-300">
                    ⚑ Report
                  </button>
                )}
                {!isOwn && (
                  <button onClick={() => { setMenu(false); onNotInterested(reel.id); }} className="block w-full text-left px-4 py-2.5">
                    ✕ Not interested
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {saveToast && (
        <div className="absolute bottom-24 left-3 right-3 z-30 flex items-center justify-between rounded-xl bg-black/80 text-white px-4 py-3 text-sm">
          <span>Saved</span>
          <button onClick={() => { setSaveToast(false); setShowCols(true); }} className="font-semibold text-sky-400">Add to collection</button>
        </div>
      )}
      {showCols && <CollectionSheet postId={reel.id} onClose={() => setShowCols(false)} onUnsaved={() => { if (user) setSaveMarker(reel.id, user.uid, false); }} />}
      {showShare && (
        <ShareSheet
          reel={reel}
          onClose={() => setShowShare(false)}
          onShared={async (recipients) => {
            if (!user || !recipients.length) return;
            // the share count is the number of people it was shared with
            await recordShares(reel.id, user.uid, recipients);
            const n = await countOf(["posts", reel.id, "shares"]);
            setCounts((c) => ({ ...c, shares: n || c.shares + recipients.length }));
          }}
        />
      )}

      {cSet && user && <CommentSettings uid={user.uid} onClose={() => setCSet(false)} />}
      {showComments && (
        <CommentsSheet postId={reel.id} postOwnerId={reel.userId} thumb={reel.poster} onClose={() => setShowComments(false)} />
      )}
    </div>
  );
}

function AdItem({ ad }: { ad: Ad }) {
  const [, go] = useLocation();
  const cta = ad.goal === "profile" ? "Visit profile" : ad.goal === "message" ? "Message" : "Learn more";
  const act = () => {
    if (ad.goal === "profile") go(`/user/${ad.ownerId}`);
    else if (ad.goal === "message") go(`/chat/${ad.ownerId}`);
    else if (safeUrl(ad.link)) window.open(safeUrl(ad.link), "_blank", "noopener,noreferrer");
  };
  return (
    <div className="relative w-full h-full snap-start snap-always shrink-0 bg-black flex items-center justify-center overflow-hidden">
      {ad.mediaType === "video" ? (
        <video src={ad.mediaUrl} className="h-full w-full object-contain" autoPlay muted loop playsInline />
      ) : (
        <img loading="lazy" decoding="async" src={ad.mediaUrl} alt="" className="h-full w-full object-contain" />
      )}
      <div className="absolute left-4 right-20 bottom-8 text-white drop-shadow-lg">
        <span className="inline-block text-xs bg-white/25 rounded px-2 py-0.5 mb-2">Sponsored</span>
        <p className="font-semibold">{ad.title}</p>
        {ad.text && <p className="text-sm opacity-90">{ad.text}</p>}
        {(ad.link || ad.goal === "profile" || ad.goal === "message") && (
          <button onClick={act} className="mt-3 rounded-lg bg-primary text-primary-foreground px-5 py-2 font-semibold">
            {cta}
          </button>
        )}
      </div>
    </div>
  );
}

// remembers which accounts are private for 5 minutes, so refreshing reels does not re-read every profile
const privCache = new Map<string, { v: boolean; t: number }>();

export default function Reels() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const [hidden, setHidden] = useState<string[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [tab, setTab] = useState<"reels" | "friends" | "trending">("reels");
  const [trendIds, setTrendIds] = useState<string[] | null>(null);
  const prefs = usePrefs();

  useEffect(() => {
    if (!user) return;
    getFollowingIds(user.uid).then(setFollowingIds).catch(() => {});
    getRelations(user.uid).then((r) => setHidden([...r.blocked, ...r.muted])).catch(() => {});
  }, [user?.uid]);

  const handleDelete = async (reel: Reel) => {
    if (!user || !confirm("Delete this reel? This cannot be undone.")) return;
    try {
      await deletePost(reel.id, user.uid, reel.original);
      setCommunityReels((r) => r.filter((x) => x.id !== reel.id));
    } catch (e: any) {
      alert(e?.message || "Could not delete the reel.");
    }
  };

  const [communityReels, setCommunityReels] = useState<Reel[]>([]);
  const [seed, setSeed] = useState(0);
  const [tick, setTick] = useState(0); // bumps every few reels so the feed learns while you scroll
  const frontier = useRef(0);
  const shownIds = useRef<string[]>([]);
  const lastSeed = useRef(0);
  const actCount = useRef(0);
  const onActive = (id: string) => {
    frontier.current = Math.max(frontier.current, shownIds.current.indexOf(id));
    if (++actCount.current % 4 === 0) setTick((n) => n + 1);
  };
  const [privateOwners, setPrivateOwners] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [startId, setStartId] = useState<string | null>(() => {
    try {
      const v = sessionStorage.getItem("reel-start") || new URLSearchParams(window.location.search).get("reel");
      sessionStorage.removeItem("reel-start");
      return v;
    } catch {
      return null;
    }
  });
  const [ads, setAds] = useState<Ad[]>([]);
  useEffect(() => {
    getActiveAds().then((list) => {
      const mine = deviceInfo().country;
      // country-targeted ads only for people in that country; bigger daily budgets appear more often
      const ok = list.filter((a) => a.audience !== "country" || !a.country || a.country === mine);
      setAds(ok.flatMap((a) => Array(Math.min(5, Math.max(1, Math.round((a.dailyBudget || 50) / 50)))).fill(a)));
    }).catch(() => {});
  }, [seed]);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [tab]);
  const touchY = useRef<number | null>(null);
  const lastWheel = useRef(0);

  const refresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    setStartId(null);
    setSeed((n) => n + 1);
    scrollRef.current?.scrollTo({ top: 0 });
    setTimeout(() => setRefreshing(false), 1200);
  };

  useEffect(() => {
    let active = true;

    async function loadCommunityPosts() {
      try {
        const posts = await getPosts();

        if (!active) return;

        const firebaseReels: Reel[] = posts
          .filter(
            (post: any) =>
              typeof post.videoUrl === "string" &&
              post.videoUrl.length > 0 &&
              !post.archived &&
              (!post.publishAt || post.publishAt <= Date.now() || post.userId === user?.uid) &&
              !hidden.includes(post.userId)
          )
          .map((post: any) => ({
            id: post.id,
            at: postTime(post.createdAt),
            src: optimizedVideoUrl(post.videoUrl, { s: post.trimStart, e: post.trimEnd }),
            original: post.videoUrl,
            poster: postThumbnail(post),
            caption: post.caption || "",
            userName: post.userName || "Learn Islam User",
            userId: post.userId,
            extra: { audience: post.audience, location: post.location, link: post.link, audioName: post.audioName, aiLabel: post.aiLabel, hideLikes: post.hideLikes, hideShares: post.hideShares, commentsOff: post.commentsOff, tagged: post.tagged, naat: post.naat, publishAt: post.publishAt, overlayText: post.overlayText, overlayPos: post.overlayPos, sensitive: post.sensitive, subs: post.subs, trimStart: post.trimStart },
          }));

        setCommunityReels(firebaseReels);
        // find which owners have a private account (their reels are only for followers)
        const owners = Array.from(new Set(firebaseReels.map((r) => r.userId).filter(Boolean))) as string[];
        const privs: string[] = [];
        await Promise.all(
          owners.map(async (id) => {
            try {
              const c = privCache.get(id);
              if (c && Date.now() - c.t < 5 * 60000) { if (c.v) privs.push(id); return; }
              const v = !!((await getDoc(doc(db, "users", id))).data() as any)?.isPrivate;
              privCache.set(id, { v, t: Date.now() });
              if (v) privs.push(id);
            } catch { /* ignore */ }
          })
        );
        if (active) setPrivateOwners(privs);
      } catch (error) {
        console.error("Could not load community posts:", error);
      }
    }

    loadCommunityPosts();

    return () => {
      active = false;
    };
  }, [hidden.join(","), seed]);

  // random order, fixed until the next refresh; the reel opened from a profile / just uploaded goes first
  const ordered = useMemo(() => {
    let shuffled = rankForYou(communityReels.map((r) => ({ ...r, at: r.at || 0 })), followingIds, user?.uid) as Reel[];
    if (lastSeed.current !== seed) { lastSeed.current = seed; frontier.current = 0; shownIds.current = []; actCount.current = 0; }
    // keep what is already on screen (and the next 2) in place, only the reels further down are re-chosen from what you just did
    if (shownIds.current.length && tick > 0) {
      const keep = shownIds.current.slice(0, frontier.current + 3).map((id) => shuffled.find((r) => r.id === id)).filter(Boolean) as Reel[];
      const ids = new Set(keep.map((r) => r.id));
      shuffled = [...keep, ...shuffled.filter((r) => !ids.has(r.id))];
    }
    if (startId) {
      const target =
        startId === "mine-latest"
          ? communityReels.find((r) => user && r.userId === user.uid)
          : communityReels.find((r) => r.id === startId);
      if (target) { const o = [target, ...shuffled.filter((r) => r.id !== target.id)]; shownIds.current = o.map((r) => r.id); return o; }
    }
    shownIds.current = shuffled.map((r) => r.id);
    return shuffled;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [communityReels, seed, startId, user?.uid, followingIds.length, tick]);
  // learn how well the newest reels are doing, then refresh the order below the current reel
  useEffect(() => {
    if (!communityReels.length) return;
    warmQuality(communityReels.map((r) => ({ id: r.id, userId: r.userId, at: r.at || 0 }))).then((d) => { if (d) setTick((n) => n + 1); }).catch(() => {});
  }, [communityReels.length, seed]);
  useEffect(() => {
    if (tab !== "trending") return;
    let on = true; setTrendIds(null);
    rankTrending(communityReels.map((r) => ({ id: r.id, userId: r.userId, at: r.at || 0 }))).then((l) => { if (on) setTrendIds(l.map((x) => x.id)); }).catch(() => { if (on) setTrendIds([]); });
    return () => { on = false; };
  }, [tab, communityReels.length, seed]);

  const allReels = ordered
    .filter((r) => !prefs.notInterested.includes(r.id))
    .filter((r) => !r.userId || !privateOwners.includes(r.userId) || r.userId === user?.uid || followingIds.includes(r.userId))
    .filter((r) => r.extra?.audience !== "followers" || !r.userId || r.userId === user?.uid || followingIds.includes(r.userId))
    .filter((r) => tab !== "friends" || (r.userId && followingIds.includes(r.userId)));
  const shownReels = tab === "trending" ? (trendIds || []).map((id) => allReels.find((r) => r.id === id)).filter(Boolean) as Reel[] : allReels;

  return (
    <div className="relative h-full w-full bg-black">
      <button
        onClick={() => setLocation("/create-post")}
        className="absolute top-4 right-4 z-50 flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2.5 font-semibold shadow-lg"
      >
        <Plus className="w-5 h-5" />
        Create
      </button>

      <div className="absolute top-4 left-4 z-50 flex gap-5 text-lg font-semibold drop-shadow-lg">
        {(["reels", "trending", "friends"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? "text-white" : "text-white/50"}>
            {t === "reels" ? "Reels" : t === "trending" ? "🔥 Trending" : "Friends"}
          </button>
        ))}
      </div>

      {refreshing && (
        <div className="absolute top-16 left-0 right-0 z-40 text-center text-white/80 text-sm">Refreshing reels…</div>
      )}

      <div
        ref={scrollRef}
        onTouchStart={(e) => { touchY.current = scrollRef.current && scrollRef.current.scrollTop <= 2 ? e.touches[0].clientY : null; }}
        onTouchEnd={(e) => {
          if (touchY.current !== null && e.changedTouches[0].clientY - touchY.current > 160 && (scrollRef.current?.scrollTop ?? 1) <= 2) refresh();
          touchY.current = null;
        }}
        onWheel={(e) => {
          if (e.deltaY < -40 && (scrollRef.current?.scrollTop ?? 1) <= 0 && Date.now() - lastWheel.current > 1500) {
            lastWheel.current = Date.now();
            refresh();
          }
        }}
        style={{ overscrollBehaviorY: "contain", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" } as React.CSSProperties}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory bg-black"
      >
        {shownReels.length === 0 && tab === "friends" && (
          <p className="text-white/70 text-center pt-40 px-8">
            Reels from people you follow will show up here. Follow someone from the Reels tab.
          </p>
        )}
        {shownReels.length === 0 && tab === "reels" && (
          <p className="text-white/70 text-center pt-40 px-8">No reels yet. Tap Create to post the first one, or pull down to refresh.</p>
        )}
        {tab === "trending" && trendIds === null && <p className="text-white/70 text-center pt-40 px-8">Finding what is trending…</p>}
        {tab === "trending" && trendIds && shownReels.length === 0 && <p className="text-white/70 text-center pt-40 px-8">Nothing is trending yet. Like and comment on reels to make them trend.</p>}
        {shownReels.map((reel, i) => (
          <Fragment key={reel.id}>
            <ReelItem
              reel={reel}
              isOwn={!!user && reel.userId === user.uid}
              onDelete={handleDelete}
              followingIds={followingIds}
              onFollowed={(uid) => setFollowingIds((f) => [...f, uid])}
              onActive={onActive}
              onNotInterested={(id) => { const r = communityReels.find((x) => x.id === id); if (r) signal(r, SIG.no); setPrefs({ notInterested: [...prefs.notInterested, id] }); }}
            />
            {tab === "reels" && ads.length > 0 && (i + 1) % 4 === 0 && <AdItem ad={ads[Math.floor(i / 4) % ads.length]} />}
          </Fragment>
        ))}
      </div>
    </div>
  );
            }
