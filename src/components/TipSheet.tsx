import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { hasPaymentServer } from "@/lib/ads";
import { TIP_AMOUNTS, finishTip, startTip } from "@/lib/tips";

/** Bottom sheet: choose an amount and pay a small tip to a creator. */
export default function TipSheet({ to, postId, onClose, onDone }: { to: { id: string; name: string }; postId?: string; onClose: () => void; onDone?: (amount: number) => void }) {
  const { user } = useAuth();
  const [amt, setAmt] = useState(50);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const go = async () => {
    if (!user) return setErr("Please sign in first.");
    if (!hasPaymentServer) return setErr("Payments are not available right now.");
    setBusy(true); setErr("");
    try {
      await startTip(user, to, amt, postId);
      const ok = await finishTip(user);
      if (ok) { setDone(true); onDone?.(amt); } else setErr("We did not receive the payment. If you paid, nothing is lost: contact us with your payment id.");
    } catch (e: any) { setErr(e?.message || "Could not start the payment."); }
    setBusy(false);
  };
  return (
    <div className="fixed inset-0 z-[9500] bg-black/60 flex items-end" onClick={busy ? undefined : onClose}>
      <div className="w-full max-w-lg mx-auto bg-background text-foreground rounded-t-3xl p-5 pb-7" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-2">💚</div>
            <p className="font-semibold text-lg">Tip sent to {to.name}</p>
            <p className="text-sm text-foreground/60 mt-1">Jazakallahu khayran for supporting good content.</p>
            <button onClick={onClose} className="mt-5 w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold">Done</button>
          </div>
        ) : (
          <>
            <p className="font-bold text-lg">Tip {to.name}</p>
            <p className="text-sm text-foreground/60 mb-3">The creator receives 100% of your tip.</p>
            <div className="grid grid-cols-5 gap-2 mb-3">
              {TIP_AMOUNTS.map((a) => <button key={a} onClick={() => setAmt(a)} className={`rounded-xl py-3 font-semibold border ${amt === a ? "border-primary bg-primary/10" : "border-border"}`}>₹{a}</button>)}
            </div>
            {err && <p className="text-sm text-red-400 mb-2">{err}</p>}
            <button disabled={busy} onClick={go} className="w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-50">{busy ? "Waiting for payment…" : `Send ₹${amt}`}</button>
            <p className="text-xs text-foreground/50 text-center mt-2">Tips are not refundable.</p>
          </>
        )}
      </div>
    </div>
  );
}
