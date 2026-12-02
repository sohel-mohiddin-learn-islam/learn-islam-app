import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { findNearby, getRatings, saveRating, type Place, type Rating } from "@/lib/places";

/** Masjids and halal food near you, with community ratings. */
export default function Nearby() {
  const { user } = useAuth();
  const [kind, setKind] = useState<"masjid" | "halal">("masjid");
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [list, setList] = useState<Place[] | null>(null), [err, setErr] = useState(""), [open, setOpen] = useState<Place | null>(null);
  const [rats, setRats] = useState<Rating[]>([]), [stars, setStars] = useState(5), [text, setText] = useState("");
  useEffect(() => { navigator.geolocation.getCurrentPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => setErr("Allow location so we can find places near you."), { timeout: 15000 }); }, []);
  const [tick, setTick] = useState(0);
  useEffect(() => { if (!pos) return; setList(null); setErr(""); findNearby(pos.lat, pos.lng, kind).then(setList).catch((e) => { setList([]); setErr(e?.message || "Could not search. Check your internet."); }); }, [pos, kind]);
  useEffect(() => { if (open) { setRats([]); getRatings(open.id).then(setRats).catch(() => {}); } }, [open?.id]);
  const avg = rats.length ? rats.reduce((a, r) => a + r.stars, 0) / rats.length : 0;
  const send = async () => { if (!user || !open) return; await saveRating({ placeId: open.id, uid: user.uid, stars, text: text.trim().slice(0, 200), name: user.displayName || "User" }).catch(() => {}); setText(""); getRatings(open.id).then(setRats); };
  const maps = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
  return (
    <Shell title="Masjids and halal food">
      <Hero><p className="text-2xl font-bold">Find places near you</p><p className="text-sm text-white/70 mt-1">Map data from OpenStreetMap volunteers. Some places may be missing or out of date, so check before you travel.</p></Hero>
      <div className="flex gap-2 mb-3">{([["masjid", "🕌 Masjids"], ["halal", "🍽️ Halal food"]] as const).map(([k, l]) => <button key={k} onClick={() => setKind(k)} className={`flex-1 rounded-full py-2 text-sm ${kind === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      {err && <div className="rounded-xl bg-amber-400/15 text-amber-200 text-sm px-3 py-2 mb-3 flex items-center gap-2"><span className="flex-1">{err}</span>{pos && <button onClick={() => setTick((t) => t + 1)} className="rounded-full bg-white/15 px-3 py-1 font-semibold">Try again</button>}</div>}
      {pos && list === null && <p className="text-white/60">Searching…</p>}
      {list?.length === 0 && !err && <p className="text-white/60">Nothing found within 4 km.</p>}
      {list?.map((p) => <button key={p.id} onClick={() => setOpen(p)} className="w-full text-left rounded-2xl bg-white/[0.06] border border-white/10 p-3 mb-2 flex items-center gap-3"><span className="text-2xl">{p.kind === "masjid" ? "🕌" : "🍽️"}</span><span className="flex-1 min-w-0"><span className="block font-semibold truncate">{p.name}</span><span className="block text-xs text-white/50 truncate">{p.extra || "Tap for directions and reviews"}</span></span><span className="text-sm text-emerald-300 shrink-0">{p.km < 1 ? Math.round(p.km * 1000) + " m" : p.km.toFixed(1) + " km"}</span></button>)}
      {open && (
        <div className="fixed inset-0 z-[9500] bg-black/60 flex items-end" onClick={() => setOpen(null)}>
          <div className="w-full max-w-lg mx-auto rounded-t-3xl p-5 pb-8 max-h-[85vh] overflow-y-auto" style={{ background: "#0a1b2e" }} onClick={(e) => e.stopPropagation()}>
            <p className="text-xl font-bold">{open.name}</p><p className="text-sm text-white/55">{open.extra}</p>
            <p className="mt-1 text-amber-300">{rats.length ? `★ ${avg.toFixed(1)} · ${rats.length} review${rats.length > 1 ? "s" : ""}` : "No reviews yet"}</p>
            <a href={maps(open)} target="_blank" rel="noreferrer" className="block text-center rounded-2xl py-3 font-bold text-black mt-3" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Get directions</a>
            {rats.slice(0, 8).map((r) => <div key={r.uid} className="border-b border-white/10 py-2 text-sm"><b>{r.name}</b> <span className="text-amber-300">{"★".repeat(r.stars)}</span>{r.text && <p className="text-white/70">{r.text}</p>}</div>)}
            {user && <Card className="mt-3"><div className="flex gap-1 mb-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setStars(n)} className={`text-2xl ${n <= stars ? "text-amber-300" : "text-white/25"}`}>★</button>)}</div>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Short review (optional)" className={inputCls} /><Btn onClick={send} className="w-full mt-2">Save my rating</Btn></Card>}
          </div>
        </div>)}
    </Shell>
  );
}
