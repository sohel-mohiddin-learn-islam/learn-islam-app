import { useEffect, useState } from "react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { allInvites, cancelInvite, inviteScholar, type ScholarInvite } from "@/lib/events";
import { scholarOfMonth, setScholarOfMonth, type Monthly } from "@/lib/scholarHub";

const ADMIN = "sohelsk9032899952@gmail.com";
type U = { uid: string; name: string; photo: string | null };

/** Admin only: invite people to become scholars. Only invited accounts see the "Scholar invitation" section in Settings. */
export default function AdminScholars() {
  const { user } = useAuth();
  const [q, setQ] = useState(""), [res, setRes] = useState<U[]>([]), [list, setList] = useState<ScholarInvite[]>([]), [msg, setMsg] = useState("");
  const [mon, setMon] = useState<Monthly | null>(null);
  const load = () => { allInvites().then(setList).catch(() => {}); scholarOfMonth().then(setMon); };
  useEffect(() => { if (user?.email === ADMIN) load(); }, [user?.email]);
  useEffect(() => {
    const v = q.trim(); if (!v) return setRes([]);
    const t = setTimeout(async () => { try { const s = await getDocs(query(collection(db, "users"), where("displayName", ">=", v), where("displayName", "<=", v + ""), limit(15))); setRes(s.docs.map((d) => ({ uid: d.id, name: (d.data() as any).displayName || "User", photo: (d.data() as any).photoURL || null }))); } catch { setRes([]); } }, 350);
    return () => clearTimeout(t);
  }, [q]);
  if (user?.email !== ADMIN) return <Shell title="Scholars"><p>Only the admin can open this page.</p></Shell>;
  const st = (u: string) => list.find((i) => i.uid === u)?.status;
  const invite = async (u: U) => { try { await inviteScholar(u); setMsg(`Invitation sent to ${u.name}. They will see “Scholar invitation” in Settings.`); load(); } catch (e: any) { setMsg("Could not invite: " + (e?.code || "")); } };
  const label = { invited: "⏳ Invited", accepted: "✔ Scholar", declined: "✖ Declined" } as const;
  return (
    <Shell title="Invite scholars">
      <Hero><p className="text-2xl font-bold">Invite scholars</p><p className="text-sm text-white/70 mt-1">Search a person's name in Learn Islam and invite them. Only invited accounts get a “Scholar invitation” section in Settings.</p></Hero>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name (first letters, exact capitals)" className={inputCls + " mb-3"} />
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2 mb-3">{msg}</p>}
      {res.map((u) => <Card key={u.uid}><div className="flex items-center gap-3"><span className="w-10 h-10 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">{u.photo ? <img loading="lazy" decoding="async" src={u.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span><p className="flex-1 font-semibold truncate">{u.name}</p>{st(u.uid) ? <span className="text-xs text-white/60">{label[st(u.uid)!]}</span> : <Btn onClick={() => invite(u)}>Invite</Btn>}</div></Card>)}
      {q.trim() && !res.length && <p className="text-sm text-white/50 py-2">No accounts found.</p>}
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-5 px-1">Invitations ({list.length})</p>
      {list.map((i) => <Card key={i.uid}><div className="flex items-center gap-3"><p className="flex-1 font-semibold truncate">{i.name}</p><span className="text-xs text-white/60">{label[i.status]}</span>{i.status === "accepted" && <button onClick={async () => { if (confirm(`Make ${i.name} the Scholar of the month?`)) { await setScholarOfMonth({ uid: i.uid, name: i.name }).catch(() => {}); load(); } }} className="text-xs rounded-full bg-amber-400/20 text-amber-300 px-2 py-1">{mon?.uid === i.uid ? "🏆 This month" : "🏆 Pick"}</button>}<button onClick={async () => { if (confirm(i.status === "accepted" ? "Remove this scholar?" : "Cancel this invitation?")) { await cancelInvite(i.uid).catch(() => {}); load(); } }} className="text-xs underline text-white/50">{i.status === "accepted" ? "Remove" : "Cancel"}</button></div></Card>)}
    </Shell>
  );
}
