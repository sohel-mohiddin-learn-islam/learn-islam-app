import { useEffect, useState, type CSSProperties } from "react";
import { isCard, type Overlay } from "@/lib/storyTools";
import { castVote, myAsk, myVote, sendAsk, voteCounts, type StoryRef } from "@/lib/storyInteract";

/** Who is looking at the story, used by the interactive stickers. Missing in the editor (stickers are only a preview there). */
export type StoryCtx = { ref: StoryRef; uid: string | null; name: string; own: boolean; setPaused: (p: boolean) => void };

export function overlayStyle(o: Overlay): { className: string; style: CSSProperties } {
  if (isCard(o.kind)) return { className: "", style: { width: `${Math.min(92, o.scale * 66)}cqw`, fontSize: `${o.scale * 3.6}cqw`, lineHeight: 1.25, color: "#111" } };
  const size = `${o.scale * 6}cqw`;
  const base: CSSProperties = { fontSize: size, lineHeight: 1.2, color: o.color, textAlign: "center", whiteSpace: "pre-wrap", maxWidth: "88cqw" };
  if (o.kind === "mention") {
    return { className: "rounded-lg px-3 py-1 font-bold bg-white", style: { ...base, color: "#7c3aed", fontSize: `${o.scale * 5}cqw` } };
  }
  if (o.kind === "sticker") {
    if (o.style === "emoji") return { className: "", style: { ...base, fontSize: `${o.scale * 16}cqw` } };
    if (o.style === "pill") return { className: "rounded-full px-4 py-2 font-bold bg-white", style: { ...base, color: "#111", fontSize: `${o.scale * 5}cqw` } };
    // gold arabic calligraphy
    return {
      className: "font-bold",
      style: { ...base, fontFamily: "'Amiri','Noto Naskh Arabic',serif", fontSize: `${o.scale * 9}cqw`, color: "#fcd34d", textShadow: "0 2px 8px rgba(0,0,0,.8)" },
    };
  }
  switch (o.style) {
    case "bold": return { className: "font-black uppercase tracking-wide", style: { ...base, textShadow: "0 2px 6px rgba(0,0,0,.7)" } };
    case "typewriter": return { className: "font-mono px-2 rounded", style: { ...base, background: "rgba(255,255,255,.92)", color: "#111" } };
    case "neon": return { className: "font-bold", style: { ...base, textShadow: `0 0 6px ${o.color}, 0 0 14px ${o.color}, 0 0 28px ${o.color}`, color: "#fff" } };
    case "serif": return { className: "italic", style: { ...base, fontFamily: "Georgia, 'Times New Roman', serif", textShadow: "0 2px 6px rgba(0,0,0,.7)" } };
    case "box": return { className: "font-bold px-3 py-1 rounded-lg", style: { ...base, background: o.color, color: o.color === "#ffffff" || o.color === "#facc15" ? "#111" : "#fff" } };
    case "arabic": return { className: "font-bold", style: { ...base, fontFamily: "'Amiri','Noto Naskh Arabic',serif", fontSize: `${o.scale * 8}cqw`, textShadow: "0 2px 8px rgba(0,0,0,.8)" } };
    default: return { className: "font-semibold", style: { ...base, textShadow: "0 2px 6px rgba(0,0,0,.8)" } };
  }
}

const hms = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(t / 86400), Math.floor((t % 86400) / 3600), Math.floor((t % 3600) / 60), t % 60]; };

/** The look and behaviour of poll / quiz / ask / verse / countdown stickers. */
export function CardBody({ o, ctx }: { o: Overlay; ctx?: StoryCtx }) {
  const [choice, setChoice] = useState<number | null>(null), [counts, setCounts] = useState<number[] | null>(null), [text, setText] = useState(""), [sent, setSent] = useState(false), [now, setNow] = useState(Date.now()), [err, setErr] = useState("");
  const live = !!ctx && !!ctx.uid, n = o.opts?.length || 0;
  const loadCounts = () => ctx && voteCounts(ctx.ref, o.id, n).then(setCounts);
  useEffect(() => {
    if (!ctx || !ctx.uid) return;
    if (o.kind === "poll" || o.kind === "quiz") { myVote(ctx.ref, ctx.uid, o.id).then((c) => { setChoice(c); if (c !== null || ctx.own) loadCounts(); }); }
    if (o.kind === "ask" && !ctx.own) myAsk(ctx.ref, ctx.uid, o.id).then((t) => { if (t) setSent(true); });
  }, [ctx?.ref.id, ctx?.uid]);
  useEffect(() => { if (o.kind !== "countdown") return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [o.kind]);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  if (o.kind === "ayah") {
    return (
      <div className="rounded-2xl px-4 py-3 text-center" style={{ background: "rgba(8,20,16,.72)", color: "#fff" }}>
        <p style={{ fontFamily: "'Amiri','Noto Naskh Arabic',serif", fontSize: "1.9em", color: "#fcd34d", lineHeight: 1.7 }} dir="rtl">{o.text}</p>
        {o.sub && <p style={{ fontSize: ".78em", opacity: .92, marginTop: ".3em" }}>{o.sub}</p>}
      </div>
    );
  }
  if (o.kind === "countdown") {
    const left = (o.target || 0) - now;
    const t = hms(left);
    return (
      <div className="rounded-2xl px-4 py-3 text-center" style={{ background: "linear-gradient(135deg,#5b21b6,#0f766e)", color: "#fff" }}>
        <p style={{ fontWeight: 700, fontSize: "1.05em" }}>⏳ {o.text}</p>
        {left > 0 ? (
          <div className="flex justify-center gap-2 mt-2">
            {["d", "h", "m", "s"].map((l, i) => <div key={l} className="rounded-xl bg-white/20 px-2.5 py-1.5 min-w-[3.2em]"><p style={{ fontWeight: 800, fontSize: "1.4em", lineHeight: 1 }}>{String(t[i]).padStart(2, "0")}</p><p style={{ fontSize: ".6em", opacity: .8 }}>{l === "d" ? "days" : l === "h" ? "hrs" : l === "m" ? "min" : "sec"}</p></div>)}
          </div>
        ) : <p className="mt-1" style={{ fontWeight: 700 }}>🎉 It is time!</p>}
      </div>
    );
  }
  if (o.kind === "ask") {
    return (
      <div className="rounded-2xl overflow-hidden bg-white" onPointerDown={live ? stop : undefined} onClick={live ? stop : undefined}>
        <div className="px-3 py-2 text-center text-white" style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", fontWeight: 700 }}>{o.text || "Ask me anything"}</div>
        <div className="p-2">
          {ctx?.own ? <p className="text-center text-black/60" style={{ fontSize: ".8em" }}>Viewers ask here. Open 👁 to read their questions.</p>
            : sent ? <p className="text-center text-emerald-700" style={{ fontWeight: 600 }}>✅ Sent</p>
            : live ? (
              <div className="flex gap-1">
                <input value={text} onChange={(e) => setText(e.target.value)} onFocus={() => ctx!.setPaused(true)} onBlur={() => ctx!.setPaused(false)} maxLength={200} placeholder="Type here…" className="flex-1 min-w-0 rounded-lg bg-black/5 px-2 py-1.5 outline-none text-black" style={{ fontSize: "inherit" }} />
                <button onClick={async () => { if (!text.trim()) return; try { await sendAsk(ctx!.ref, { uid: ctx!.uid!, name: ctx!.name }, o.id, text); setSent(true); ctx!.setPaused(false); } catch { setErr("Could not send"); } }} className="rounded-lg bg-violet-600 text-white px-3" style={{ fontWeight: 700 }}>Send</button>
              </div>
            ) : <p className="text-center text-black/50">Type here…</p>}
          {err && <p className="text-red-600 text-center" style={{ fontSize: ".75em" }}>{err}</p>}
        </div>
      </div>
    );
  }
  // poll and quiz
  const opts = o.opts || [], showRes = !!ctx && (choice !== null || ctx.own);
  const total = (counts || []).reduce((a, b) => a + b, 0);
  const vote = async (i: number) => {
    if (!ctx?.uid || choice !== null || ctx.own) return;
    setChoice(i);
    try { await castVote(ctx.ref, ctx.uid, o.id, i); setCounts(null); loadCounts(); } catch { setChoice(null); setErr("Could not save your vote"); }
  };
  return (
    <div className="rounded-2xl bg-white p-3" onPointerDown={live ? stop : undefined} onClick={live ? stop : undefined}>
      <p className="text-center text-black" style={{ fontWeight: 700, marginBottom: ".5em" }}>{o.kind === "quiz" ? "🧠 " : ""}{o.text}</p>
      <div className="space-y-1.5">
        {opts.map((t, i) => {
          const pct = total ? Math.round(((counts?.[i] || 0) / total) * 100) : 0;
          const isRight = o.kind === "quiz" && o.correct === i, isMine = choice === i;
          const bg = showRes ? (o.kind === "quiz" ? (isRight ? "#bbf7d0" : isMine ? "#fecaca" : "#f1f5f9") : isMine ? "#ddd6fe" : "#f1f5f9") : "#f1f5f9";
          return (
            <button key={i} disabled={!live || showRes} onClick={() => vote(i)} className="relative w-full overflow-hidden rounded-xl text-left px-3 py-2 text-black" style={{ background: bg, fontWeight: isMine ? 700 : 500 }}>
              {showRes && counts && <span className="absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: o.kind === "quiz" ? (isRight ? "#4ade8066" : "#00000011") : "#8b5cf655" }} />}
              <span className="relative flex items-center gap-2"><span className="flex-1">{t}</span>{showRes && counts && <span style={{ fontSize: ".85em" }}>{pct}%</span>}{showRes && o.kind === "quiz" && isRight && <span>✓</span>}</span>
            </button>
          );
        })}
      </div>
      {showRes && counts && <p className="text-center text-black/50 mt-1.5" style={{ fontSize: ".7em" }}>{total} vote{total === 1 ? "" : "s"}</p>}
      {err && <p className="text-red-600 text-center" style={{ fontSize: ".75em" }}>{err}</p>}
    </div>
  );
}

/** Overlays on top of a story (used in the viewer). Polls, quizzes and questions can be answered when a viewer context is given. */
export default function OverlayLayer({ overlays, onMention, ctx }: { overlays: Overlay[]; onMention?: (uid: string) => void; ctx?: StoryCtx }) {
  return (
    <>
      {overlays.map((o) => {
        const s = overlayStyle(o);
        const card = isCard(o.kind), tap = ["poll", "quiz", "ask"].includes(o.kind) && !!ctx;
        return (
          <div
            key={o.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${s.className} ${o.kind === "mention" || tap ? "cursor-pointer pointer-events-auto" : "pointer-events-none"}`}
            style={{ left: `${o.x}%`, top: `${o.y}%`, ...s.style }}
            onClick={o.kind === "mention" && o.uid ? (e) => { e.stopPropagation(); onMention?.(o.uid!); } : undefined}
          >
            {card ? <CardBody o={o} ctx={ctx} /> : o.kind === "mention" ? `@${o.text}` : o.text}
          </div>
        );
      })}
    </>
  );
}
