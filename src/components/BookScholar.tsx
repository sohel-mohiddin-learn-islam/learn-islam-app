import { useEffect, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { fmtSlot, getBookingProfile, requestBooking, takenSlots, upcomingSlots, type BookingProfile } from "@/lib/scholarHub";

/** Student side: pick a free time of a scholar and send a request. Renders nothing when the scholar has bookings off. */
export default function BookScholar({ scholarId }: { scholarId: string }) {
  const { user } = useAuth();
  const [p, setP] = useState<BookingProfile | null>(null), [slots, setSlots] = useState<number[]>([]), [open, setOpen] = useState(false);
  const [pick, setPick] = useState(0), [note, setNote] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  useEffect(() => { getBookingProfile(scholarId).then((x) => { if (x?.on && x.slots?.length) setP(x); }); }, [scholarId]);
  const show = async () => { setOpen(true); if (p) setSlots(upcomingSlots(p, await takenSlots(scholarId).catch(() => new Set()))); };
  if (!p || !user || user.uid === scholarId) return null;
  const send = async () => {
    if (!pick) return setMsg("Pick a time first.");
    setBusy(true); setMsg("");
    try { await requestBooking(p, { uid: user.uid, name: user.displayName || "Student" }, pick, note); setDone(true); }
    catch (e: any) { setMsg(e?.message || "Could not send the request."); if (p) setSlots(upcomingSlots(p, await takenSlots(scholarId).catch(() => new Set()))); }
    setBusy(false);
  };
  return (
    <div className="mb-2">
      {!open && <button onClick={show} className="w-full rounded-2xl py-3 font-bold bg-amber-400 text-black">📅 Book a free 1-to-1 ({p.mins} min)</button>}
      {open && (
        <Card>
          <p className="font-semibold mb-1">📅 1-to-1 with {p.name}</p>
          {p.note && <p className="text-sm text-white/70 mb-2 whitespace-pre-wrap">{p.note}</p>}
          {done ? (
            <p className="text-emerald-300 text-sm">✅ Request sent. You will get an alert when the scholar confirms. See it in Settings → My bookings.</p>
          ) : (
            <>
              <p className="text-xs text-white/50 mb-2">Times are shown in your phone's clock.</p>
              {slots.length === 0 ? <p className="text-sm text-white/60">No free times in the next 2 weeks.</p> : (
                <div className="grid grid-cols-2 gap-2 mb-2 max-h-56 overflow-y-auto">
                  {slots.map((s) => <button key={s} onClick={() => setPick(s)} className={`rounded-xl py-2 text-sm ${pick === s ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{fmtSlot(s)}</button>)}
                </div>
              )}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} rows={2} placeholder="What would you like to talk about? (optional)" className={inputCls + " mb-2"} />
              {msg && <p className="text-amber-300 text-sm mb-2">{msg}</p>}
              <Btn disabled={busy || !pick} onClick={send} className="w-full">{busy ? "Sending…" : "Send request"}</Btn>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
