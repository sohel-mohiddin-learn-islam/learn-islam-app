import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { acceptInvite, declineInvite, getMyInvite, resignScholar, updateScholarBio, type ScholarInvite } from "@/lib/events";

/** Only people the admin invited can reach this page (the Settings row is hidden for everyone else). */
export default function ScholarInvitation() {
  const { user } = useAuth();
  const [, go] = useLocation();
  const [inv, setInv] = useState<ScholarInvite | null | undefined>(undefined), [bio, setBio] = useState(""), [msg, setMsg] = useState("");
  const load = () => user && getMyInvite(user.uid).then(setInv);
  useEffect(() => { load(); }, [user?.uid]);
  if (inv === undefined) return <Shell title="Scholar invitation"><p className="text-white/60">Loading…</p></Shell>;
  if (!inv || inv.status === "declined") return <Shell title="Scholar invitation"><Card><p>There is no invitation for your account.</p></Card></Shell>;
  const run = async (f: () => Promise<any>, ok: string) => { try { await f(); setMsg(ok); load(); } catch { setMsg("Could not save. Try again."); } };
  return (
    <Shell title="Scholar invitation">
      {inv.status === "invited" ? <>
        <Hero><p className="text-3xl">🎓</p><p className="text-2xl font-bold mt-1">You are invited to be a scholar</p><p className="text-sm text-white/70 mt-1">The Learn Islam team invites you to answer people's questions and host live sessions. Your name appears on the Scholars page with a ✔ scholar mark.</p></Hero>
        <Card><p className="font-semibold mb-1">Your introduction</p><p className="text-xs text-white/55 mb-2">Qualification and field, shown to everyone (for example: Alim, Dars-e-Nizami, Hanafi fiqh).</p><textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={200} className={inputCls} placeholder="Short introduction" />
          <p className="text-xs text-white/55 mt-2">By accepting you agree to answer with references, stay within your knowledge, and follow the community guidelines.</p>
          <div className="flex gap-2 mt-3"><Btn onClick={() => run(() => acceptInvite(inv, bio), "Welcome. You are now a scholar.")} className="flex-1">Accept</Btn><button onClick={() => run(() => declineInvite(inv.uid), "Invitation declined.")} className="flex-1 rounded-2xl bg-white/10 py-3">Decline</button></div></Card>
      </> : <>
        <Hero><p className="text-3xl">✔</p><p className="text-2xl font-bold mt-1">You are a Learn Islam scholar</p><p className="text-sm text-white/70 mt-1">Answer questions in Ask a Scholar and host live sessions in Events. Your answers show a scholar mark.</p></Hero>
        <Card><p className="font-semibold mb-2">Your introduction</p><textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={200} className={inputCls} placeholder="Update your introduction" /><Btn onClick={() => run(() => updateScholarBio(inv.uid, bio), "Saved.")} className="mt-2">Save</Btn></Card>
        <div className="grid grid-cols-2 gap-2"><button onClick={() => go("/ask-scholar")} className="rounded-2xl bg-white/10 py-3">Answer questions</button><button onClick={() => go("/events")} className="rounded-2xl bg-white/10 py-3">Host a session</button></div>
        <button onClick={() => { if (confirm("Stop being a scholar?")) run(() => resignScholar(inv.uid), "You are no longer listed as a scholar."); }} className="block mx-auto text-xs underline text-white/40 mt-4">Step down as scholar</button>
      </>}
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mt-3">{msg}</p>}
    </Shell>
  );
}
