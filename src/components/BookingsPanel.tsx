import { useEffect, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { answerBooking, cancelBooking, fmtSlot, myBookings, type Booking } from "@/lib/scholarHub";

const pill: Record<Booking["status"], string> = { requested: "bg-amber-400/15 text-amber-300", confirmed: "bg-emerald-400/15 text-emerald-300", declined: "bg-red-400/15 text-red-300", cancelled: "bg-white/10 text-white/50" };
const label: Record<Booking["status"], string> = { requested: "⏳ Waiting", confirmed: "✅ Confirmed", declined: "Not available", cancelled: "Cancelled" };

/** 1-to-1 bookings. The scholar confirms with a meeting link; the student sees the link once it is confirmed. */
export default function BookingsPanel({ uid, role, onChange }: { uid: string; role: "student" | "scholar"; onChange?: () => void }) {
  const [list, setList] = useState<Booking[] | null>(null), [link, setLink] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState("");
  const load = () => myBookings(uid, role).then((l) => setList(l.filter((b) => b.start > Date.now() - 86400000))).catch(() => setList([]));
  useEffect(() => { load(); }, [uid, role]);
  const run = async (id: string, f: () => Promise<void>) => { setBusy(id); setMsg(""); try { await f(); await load(); onChange?.(); } catch (e: any) { setMsg(e?.message || "Something went wrong. Please try again."); } setBusy(""); };
  if (list === null) return <p className="text-white/60 text-sm">Loading…</p>;
  if (!list.length) return <p className="text-sm text-white/55">{role === "scholar" ? "No booking requests yet. Turn on bookings above and share your profile link." : "No bookings yet. Open a scholar's profile and tap “Book a 1-to-1”."}</p>;
  return (
    <div>
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-2">{msg}</p>}
      {list.map((b) => {
        const l = link[b.id] || "";
        return (
          <Card key={b.id}>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0"><p className="font-semibold truncate">{role === "scholar" ? b.studentName : b.scholarName}</p><p className="text-xs text-white/60">{fmtSlot(b.start)} · {b.mins} min</p></div>
              <span className={`text-xs rounded-full px-2.5 py-1 shrink-0 ${pill[b.status]}`}>{label[b.status]}</span>
            </div>
            {b.note && <p className="text-sm text-white/75 mt-2 whitespace-pre-wrap">“{b.note}”</p>}
            {b.reply && <p className="text-sm text-emerald-200 mt-1">↪ {b.reply}</p>}
            {b.status === "confirmed" && b.meetLink && <a href={b.meetLink} target="_blank" rel="noreferrer" className="block text-center mt-2 rounded-xl bg-emerald-400 text-black font-bold py-2.5">🎥 Open the meeting link</a>}
            {role === "scholar" && b.status === "requested" && (
              <div className="mt-2 space-y-2">
                <input value={l} onChange={(e) => setLink({ ...link, [b.id]: e.target.value })} placeholder="Meeting link (Google Meet / Zoom / WhatsApp)" className={inputCls} />
                <div className="grid grid-cols-2 gap-2">
                  <Btn disabled={busy === b.id} onClick={() => { if (!/^https:\/\/\S+$/.test(l.trim())) return setMsg("Paste a meeting link that starts with https://"); run(b.id, () => answerBooking(b, "confirmed", l.trim(), "")); }}>Confirm</Btn>
                  <button disabled={busy === b.id} onClick={() => run(b.id, () => answerBooking(b, "declined", "", ""))} className="rounded-2xl bg-white/10 py-3 font-semibold">Decline</button>
                </div>
              </div>
            )}
            {(b.status === "requested" || b.status === "confirmed") && !(role === "scholar" && b.status === "requested") && (
              <button disabled={busy === b.id} onClick={() => { if (confirm("Cancel this booking?")) run(b.id, () => cancelBooking(b, role)); }} className="w-full mt-2 rounded-xl bg-white/10 text-sm py-2">Cancel booking</button>
            )}
            {role === "student" && b.status === "requested" && <button disabled={busy === b.id} onClick={() => { if (confirm("Cancel this request?")) run(b.id, () => cancelBooking(b, "student")); }} className="w-full mt-2 rounded-xl bg-white/10 text-sm py-2">Cancel request</button>}
          </Card>
        );
      })}
    </div>
  );
}
