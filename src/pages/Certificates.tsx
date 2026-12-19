import { useEffect, useState } from "react";
import Shell, { Card } from "@/components/Shell";
import CertViewer from "@/components/CertViewer";
import { useAuth } from "@/contexts/AuthContext";
import { myCerts, type Cert } from "@/lib/certs";

/** The student's own certificates. */
export default function Certificates() {
  const { user } = useAuth();
  const [list, setList] = useState<Cert[] | null>(null), [open, setOpen] = useState<Cert | null>(null), [err, setErr] = useState("");
  useEffect(() => { if (user) myCerts(user.uid).then(setList).catch(() => { setList([]); setErr("Could not load your certificates. Please check your internet."); }); }, [user?.uid]);
  if (!user) return <Shell title="My certificates"><p>Please sign in.</p></Shell>;
  return (
    <Shell title="My certificates">
      <Card><p className="font-bold">🎓 Your course certificates</p><p className="text-xs text-white/60 mt-1">When your scholar gives you a certificate it appears here. You can save it as a picture or PDF, and share it for a job or an application. Anyone can verify it online.</p></Card>
      {err && <p className="text-sm text-amber-300">{err}</p>}
      {list === null && <p className="text-sm text-white/60">Loading…</p>}
      {list?.length === 0 && !err && <Card><p className="text-sm text-white/70">No certificates yet. Complete a class, and your scholar can issue one.</p></Card>}
      {list?.map((c) => (
        <button key={c.id} onClick={() => setOpen(c)} className="w-full text-left"><Card>
          <div className="flex items-center gap-3"><span className="text-3xl">🎓</span><div className="flex-1 min-w-0"><p className="font-bold truncate">{c.courseName}</p><p className="text-xs text-white/60 truncate">{c.schoolName} · {new Date(c.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p><p className="text-[11px] font-mono text-emerald-300">{c.id}</p></div>{c.revoked ? <span className="text-xs rounded-full bg-red-500/25 px-2 py-0.5">cancelled</span> : <span className="text-xs text-white/50">Open ›</span>}</div>
        </Card></button>
      ))}
      {open && <CertViewer cert={open} onClose={() => setOpen(null)} />}
    </Shell>
  );
}
