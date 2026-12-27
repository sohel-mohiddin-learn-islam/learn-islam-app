import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useBackClose } from "@/lib/backButton";
import { getFollowerIds, getFollowingIds, getProfile } from "@/lib/social";
import { reportNaat } from "@/lib/naatReports";
import { COLORS, STICKERS, TEXT_STYLES, getNaats, searchUsers, type Naat, type Overlay, type PickedAudio } from "@/lib/storyTools";
import { getCloseFriendIds, setCloseFriend } from "@/lib/stories";
import { CardBody, overlayStyle } from "./OverlayLayer";
import { COUNTDOWNS, VERSES, nextHijri } from "@/lib/storyInteract";
import { duas } from "@/data/duas";
import { isCard } from "@/lib/storyTools";

export type EditorResult = { overlays: Overlay[]; audio: PickedAudio | null; closeOnly: boolean; startAt?: number };

type Panel = null | "text" | "sticker" | "music" | "mention" | "close" | "interact" | "verse" | "schedule";
type Person = { uid: string; name: string; photo: string | null };

const uid = () => Math.random().toString(36).slice(2, 9);

export default function StoryEditor({
  previewUrl, type, onClose, onPublish,
}: {
  previewUrl: string;
  type: "image" | "video";
  onClose: () => void;
  onPublish: (r: EditorResult) => Promise<void>;
}) {
  useBackClose(onClose);
  const { user } = useAuth();
  const stageRef = useRef<HTMLDivElement>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [audio, setAudio] = useState<PickedAudio | null>(null);
  const [busy, setBusy] = useState(false);
  // polls, quizzes, questions, countdowns
  const [ik, setIk] = useState<"poll" | "quiz" | "ask" | "countdown">("poll"), [iq, setIq] = useState(""), [io, setIo] = useState(["", "", "", ""]), [ic, setIc] = useState(0), [cdDate, setCdDate] = useState("");
  const [vTab, setVTab] = useState<"ayat" | "dua">("ayat"), [dq, setDq] = useState(""), [sched, setSched] = useState("");
  const [error, setError] = useState("");
  const drag = useRef<string | null>(null);

  // text tool state
  const [text, setText] = useState("");
  const [tStyle, setTStyle] = useState("classic");
  const [tColor, setTColor] = useState("#ffffff");

  // mention state
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [results, setResults] = useState<Person[]>([]);

  // music state
  const [naats, setNaats] = useState<Naat[] | null>(null);
  const [preview, setPreview] = useState<string>("");
  const previewAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (panel === "music" && naats === null) getNaats().then(setNaats);
    if (panel !== "music") { previewAudio.current?.pause(); setPreview(""); }
    if (panel === "mention" && people.length === 0 && user) {
      (async () => {
        const ids = Array.from(new Set([...(await getFollowingIds(user.uid).catch(() => [])), ...(await getFollowerIds(user.uid).catch(() => []))])).slice(0, 40);
        const list = await Promise.all(ids.map((id) => getProfile(id).then((p) => ({ uid: id, name: p.displayName, photo: p.photoURL })).catch(() => null)));
        setPeople(list.filter(Boolean) as Person[]);
      })();
    }
  }, [panel]);

  useEffect(() => {
    const t = setTimeout(() => { searchUsers(q).then(setResults).catch(() => setResults([])); }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const add = (o: Omit<Overlay, "id" | "x" | "y" | "scale"> & { scale?: number }) => {
    const n: Overlay = { id: uid(), x: 50, y: 40 + Math.random() * 15, scale: 1, ...o };
    setOverlays((l) => [...l, n]);
    setSel(n.id);
    setPanel(null);
  };

  const move = (e: React.PointerEvent, id: string) => {
    if (drag.current !== id || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(98, Math.max(2, ((e.clientY - r.top) / r.height) * 100));
    setOverlays((l) => l.map((o) => (o.id === id ? { ...o, x, y } : o)));
  };

  const selected = overlays.find((o) => o.id === sel);
  const resize = (d: number) => setOverlays((l) => l.map((o) => (o.id === sel ? { ...o, scale: Math.min(3, Math.max(0.4, o.scale + d)) } : o)));
  const remove = () => { setOverlays((l) => l.filter((o) => o.id !== sel)); setSel(null); };

  // close friends: if the list is empty, open it (with followers) so the person can add people first
  const [cfPeople, setCfPeople] = useState<Person[] | null>(null);
  const [cfIds, setCfIds] = useState<string[]>([]);
  const openCloseFriends = async () => {
    if (!user || busy) return;
    setError("");
    let ids: string[] = [];
    try { ids = await getCloseFriendIds(user.uid); } catch { /* treat as empty */ }
    if (ids.length > 0) return publish(true);
    setCfIds([]);
    setPanel("close");
    setCfPeople(null);
    try {
      const followers = await getFollowerIds(user.uid).catch(() => []);
      const list = await Promise.all(followers.slice(0, 80).map((id) => getProfile(id).then((p) => ({ uid: id, name: p.displayName, photo: p.photoURL })).catch(() => null)));
      setCfPeople(list.filter(Boolean) as Person[]);
    } catch { setCfPeople([]); }
  };
  const toggleClose = async (id: string) => {
    if (!user) return;
    const on = !cfIds.includes(id);
    setCfIds((a) => (on ? [...a, id] : a.filter((x) => x !== id)));
    await setCloseFriend(user.uid, id, on).catch(() => setCfIds((a) => (on ? a.filter((x) => x !== id) : [...a, id])));
  };

  const publish = async (closeOnly: boolean) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const at = sched ? new Date(sched).getTime() : 0;
      if (sched && !(at > Date.now() + 60000)) throw new Error("Pick a time in the future for the scheduled story.");
      await onPublish({ overlays, audio, closeOnly, startAt: at || undefined });
    } catch (e: any) {
      setError(e?.message || "Could not share your story.");
      setBusy(false);
    }
  };

  const tool = (icon: string, label: string, p: Panel) => (
    <button onClick={() => setPanel(p)} aria-label={label} className="w-12 h-12 rounded-full bg-black/55 text-white text-xl flex items-center justify-center">{icon}</button>
  );

  // sound while editing: the video's own sound (unless music is picked) and the picked Naat / audio
  const [soundOff, setSoundOff] = useState(false);
  const stageAudio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    stageAudio.current?.pause();
    stageAudio.current = null;
    if (!audio || panel === "music" || soundOff) return;
    const src = audio.url || (audio.file ? URL.createObjectURL(audio.file) : "");
    if (!src) return;
    const a = new Audio(src);
    a.loop = true;
    a.play().catch(() => {});
    stageAudio.current = a;
    return () => { a.pause(); if (!audio.url) URL.revokeObjectURL(src); };
  }, [audio, panel, soundOff]);

  const playPreview = (n: Naat) => {
    if (preview === n.id) { previewAudio.current?.pause(); setPreview(""); return; }
    previewAudio.current?.pause();
    const a = new Audio(n.url);
    previewAudio.current = a;
    a.play().catch(() => {});
    setPreview(n.id);
  };

  return (
    <div className="fixed inset-0 z-[9998] bg-black text-white flex flex-col">
      <div className="flex-1 min-h-0 m-3 mb-0 rounded-3xl bg-neutral-900 relative overflow-hidden flex items-center justify-center">
        <button onClick={onClose} aria-label="Back" className="absolute top-4 left-4 z-20 w-12 h-12 rounded-full bg-black/55 text-2xl flex items-center justify-center">←</button>
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-3">
          {tool("Aa", "Text", "text")}
          {tool("🕌", "Stickers", "sticker")}
          {tool("🎵", "Naat / music", "music")}
          {tool("📊", "Poll, quiz and questions", "interact")}
          {tool("📖", "Verse or dua", "verse")}
          {tool("@", "Mention", "mention")}
        </div>

        <div
          ref={stageRef}
          className="relative bg-black overflow-hidden"
          style={{ aspectRatio: "9 / 16", height: "100%", maxWidth: "100%", containerType: "inline-size" }}
          onPointerDown={() => setSel(null)}
        >
          {type === "video" ? (
            <video src={previewUrl} className="absolute inset-0 w-full h-full object-cover" autoPlay muted={!!audio || soundOff} loop playsInline />
          ) : (
            <img loading="lazy" decoding="async" src={previewUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          )}

          {overlays.map((o) => {
            const s = overlayStyle(o);
            return (
              <div
                key={o.id}
                onPointerDown={(e) => { e.stopPropagation(); drag.current = o.id; setSel(o.id); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
                onPointerMove={(e) => move(e, o.id)}
                onPointerUp={() => (drag.current = null)}
                className={`absolute -translate-x-1/2 -translate-y-1/2 select-none ${s.className} ${sel === o.id ? "outline outline-2 outline-dashed outline-white/80" : ""}`}
                style={{ left: `${o.x}%`, top: `${o.y}%`, touchAction: "none", ...s.style }}
              >
                {isCard(o.kind) ? <CardBody o={o} /> : o.kind === "mention" ? `@${o.text}` : o.text}
              </div>
            );
          })}

          <button onClick={() => setSoundOff((v) => !v)} aria-label="Sound" className="absolute top-3 left-3 z-20 w-10 h-10 rounded-full bg-black/55 text-white text-lg flex items-center justify-center">{soundOff ? "🔇" : "🔊"}</button>
          {audio && (
            <div className="absolute bottom-3 left-3 right-3 bg-black/60 rounded-full px-4 py-2 text-sm flex items-center gap-2">
              <span>🎵</span><span className="flex-1 truncate">{audio.title}</span>
              <button onClick={() => setAudio(null)} aria-label="Remove music">✕</button>
            </div>
          )}
        </div>

        {selected && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2 bg-black/70 rounded-full px-3 py-2">
            <button onClick={() => resize(-0.2)} className="w-9 h-9 text-xl">−</button>
            <button onClick={() => resize(0.2)} className="w-9 h-9 text-xl">＋</button>
            <button onClick={remove} className="w-9 h-9 text-lg" aria-label="Delete">🗑</button>
          </div>
        )}
      </div>

      {error && <p className="text-red-400 text-sm text-center pt-2 px-4">{error}</p>}
      <div className="flex gap-3 p-3 pb-6">
        <button disabled={busy} onClick={() => publish(false)} className="flex-1 rounded-full bg-white/10 py-4 font-semibold disabled:opacity-50">
          {busy ? "Sharing…" : "Your story"}
        </button>
        <button disabled={busy} onClick={() => setPanel("schedule")} aria-label="Schedule" className={`w-14 rounded-full py-4 ${sched ? "bg-amber-400 text-black" : "bg-white/10"}`}>⏰</button>
        <button disabled={busy} onClick={openCloseFriends} className="flex-1 rounded-full bg-white/10 py-4 font-semibold disabled:opacity-50">
          <span className="inline-block w-5 h-5 rounded-full bg-green-500 mr-2 align-middle text-xs leading-5">★</span>Close Friends
        </button>
      </div>

      {panel && (
        <div className="absolute inset-0 z-30 bg-black/60 flex flex-col justify-end" onClick={() => setPanel(null)}>
          <div className="bg-neutral-900 rounded-t-3xl max-h-[78%] overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/40" />

            {panel === "close" && (
              <>
                <p className="font-semibold text-lg mb-1">Add close friends</p>
                <p className="text-sm text-white/60 mb-3">Your close friends list is empty. Pick people from your followers. Only they will see this story, with a green “Close friends” label.</p>
                {cfPeople === null && <p className="text-white/60 py-4">Loading followers…</p>}
                {cfPeople && cfPeople.length === 0 && <p className="text-white/60 py-4">You have no followers yet. Share your stories normally for now.</p>}
                {cfPeople?.map((p) => {
                  const on = cfIds.includes(p.uid);
                  return (
                    <button key={p.uid} onClick={() => toggleClose(p.uid)} className="w-full flex items-center gap-3 py-2 text-left">
                      <span className="w-10 h-10 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">{p.photo ? <img loading="lazy" decoding="async" src={p.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span>
                      <span className="flex-1 truncate">{p.name}</span>
                      <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs ${on ? "bg-green-500 border-green-500" : "border-white/40"}`}>{on ? "✓" : ""}</span>
                    </button>
                  );
                })}
                <button disabled={!cfIds.length || busy} onClick={() => { setPanel(null); publish(true); }} className="w-full mt-4 rounded-xl bg-green-600 py-3 font-semibold disabled:opacity-40">
                  {cfIds.length ? `Share with ${cfIds.length} close friend${cfIds.length > 1 ? "s" : ""}` : "Select at least one person"}
                </button>
              </>
            )}

            {panel === "text" && (
              <>
                <textarea
                  autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={120} rows={2}
                  placeholder="Type something…" className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-3"
                />
                <div className="flex gap-2 overflow-x-auto mb-3">
                  {TEXT_STYLES.map((s) => (
                    <button key={s.key} onClick={() => setTStyle(s.key)} className={`px-4 py-2 rounded-full whitespace-nowrap border ${tStyle === s.key ? "bg-white text-black border-white" : "border-white/30"}`}>{s.label}</button>
                  ))}
                </div>
                <div className="flex gap-3 mb-4">
                  {COLORS.map((c) => (
                    <button key={c} onClick={() => setTColor(c)} aria-label={c} className={`w-8 h-8 rounded-full border-2 ${tColor === c ? "border-white" : "border-transparent"}`} style={{ background: c, outline: "1px solid rgba(255,255,255,.3)" }} />
                  ))}
                </div>
                <button disabled={!text.trim()} onClick={() => { add({ kind: "text", text: text.trim(), style: tStyle, color: tColor }); setText(""); }} className="w-full rounded-xl bg-white text-black py-3 font-semibold disabled:opacity-40">Add text</button>
              </>
            )}

            {panel === "sticker" && (
              <>
                <p className="font-semibold mb-3">Islamic stickers</p>
                <div className="flex flex-wrap gap-3 justify-center">
                  {STICKERS.map((s, i) => {
                    const o: Overlay = { id: "x", kind: "sticker", text: s.text, style: s.style, color: "#fff", x: 0, y: 0, scale: 0.5 };
                    const st = overlayStyle(o);
                    return (
                      <button key={i} onClick={() => add({ kind: "sticker", text: s.text, style: s.style, color: "#ffffff" })} className="flex flex-col items-center gap-1 bg-white/5 rounded-xl p-3 min-w-[28%]">
                        <span className={st.className} style={{ ...st.style, fontSize: s.style === "emoji" ? 36 : s.style === "gold" ? 22 : 14, maxWidth: 140 }}>{s.text}</span>
                        {s.sub && <span className="text-[11px] text-white/60">{s.sub}</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}


            {panel === "interact" && (() => {
              const cards = overlays.filter((o) => isCard(o.kind) && o.kind !== "ayah").length;
              const filled = io.filter((x) => x.trim());
              const ok = ik === "ask" ? true : ik === "countdown" ? !!iq.trim() && !!cdDate : !!iq.trim() && filled.length >= 2 && (ik === "poll" || !!io[ic]?.trim());
              const make = () => {
                if (cards >= 3) return setError("A story can have up to 3 stickers like this.");
                setError("");
                if (ik === "ask") add({ kind: "ask", text: iq.trim() || "Ask me anything", style: "ask", color: "#fff" });
                else if (ik === "countdown") add({ kind: "countdown", text: iq.trim(), style: "countdown", color: "#fff", target: new Date(cdDate).getTime() });
                else {
                  const list = io.map((x) => x.trim()), keep = list.map((x, i) => ({ x, i })).filter((a) => a.x);
                  add({ kind: ik, text: iq.trim(), style: ik, color: "#fff", opts: keep.map((a) => a.x), correct: ik === "quiz" ? keep.findIndex((a) => a.i === ic) : undefined });
                }
                setIq(""); setIo(["", "", "", ""]); setIc(0);
              };
              const pick = (label: string, m: number, d: number) => { const t = nextHijri(m, d); setIq(label); setCdDate(t ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""); };
              return (
                <>
                  <p className="font-semibold mb-3">Add to your story</p>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {([["poll", "📊 Poll"], ["quiz", "🧠 Quiz"], ["ask", "❓ Ask"], ["countdown", "⏳ Countdown"]] as const).map(([k, l]) => <button key={k} onClick={() => setIk(k)} className={`rounded-xl py-2 text-xs ${ik === k ? "bg-white text-black font-bold" : "bg-white/10"}`}>{l}</button>)}
                  </div>
                  {ik === "countdown" && (
                    <div className="flex flex-wrap gap-2 mb-2">{COUNTDOWNS.map((c) => <button key={c.label} onClick={() => pick(c.label, c.m, c.d)} className="rounded-full bg-white/10 px-3 py-1.5 text-sm">{c.label}</button>)}</div>
                  )}
                  <input value={iq} onChange={(e) => setIq(e.target.value)} maxLength={80} placeholder={ik === "ask" ? "Ask me anything" : ik === "countdown" ? "What are you counting down to?" : "Your question"} className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-2" />
                  {ik === "countdown" && <input type="datetime-local" value={cdDate} onChange={(e) => setCdDate(e.target.value)} className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-2" />}
                  {(ik === "poll" || ik === "quiz") && io.slice(0, ik === "poll" ? 2 : 4).map((v, i) => (
                    <div key={i} className="flex items-center gap-2 mb-2">
                      {ik === "quiz" && <button onClick={() => setIc(i)} aria-label="Right answer" className={`w-7 h-7 shrink-0 rounded-full border-2 text-xs ${ic === i ? "bg-green-500 border-green-500" : "border-white/40"}`}>{ic === i ? "✓" : ""}</button>}
                      <input value={v} onChange={(e) => setIo(io.map((x, j) => (j === i ? e.target.value : x)))} maxLength={30} placeholder={ik === "poll" ? (i === 0 ? "Option 1 (e.g. Yes)" : "Option 2 (e.g. No)") : `Answer ${i + 1}${i > 1 ? " (optional)" : ""}`} className="flex-1 rounded-xl bg-white/10 px-4 py-2.5 outline-none" />
                    </div>
                  ))}
                  {ik === "quiz" && <p className="text-xs text-white/50 mb-2">Tap the circle of the right answer.</p>}
                  <button disabled={!ok} onClick={make} className="w-full rounded-xl bg-white text-black py-3 font-semibold disabled:opacity-40">Add sticker</button>
                </>
              );
            })()}

            {panel === "verse" && (
              <>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button onClick={() => setVTab("ayat")} className={`rounded-xl py-2 text-sm ${vTab === "ayat" ? "bg-white text-black font-bold" : "bg-white/10"}`}>Ayat and hadith</button>
                  <button onClick={() => setVTab("dua")} className={`rounded-xl py-2 text-sm ${vTab === "dua" ? "bg-white text-black font-bold" : "bg-white/10"}`}>Duas</button>
                </div>
                {vTab === "dua" && <input value={dq} onChange={(e) => setDq(e.target.value)} placeholder="Search a dua" className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-2" />}
                {(vTab === "ayat"
                  ? VERSES.map((v) => ({ ar: v.ar, en: v.en, ref: v.ref }))
                  : duas.filter((d) => !dq.trim() || (d.titleEn + d.english).toLowerCase().includes(dq.trim().toLowerCase())).slice(0, 40).map((d) => ({ ar: d.arabic, en: d.english, ref: d.reference }))
                ).map((v, i) => (
                  <button key={i} onClick={() => add({ kind: "ayah", text: v.ar.length > 220 ? v.ar.slice(0, 217) + "…" : v.ar, sub: `${v.en.length > 160 ? v.en.slice(0, 157) + "…" : v.en} · ${v.ref}`, style: "ayah", color: "#fff", scale: v.ar.length > 90 ? 0.8 : 1 })} className="w-full text-left rounded-xl bg-white/5 p-3 mb-2">
                    <p className="text-right text-lg" dir="rtl" style={{ fontFamily: "'Amiri',serif", color: "#fcd34d" }}>{v.ar.length > 120 ? v.ar.slice(0, 117) + "…" : v.ar}</p>
                    <p className="text-xs text-white/70 mt-1">{v.en.slice(0, 110)}{v.en.length > 110 ? "…" : ""} <span className="text-white/40">· {v.ref}</span></p>
                  </button>
                ))}
                <p className="text-xs text-white/45">Check the text before you share it.</p>
              </>
            )}

            {panel === "schedule" && (
              <>
                <p className="font-semibold mb-1">Schedule this story</p>
                <p className="text-sm text-white/60 mb-3">It appears for everyone at the time you choose and stays 24 hours. Leave it empty to share right away. Close friends stories can be scheduled too.</p>
                <input type="datetime-local" value={sched} onChange={(e) => setSched(e.target.value)} className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-3" />
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => { setSched(""); setPanel(null); }} className="rounded-xl bg-white/10 py-3">Share now</button>
                  <button onClick={() => setPanel(null)} className="rounded-xl bg-white text-black font-semibold py-3">{sched ? "Done" : "Close"}</button>
                </div>
              </>
            )}

            {panel === "mention" && (
              <>
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name" className="w-full rounded-xl bg-white/10 px-4 py-3 outline-none mb-3" />
                {(q.trim() ? results : people).map((p) => (
                  <button key={p.uid} onClick={() => add({ kind: "mention", text: p.name, style: "mention", color: "#7c3aed", uid: p.uid })} className="w-full flex items-center gap-3 py-2 text-left">
                    <span className="w-10 h-10 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">
                      {p.photo ? <img loading="lazy" decoding="async" src={p.photo} alt="" className="w-full h-full object-cover" /> : "👤"}
                    </span>
                    <span className="font-semibold">{p.name}</span>
                  </button>
                ))}
                {(q.trim() ? results : people).length === 0 && <p className="text-white/60 text-sm">{q.trim() ? "No one found." : "People you follow appear here. Or search a name."}</p>}
              </>
            )}

            {panel === "music" && (
              <>
                <p className="font-semibold mb-1">Naat Sharif</p>
                <p className="text-xs text-white/60 mb-3">Naats from the app library (including approved naats from our community), or use your own audio. Want yours here? Settings → Submit your naat.</p>
                {naats === null && <p className="text-white/60">Loading…</p>}
                {naats && naats.length === 0 && <p className="text-white/60 text-sm mb-3">The library is empty for now.</p>}
                {naats?.map((n) => (
                  <div key={n.id} className="flex items-center gap-3 py-2 border-b border-white/10">
                    <button onClick={() => playPreview(n)} className="w-10 h-10 rounded-full bg-white/10">{preview === n.id ? "⏸" : "▶"}</button>
                    <div className="flex-1 min-w-0"><p className="font-semibold truncate">{n.title}</p><p className="text-xs text-white/60 truncate">{n.artist}</p></div>
                    <button onClick={() => reportNaat(n)} aria-label="Report" className="text-white/50 px-1">⚑</button>
                    <button onClick={() => { setAudio({ title: `${n.title} · ${n.artist}`, url: n.url }); setPanel(null); }} className="rounded-full bg-white text-black px-4 py-1.5 text-sm font-semibold">Use</button>
                  </div>
                ))}
                <label className="block mt-4 rounded-xl border border-dashed border-white/30 py-3 text-center cursor-pointer">
                  🎙 Use my own audio file
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setAudio({ title: f.name.replace(/\.[^.]+$/, ""), file: f }); setPanel(null); } }} />
                </label>
                <p className="text-xs text-white/50 mt-2">Only use audio you have the right to share.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
