import { useState } from "react";
import { REPORT_REASONS, sendReport, type ReportKind } from "@/lib/reports";

export type ReportTarget = { kind: ReportKind; targetId: string; ownerId: string; ownerName?: string; preview?: string };

/** Bottom sheet: pick a reason, optionally add details, send the report to the admin. */
export default function ReportSheet({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const send = async () => {
    if (!reason) return;
    setBusy(true); setErr("");
    try { await sendReport({ ...target, reason, detail }); setDone(true); }
    catch (e: any) { setErr(e?.message || "Could not send the report."); }
    setBusy(false);
  };
  return (
    <div className="fixed inset-0 z-[9500] bg-black/60 flex items-end" onClick={onClose}>
      <div className="w-full max-w-lg mx-auto bg-background text-foreground rounded-t-3xl p-5 pb-7 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-2">✅</div>
            <p className="font-semibold text-lg">Thank you</p>
            <p className="text-sm text-foreground/60 mt-1">We will review this report and remove anything that breaks our rules.</p>
            <button onClick={onClose} className="mt-5 w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold">Done</button>
          </div>
        ) : (
          <>
            <p className="font-bold text-lg mb-1">Report</p>
            <p className="text-sm text-foreground/60 mb-3">Why are you reporting this? Your report is private.</p>
            <div className="space-y-2 mb-3">
              {REPORT_REASONS.map((r) => (
                <button key={r} onClick={() => setReason(r)} className={`w-full text-left px-4 py-3 rounded-xl border ${reason === r ? "border-primary bg-primary/10 font-semibold" : "border-border"}`}>{r}</button>
              ))}
            </div>
            <textarea value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={300} rows={2} placeholder="More details (optional)" className="w-full bg-muted rounded-xl px-3 py-2 outline-none mb-3" />
            {err && <p className="text-sm text-red-400 mb-2">{err}</p>}
            <button disabled={!reason || busy} onClick={send} className="w-full rounded-full bg-red-600 text-white py-3 font-semibold disabled:opacity-40">{busy ? "Sending…" : "Send report"}</button>
          </>
        )}
      </div>
    </div>
  );
}
