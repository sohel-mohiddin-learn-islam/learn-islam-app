import { useEffect, useState } from "react";
import { Btn, Card, inputCls } from "@/components/Shell";
import { avg, classReviews, deleteReview, saveReview, type Review } from "@/lib/reviews";
import type { SClass, Student } from "@/lib/school";

export const Stars = ({ n, size = "text-base" }: { n: number; size?: string }) => <span className={`${size} text-amber-300 tracking-tight`}>{"★".repeat(Math.round(n))}<span className="text-white/20">{"★".repeat(5 - Math.round(n))}</span></span>;

/** Students of the class rate it; everyone in the class sees the average. */
export default function ClassReviews({ c, teacher, me, user }: { c: SClass; teacher: boolean; me: Student | null; user: { uid: string; displayName?: string | null } }) {
  const [list, setList] = useState<Review[]>([]), [stars, setStars] = useState(0), [text, setText] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = () => classReviews(c.id).then((l) => { setList(l); const mine = l.find((r) => r.uid === user.uid); if (mine) { setStars(mine.stars); setText(mine.text || ""); } }).catch(() => {});
  useEffect(() => { load(); }, [c.id, user.uid]);
  if (!teacher && !me && list.length === 0) return null;
  const mine = list.find((r) => r.uid === user.uid);
  return (
    <Card>
      <div className="flex items-center gap-2"><p className="font-bold flex-1">⭐ Class rating</p>{list.length > 0 ? <span className="text-sm"><b>{avg(list)}</b> <Stars n={avg(list)} /> <span className="text-white/50 text-xs">({list.length})</span></span> : <span className="text-xs text-white/50">No ratings yet</span>}</div>
      {me && !teacher && <div className="mt-3 rounded-2xl bg-white/5 p-3">
        <p className="text-sm font-semibold mb-1">{mine ? "Your rating" : "Rate this class"}</p>
        <div className="flex gap-1 mb-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setStars(n)} className={`text-3xl ${n <= stars ? "text-amber-300" : "text-white/20"}`} aria-label={`${n} stars`}>★</button>)}</div>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Say something about the class (optional)" className={inputCls} />
        <div className="flex gap-2 mt-2"><Btn disabled={busy || !stars} className="flex-1" onClick={async () => { setBusy(true); setMsg(""); try { await saveReview(c.id, { uid: user.uid, name: user.displayName || "Student" }, stars, text); setMsg("Thank you for your rating."); await load(); } catch { setMsg("Could not save. Publish the latest Firestore rules."); } setBusy(false); }}>{mine ? "Update" : "Send rating"}</Btn>
          {mine && <button onClick={async () => { await deleteReview(c.id, user.uid).catch(() => {}); setStars(0); setText(""); load(); }} className="rounded-2xl bg-white/10 px-4 text-sm">Remove</button>}</div>
        {msg && <p className="text-xs text-amber-300 mt-1">{msg}</p>}
      </div>}
      {list.filter((r) => r.text).slice(0, 5).map((r) => <div key={r.id} className="mt-2 border-t border-white/5 pt-2 text-sm"><p><Stars n={r.stars} size="text-sm" /> <span className="text-xs text-white/50 ml-1">{r.name}</span></p><p className="text-white/80">{r.text}</p></div>)}
    </Card>
  );
}
