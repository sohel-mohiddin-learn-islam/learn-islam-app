import { useEffect, useRef, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import { safeUrl } from "@/lib/safeUrl";
import { kindOf, type ChatMedia } from "@/lib/chatMedia";
import type { Message } from "@/lib/chat";

// Android only: while a view-once item is open the screen cannot be captured or recorded (it shows black)
const ScreenSecure = registerPlugin<{ enable(): Promise<void>; disable(): Promise<void> }>("ScreenSecure");

const fmtSize = (b: number) => (b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");

/** 📎 button: gallery (photo / video), audio file, any file, and the "view once" switch. */
export function AttachButton({ onPick, allowOnce, busy, percent }: { onPick: (f: File, once: boolean) => void; allowOnce?: boolean; busy?: boolean; percent?: number }) {
  const [open, setOpen] = useState(false);
  const [once, setOnce] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const choose = (accept: string) => { if (input.current) { input.current.accept = accept; input.current.click(); } };
  const Item = ({ icon, label, accept }: { icon: string; label: string; accept: string }) => (
    <button onClick={() => choose(accept)} className="flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl bg-muted">
      <span className="text-2xl">{icon}</span><span className="text-xs font-medium">{label}</span>
    </button>
  );
  return (
    <>
      <button onClick={() => setOpen(true)} disabled={busy} aria-label="Attach" className={`text-2xl shrink-0 ${busy ? "opacity-60" : ""}`}>{busy ? <span className="text-xs font-semibold">{percent ? `${percent}%` : "…"}</span> : "📎"}</button>
      <input ref={input} type="file" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        setOpen(false);
        const k = kindOf(f);
        onPick(f, allowOnce && once && (k === "image" || k === "video"));
        setOnce(false);
      }} />
      {open && (
        <div className="fixed inset-0 z-[9000] bg-black/50 flex items-end" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg mx-auto bg-background rounded-t-3xl p-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <p className="font-semibold mb-3">Send</p>
            <div className="flex gap-2 mb-3">
              <Item icon="🖼️" label="Photo / Video" accept="image/*,video/*" />
              <Item icon="🎵" label="Audio" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" />
              <Item icon="📄" label="File" accept="*/*" />
            </div>
            {allowOnce && (
              <button onClick={() => setOnce((v) => !v)} className="w-full flex items-center gap-3 py-2 text-left">
                <span className="text-xl">🔒</span>
                <span className="flex-1"><span className="block font-medium">View once</span><span className="block text-xs text-foreground/60">Photo or video that disappears after it is opened</span></span>
                <span className={`w-11 h-6 rounded-full p-0.5 transition ${once ? "bg-primary" : "bg-muted-foreground/30"}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${once ? "translate-x-5" : ""}`} /></span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** Full-screen viewer, used for view-once media and for opening photos. */
export function Viewer({ media, once, onClose }: { media: ChatMedia; once?: boolean; onClose: () => void }) {
  const [ready, setReady] = useState(!once);
  useEffect(() => {
    if (!once) return;
    let alive = true;
    ScreenSecure.enable().catch(() => {}).finally(() => { if (alive) setReady(true); });
    return () => { alive = false; ScreenSecure.disable().catch(() => {}); };
  }, [once]);
  if (!ready) return <div className="fixed inset-0 z-[10000] bg-black" />;
  return (
    <div className="fixed inset-0 z-[10000] bg-black flex items-center justify-center" onClick={media.kind === "image" ? onClose : undefined}>
      {media.kind === "image" ? <img loading="lazy" decoding="async" src={media.url} alt="" className="max-w-full max-h-full object-contain select-none" onContextMenu={(e) => e.preventDefault()} />
        : <video src={media.url} autoPlay playsInline controls={!once} controlsList="nodownload noplaybackrate" onEnded={once ? onClose : undefined} className="max-w-full max-h-full" onContextMenu={(e) => e.preventDefault()} />}
      <button onClick={onClose} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 text-white text-xl" aria-label="Close">✕</button>
      {once && <span className="absolute top-5 left-4 text-white/90 text-sm bg-white/15 rounded-full px-3 py-1">🔒 View once · screenshots blocked</span>}
    </div>
  );
}

/** What a message with an attachment looks like in the chat. */
export function MediaBubble({ m, mine, onOpenOnce }: { m: Message; mine: boolean; onOpenOnce: (m: Message) => void }) {
  const [big, setBig] = useState(false);
  const md = m.media!;
  if (m.once) {
    const what = md.kind === "image" ? "Photo" : "Video";
    if (mine) return <span className="inline-flex items-center gap-2 text-sm">🔒 {what} · {m.onceOpened ? "Opened" : "Delivered"}</span>;
    if (m.onceOpened) return <span className="inline-flex items-center gap-2 text-sm opacity-70">🔓 Opened</span>;
    return <button onClick={() => onOpenOnce(m)} className="inline-flex items-center gap-2 font-semibold">🔒 Tap to view {what.toLowerCase()} <span className="text-xs font-normal opacity-70">(once)</span></button>;
  }
  const url = safeUrl(md.url) || "";
  if (md.kind === "image") return (<><img loading="lazy" decoding="async" src={url} alt="" onClick={() => setBig(true)} className="max-h-64 max-w-[70vw] rounded-xl object-cover cursor-pointer" />{big && <Viewer media={md} onClose={() => setBig(false)} />}</>);
  if (md.kind === "video") return <video src={url} controls playsInline preload="metadata" className="max-h-72 max-w-[70vw] rounded-xl" />;
  if (md.kind === "audio") return (<div className="min-w-[200px]"><p className="text-xs opacity-80 mb-1 truncate max-w-[60vw]">🎵 {md.name}</p><audio src={url} controls preload="none" className="w-full max-w-[65vw]" /></div>);
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 min-w-[180px]">
      <span className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center text-xl">📄</span>
      <span className="min-w-0"><span className="block truncate max-w-[50vw] font-medium">{md.name}</span><span className="block text-xs opacity-70">{fmtSize(md.size)} · tap to open</span></span>
    </a>
  );
}
