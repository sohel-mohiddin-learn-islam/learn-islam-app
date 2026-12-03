import { useEffect, useState } from "react";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import ReportSheet, { type ReportTarget } from "@/components/ReportSheet";
import { useAuth } from "@/contexts/AuthContext";
import { deleteDuaRequest, getDuaRequests, postDuaRequest, toggleAmeen, type DuaReq } from "@/lib/community";

/** Ask others to make dua for you, and say Ameen for them. */
export default function DuaRequests() {
  const { user } = useAuth();
  const [list, setList] = useState<(DuaReq & { ameened: boolean })[]>([]), [text, setText] = useState(""), [anon, setAnon] = useState(true), [busy, setBusy] = useState(false), [rep, setRep] = useState<ReportTarget | null>(null);
  const load = () => getDuaRequests(user?.uid).then(setList).catch(() => {});
  useEffect(() => { load(); }, [user?.uid]);
  const post = async () => { if (!user || text.trim().length < 5) return; setBusy(true); await postDuaRequest({ uid: user.uid, name: anon ? "Anonymous" : user.displayName || "User", text: text.trim().slice(0, 300) }).then(() => setText("")).catch((e) => alert(e?.message || "Could not post.")); setBusy(false); load(); };
  const ameen = async (r: DuaReq & { ameened: boolean }) => { if (!user) return; setList((l) => l.map((x) => x.id === r.id ? { ...x, ameened: !r.ameened, ameenCount: x.ameenCount + (r.ameened ? -1 : 1) } : x)); try { navigator.vibrate?.(20); } catch { /* */ } await toggleAmeen(r.id, user.uid, !r.ameened).catch(load); };
  return (
    <Shell title="Dua requests">
      <Hero><p className="text-2xl font-bold">Make dua for each other</p><p className="text-sm text-white/70 mt-1">“The dua of a Muslim for his brother in his absence is answered.” (Muslim)</p></Hero>
      {user && <Card><textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300} placeholder="What would you like others to make dua for?" className={inputCls} /><label className="flex items-center gap-2 text-sm mt-2"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Post without my name</label><Btn disabled={busy} onClick={post} className="w-full mt-2">Ask for dua</Btn></Card>}
      {list.map((r) => (
        <Card key={r.id}><p className="text-xs text-white/50">{r.name} · {new Date(r.createdAt).toLocaleDateString()}</p><p className="mt-1">{r.text}</p>
          <div className="flex items-center gap-2 mt-3"><button onClick={() => ameen(r)} className={`rounded-full px-4 py-2 text-sm font-semibold ${r.ameened ? "bg-emerald-400 text-black" : "bg-white/10"}`}>🤲 Ameen · {r.ameenCount}</button>
            <span className="flex-1" />
            {user?.uid === r.uid ? <button onClick={async () => { await deleteDuaRequest(r.id).catch(() => {}); load(); }} className="text-xs text-white/40 underline">Delete</button> : <button onClick={() => setRep({ kind: "user", targetId: r.id, ownerId: r.uid, ownerName: r.name, preview: r.text })} className="text-xs text-white/40">⚑ Report</button>}</div></Card>))}
      {list.length === 0 && <p className="text-white/60 text-center py-8">No requests yet.</p>}
      {rep && <ReportSheet target={rep} onClose={() => setRep(null)} />}
    </Shell>
  );
}
