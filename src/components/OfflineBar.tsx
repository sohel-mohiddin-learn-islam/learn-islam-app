import { useEffect, useState } from "react";
import { OFFLINE_FLAG, downloadQuran, idbGet } from "@/lib/offline";

/** "Save the Qur'an on this phone" card for the Qur'an page. */
export default function OfflineBar() {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState("");
  useEffect(() => { idbGet(OFFLINE_FLAG).then((v) => setSaved(!!v)).catch(() => {}); }, []);
  const go = async () => {
    setBusy(true); setErr(""); setPct(0);
    try { await downloadQuran((d, t) => setPct(Math.round((d / t) * 100))); setSaved(true); }
    catch { setErr("Could not finish. Check your internet and try again."); }
    setBusy(false);
  };
  if (saved) return <p className="text-center text-sm text-primary my-3">✓ The whole Qur'an is saved on this phone. Duas, prayer guide and Prophet stories also work offline.</p>;
  return (
    <div className="rounded-2xl border border-border bg-card p-4 my-4 flex items-center gap-3">
      <span className="text-2xl">📥</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold">Read the Qur'an offline</p>
        <p className="text-xs text-muted-foreground">{busy ? `Saving… ${pct}%` : "Save all 114 surahs on this phone (about 10 MB). Needs internet once."}</p>
        {busy && <div className="h-1.5 rounded-full bg-muted mt-2 overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>}
        {err && <p className="text-xs text-red-400 mt-1">{err}</p>}
      </div>
      {!busy && <button onClick={go} className="rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold">Save</button>}
    </div>
  );
}
