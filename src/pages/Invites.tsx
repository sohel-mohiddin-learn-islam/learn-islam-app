import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { INVITE_TIERS, invitedCount, myInviteCode, myInviter, useInviteCode } from "@/lib/events";
import { shareContent } from "@/lib/share";

const APK = "https://github.com/sohel-mohiddin-learn-islam/learn-islam-app/releases/download/apk-latest/learn-islam.apk";

/** Invite friends with a personal code and earn badges. */
export default function Invites() {
  const { user } = useAuth();
  const [code, setCode] = useState(""), [n, setN] = useState(0), [used, setUsed] = useState(false), [input, setInput] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => { if (!user) return; myInviteCode(user.uid).then(setCode); invitedCount(user.uid).then(setN).catch(() => {}); myInviter(user.uid).then((x) => setUsed(!!x)).catch(() => {}); }, [user?.uid]);
  if (!user) return <Shell title="Invite friends"><p>Please sign in.</p></Shell>;
  const share = () => shareContent({ title: "Learn Islam", text: `Assalamu alaikum! I use the Learn Islam app for prayer times, Qur'an, duas and more. Download it here: ${APK}\n\nAfter you sign up, open Invite friends and enter my code: ${code}` });
  const apply = async () => { if (!input.trim()) return; setMsg(""); try { const r = await useInviteCode(user.uid, input); setMsg(r === "ok" ? "Thank you! Your friend gets credit." : r === "notfound" ? "No one has that code." : r === "self" ? "You cannot use your own code." : "You already used a code."); if (r === "ok") setUsed(true); } catch { setMsg("Could not use the code. Try again."); } };
  const next = INVITE_TIERS.find(([t]) => n < t);
  return (
    <Shell title="Invite friends">
      <Hero><p className="text-xs uppercase tracking-wider text-white/60">Your code</p><p className="text-4xl font-bold tracking-widest">{code || "…"}</p><p className="text-sm text-white/70 mt-1">{n} friend{n === 1 ? "" : "s"} joined with your code{next ? ` · ${next[0] - n} more for “${next[2]}”` : ""}</p></Hero>
      <Btn onClick={share} className="w-full mb-3">Share invite</Btn>
      <Card><p className="font-semibold mb-2">Your badges</p><div className="flex gap-2 flex-wrap">{INVITE_TIERS.map(([t, icon, label]) => <span key={t} className={`rounded-full px-3 py-1.5 text-sm ${n >= t ? "bg-amber-400/20 text-amber-200" : "bg-white/5 text-white/30"}`}>{icon} {label}</span>)}</div></Card>
      {!used && <Card><p className="font-semibold mb-2">Did a friend invite you?</p><div className="flex gap-2"><input value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} maxLength={6} placeholder="Their code" className={inputCls} /><button onClick={apply} className="rounded-xl bg-white/10 px-4">Use</button></div>{msg && <p className="text-sm text-amber-200 mt-2">{msg}</p>}</Card>}
    </Shell>
  );
}
