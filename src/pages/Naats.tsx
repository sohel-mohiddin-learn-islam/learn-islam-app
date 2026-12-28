import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import PageHero from "@/components/PageHero";
import { getNaats, type Naat } from "@/lib/storyTools";

export default function Naats() {
  const [, setLocation] = useLocation();
  const [list, setList] = useState<Naat[] | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { getNaats().then(setList); return () => { audioRef.current?.pause(); }; }, []);

  const shown = useMemo(() => (list || []).filter((n) => !q.trim() || `${n.title} ${n.artist}`.toLowerCase().includes(q.trim().toLowerCase())), [list, q]);

  const play = (n: Naat) => {
    if (playing === n.id) { audioRef.current?.pause(); setPlaying(null); return; }
    audioRef.current?.pause();
    const a = new Audio(n.url); audioRef.current = a;
    a.onended = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
    setPlaying(n.id);
  };
  const useInReel = (n: Naat) => { try { sessionStorage.setItem("li_use_naat", JSON.stringify({ title: n.title, url: n.url })); } catch { /* ignore */ } setLocation("/create-post"); };
  const share = async (n: Naat) => {
    const text = `🎵 ${n.title} — ${n.artist}\nListen on Learn Islam: https://sohel-mohiddin-learn-islam.github.io/learn-islam-app/`;
    try { if (navigator.share) await navigator.share({ title: n.title, text }); else { await navigator.clipboard.writeText(text); alert("Link copied"); } } catch { /* cancelled */ }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 pb-24">
      <PageHero tone="indigo" title="Naat library" arabic="نَعْت" subtitle="Listen to naats on Learn Islam, read the lyrics, and use them in your reels and stories." />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search naat" className="w-full rounded-full bg-muted px-4 py-3 my-4" />
      {list === null && <p className="text-center text-foreground/60">Loading…</p>}
      {list && shown.length === 0 && <p className="text-center text-foreground/60 py-10">{list.length ? "No naat found." : "New naats are coming soon, in shā’ Allāh."}</p>}
      {shown.map((n) => (
        <div key={n.id} className="rounded-2xl border border-border bg-card p-3 mb-3">
          <div className="flex items-center gap-3">
            <button onClick={() => play(n)} aria-label={playing === n.id ? "Pause" : "Play"} className="h-12 w-12 shrink-0 rounded-full bg-primary text-primary-foreground text-xl">{playing === n.id ? "⏸" : "▶"}</button>
            <div className="min-w-0 flex-1"><p className="font-semibold truncate">{n.title}</p><p className="text-xs text-foreground/60 truncate">{n.artist}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3 text-sm">
            <button onClick={() => useInReel(n)} className="rounded-full bg-primary/10 text-primary px-3 py-1.5 font-semibold">🎬 Use in reel</button>
            <button onClick={() => share(n)} className="rounded-full bg-muted px-3 py-1.5">📤 Share</button>
            {n.lyrics && <button onClick={() => setOpen(open === n.id ? null : n.id)} className="rounded-full bg-muted px-3 py-1.5">📜 Lyrics</button>}
          </div>
          {open === n.id && n.lyrics && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{n.lyrics}</p>}
        </div>
      ))}
    </div>
  );
}
