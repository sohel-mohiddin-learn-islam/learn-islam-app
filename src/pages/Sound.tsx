import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { postThumbnail } from "@/lib/posts";

// All reels that use the same naat / sound.
export default function Sound() {
  const [, setLocation] = useLocation();
  const q = new URLSearchParams(window.location.search);
  const url = q.get("u") || "";
  const title = q.get("t") || "Naat";
  const [posts, setPosts] = useState<any[] | null>(null);

  useEffect(() => {
    if (!url) { setPosts([]); return; }
    getDocs(query(collection(db, "posts"), where("naat.url", "==", url), limit(60)))
      .then((s) => {
        const now = Date.now();
        const list = s.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) }))
          .filter((p) => p.videoUrl && !p.archived && p.audience !== "followers" && (!p.publishAt || p.publishAt <= now))
          .sort((a, b) => (b.createdAt?.seconds || b.createdAt || 0) - (a.createdAt?.seconds || a.createdAt || 0));
        setPosts(list);
      })
      .catch((e) => { console.error(e); setPosts([]); });
  }, [url]);

  const open = (id: string) => { try { sessionStorage.setItem("reel-start", id); } catch { /* ignore */ } setLocation("/reels"); };
  const useSound = () => { try { sessionStorage.setItem("li_use_naat", JSON.stringify({ title, url })); } catch { /* ignore */ } setLocation("/create-post"); };

  return (
    <div className="min-h-full pb-10">
      <div className="flex items-center gap-3 px-4 py-3 sticky top-0 z-10 bg-background/90 backdrop-blur">
        <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-lg" aria-label="Back">←</button>
        <h1 className="font-semibold truncate">🎵 {title}</h1>
      </div>
      <div className="px-4">
        <p className="text-sm text-foreground/60 mb-3">{posts === null ? "Loading…" : `${posts.length} reel${posts.length === 1 ? "" : "s"} with this naat`}</p>
        <button onClick={useSound} className="w-full rounded-2xl py-3 font-bold text-black mb-4" style={{ background: "linear-gradient(135deg,#34d399,#a7f3d0)" }}>🎬 Use this sound</button>
        <div className="grid grid-cols-3 gap-1">
          {(posts || []).map((p) => (
            <button key={p.id} onClick={() => open(p.id)} className="relative aspect-[9/16] bg-muted overflow-hidden rounded">
              <img loading="lazy" decoding="async" src={postThumbnail(p)} alt="" className="w-full h-full object-cover" />
              <span className="absolute bottom-1 left-1 text-[11px] text-white drop-shadow truncate max-w-full">{p.userName}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
