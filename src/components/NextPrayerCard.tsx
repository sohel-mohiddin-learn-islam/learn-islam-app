import { useEffect, useState } from "react";

export type Upcoming = { name: string; at: number };
export const ADHAN_CHOICES = [
  { id: "azan", label: "Full adhan", ch: "prayer-azan-v3", sound: "azan" as string | undefined },
  { id: "short", label: "Short reminder", ch: "prayer-short-v1", sound: "azan_reminder" as string | undefined },
  { id: "default", label: "Phone sound", ch: "prayer-default-v1", sound: undefined },
  { id: "silent", label: "Silent", ch: "prayer-silent-v1", sound: undefined },
];
export const getAdhan = () => { try { return localStorage.getItem("li_adhan") || "azan"; } catch { return "azan"; } };

/** Next prayer with a live countdown, and a picker for the reminder sound. */
export default function NextPrayerCard({ list, adhan, onAdhan }: { list: Upcoming[]; adhan: string; onAdhan: (id: string) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const next = list.find((p) => p.at > now);
  if (!next) return null;
  const s = Math.max(0, Math.floor((next.at - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const preview = () => { try { const a = new Audio("/azan.mp3"); a.play(); setTimeout(() => a.pause(), 8000); } catch { /* ignore */ } };
  return (
    <div className="mx-4 mt-4 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Next prayer</p>
          <p className="text-xl font-bold">{next.name} · {new Date(next.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
        </div>
        <p className="text-2xl font-mono font-bold text-primary">{pad(Math.floor(s / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}</p>
      </div>
      <p className="text-xs text-muted-foreground mt-3 mb-1.5">Reminder sound</p>
      <div className="flex flex-wrap gap-2">
        {ADHAN_CHOICES.map((c) => (
          <button key={c.id} onClick={() => { onAdhan(c.id); if (c.id === "azan") preview(); }} className={`rounded-full px-3 py-1.5 text-sm border ${adhan === c.id ? "border-primary bg-primary/10 font-semibold" : "border-border"}`}>{c.label}</button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-3">Tip: touch and hold your home screen → Widgets → Learn Islam to add the prayer widget.</p>
    </div>
  );
}
