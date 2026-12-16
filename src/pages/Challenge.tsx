import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { GOAL_POINTS, QUIZ_POINTS, getEntries, getMyEntry, getMyWins, getRecentChallenges, submitEntry, weekIdOf, type Challenge, type Entry } from "@/lib/challenge";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function ChallengePage() {
  const { user } = useAuth();
  const [list, setList] = useState<Challenge[] | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [mine, setMine] = useState<Entry | null>(null);
  const [wins, setWins] = useState<Challenge[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const thisWeek = weekIdOf();
  const cur = list?.[0];
  const open = !!cur && cur.id === thisWeek;

  const load = async () => {
    try {
      const l = await getRecentChallenges(8); setList(l);
      if (l[0]) { setEntries(await getEntries(l[0].id).catch(() => [])); if (user) setMine(await getMyEntry(l[0].id, user.uid).catch(() => null)); }
      if (user) setWins(await getMyWins(user.uid).catch(() => []));
    } catch { setList([]); setErr("Could not load the challenge."); }
  };
  useEffect(() => { load(); }, [user?.uid]);

  const submit = async (correct: boolean, choice?: number) => {
    if (!user || !cur) return;
    setBusy(true); setErr("");
    try {
      const points = cur.kind === "quiz" ? (correct ? QUIZ_POINTS : 0) : GOAL_POINTS;
      await submitEntry(cur.id, { uid: user.uid, name: user.displayName || "User", photo: user.photoURL || null, points, correct, at: Date.now() });
      void choice;
      await load();
    } catch { setErr("Could not save your answer. You may have answered already."); }
    setBusy(false);
  };

  const myRank = user ? entries.findIndex((e) => e.uid === user.uid) + 1 : 0;

  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">Weekly Challenge</h1>
          {wins.length > 0 && <span className="ml-auto rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold px-3 py-1">🏆 × {wins.length}</span>}
        </div>
        {!user && <p className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">Please sign in to join the challenge.</p>}
        {list === null && <p className="text-white/60">Loading…</p>}
        {list && !cur && <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-6 text-center"><div className="text-4xl mb-2">🕌</div><p className="font-semibold">The first challenge is coming soon</p></div>}

        {cur && (
          <>
            <div className="rounded-3xl p-5 mb-4 border border-white/10" style={{ background: "linear-gradient(135deg, rgba(16,185,129,.25), rgba(99,102,241,.18))" }}>
              <p className="text-xs uppercase tracking-wider text-white/60">{open ? `This week · ${cur.id}` : `Last challenge · ${cur.id}`}</p>
              <p className="text-2xl font-bold mt-1">{cur.title}</p>
              <p className="mt-3 text-white/90">{cur.question}</p>

              {open && user && !mine && cur.kind === "quiz" && (
                <div className="mt-4 space-y-2">
                  {cur.options.map((o, k) => (
                    <button key={k} onClick={() => setPick(k)} className={`w-full text-left px-4 py-3 rounded-xl border ${pick === k ? "bg-white text-black font-semibold border-white" : "bg-white/10 border-white/10"}`}>{o}</button>
                  ))}
                  <button disabled={pick === null || busy} onClick={() => submit(pick === cur.correct, pick ?? 0)} className="w-full rounded-2xl py-3 font-bold text-black disabled:opacity-50" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>{busy ? "Sending…" : "Lock in my answer"}</button>
                  <p className="text-xs text-white/50 text-center">You can answer once. Correct answer = {QUIZ_POINTS} points.</p>
                </div>
              )}
              {open && user && !mine && cur.kind === "goal" && (
                <div className="mt-4">
                  <button disabled={busy} onClick={() => submit(true)} className="w-full rounded-2xl py-3 font-bold text-black disabled:opacity-50" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>✓ I completed it · +{GOAL_POINTS} points</button>
                  <p className="text-xs text-white/50 text-center mt-2">Be honest — this is between you and Allah.</p>
                </div>
              )}
              {mine && (
                <div className="mt-4 rounded-2xl bg-black/25 p-3">
                  <p className="font-semibold">{cur.kind === "quiz" ? (mine.correct ? "✅ Correct! +" + mine.points + " points" : "❌ Not this time") : "✅ Done · +" + mine.points + " points"}</p>
                  {cur.kind === "quiz" && <p className="text-sm text-white/75 mt-1">Answer: <b>{cur.options[cur.correct]}</b>{cur.explanation ? " — " + cur.explanation : ""}</p>}
                  {myRank > 0 && <p className="text-sm text-white/60 mt-1">Your rank: #{myRank}</p>}
                </div>
              )}
              {!open && cur.kind === "quiz" && <p className="text-sm text-white/75 mt-3">Answer: <b>{cur.options[cur.correct]}</b>{cur.explanation ? " — " + cur.explanation : ""}</p>}
            </div>
            {err && <p className="rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm px-3 py-2 mb-3">{err}</p>}

            {cur.winners && cur.winners.length > 0 && (
              <div className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 mb-4">
                <p className="font-semibold text-amber-200 mb-2">🏆 Winners of {cur.id}</p>
                {cur.winners.map((w) => <p key={w.uid} className="text-sm">{MEDAL[w.rank - 1]} {w.name} · {w.points} pts</p>)}
              </div>
            )}

            <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">Leaderboard</p>
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10 overflow-hidden mb-4">
              {entries.length === 0 && <p className="p-4 text-white/60 text-sm">No answers yet. Be the first!</p>}
              {entries.slice(0, 20).map((e, k) => (
                <div key={e.uid} className={`flex items-center gap-3 px-4 py-2.5 ${user?.uid === e.uid ? "bg-emerald-400/10" : ""}`}>
                  <span className="w-7 text-center">{MEDAL[k] || k + 1}</span>
                  <span className="w-8 h-8 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">{e.photo ? <img loading="lazy" decoding="async" src={e.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span>
                  <span className="flex-1 truncate">{e.name}</span><span className="font-bold text-emerald-300">{e.points}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {wins.length > 0 && (
          <>
            <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">My winner badges</p>
            <div className="flex flex-wrap gap-2">
              {wins.map((w) => { const r = w.winners?.find((x) => x.uid === user?.uid)?.rank || 3; return <span key={w.id} className="rounded-full bg-amber-400/15 text-amber-200 text-sm px-3 py-1.5">{MEDAL[r - 1]} {w.id}</span>; })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
