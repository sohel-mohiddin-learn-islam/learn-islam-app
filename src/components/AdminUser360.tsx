import { useState } from "react";
import { useLocation } from "wouter";
import { allUsersCsv, fmt, loadUser360, user360Text, type User360 } from "@/lib/adminUser";

async function saveText(name: string, text: string) {
  try {
    const f = new File([text], name, { type: "text/plain" });
    if ((navigator as any).canShare?.({ files: [f] })) { await (navigator as any).share({ files: [f], title: name }); return; }
  } catch { /* fall through to download */ }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = name; a.click();
}

/** Admin → People: every detail of one account, plus a CSV of all accounts. */
export default function AdminUser360({ uid, name, onClose }: { uid: string; name: string; onClose: () => void }) {
  const [, setLocation] = useLocation();
  const [d, setD] = useState<User360 | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [view, setView] = useState<"sections" | "timeline">("sections");
  const [err, setErr] = useState("");
  useState(() => { loadUser360(uid).then(setD).catch((e) => setErr(e?.message || "Could not load")); });
  const p = d?.profile || {};
  const last = d?.days.length ? d.days[d.days.length - 1] : "never seen";
  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 pb-16">
        <div className="flex items-center gap-3 mb-3"><button onClick={onClose} className="text-2xl" aria-label="Close">←</button><h2 className="text-lg font-bold truncate">{name}</h2></div>
        {err && <p className="text-red-500 text-sm">{err}</p>}
        {!d && !err && <p className="text-foreground/60">Loading everything about this account…</p>}
        {d && (<>
          <div className="rounded-2xl border border-border p-3 mb-3 text-sm">
            <p className="font-semibold">{p.displayName || "—"} {p.verified ? "✅" : ""}</p>
            <p className="text-foreground/60 break-all">{p.email || "no email"} · {uid}</p>
            <p className="mt-1">Last active: <b>{last}</b> · active days: <b>{d.days.length}</b></p>
            <div className="flex flex-wrap gap-2 mt-2">
              {d.sections.filter((x) => x.count).map((x) => <span key={x.key} className="rounded-full bg-muted px-2 py-0.5 text-xs">{x.icon} {x.count}</span>)}
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => setLocation(`/profile/${uid}`)} className="flex-1 rounded-full bg-muted py-2 text-sm font-semibold">Open profile</button>
              <button onClick={() => saveText(`user-${(p.displayName || uid).toString().replace(/\W+/g, "_")}.txt`, user360Text(d))} className="flex-1 rounded-full bg-primary text-primary-foreground py-2 text-sm font-semibold">⬇️ Save full report</button>
            </div>
          </div>
          <div className="flex gap-2 mb-3">
            {(["sections", "timeline"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={`flex-1 rounded-full py-1.5 text-sm ${view === v ? "bg-primary text-primary-foreground font-semibold" : "bg-muted"}`}>{v === "sections" ? "By section" : "Every moment"}</button>)}
          </div>
          {view === "timeline" && (d.timeline.length ? d.timeline.map((r, i) => (
            <div key={i} className="py-2 border-b border-border text-sm"><p className="text-xs text-foreground/50">{fmt(r.at)} · {r.sec}</p><p>{r.text}</p></div>
          )) : <p className="text-foreground/60 text-sm">No dated activity found.</p>)}
          {view === "sections" && (<>
            <details className="rounded-xl border border-border p-3 mb-2"><summary className="font-semibold cursor-pointer">🪪 Profile fields</summary>
              <div className="mt-2 text-xs space-y-1 break-all">{Object.entries(p).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => <p key={k}><b>{k}:</b> {typeof v === "object" ? JSON.stringify(v).slice(0, 200) : String(v)}</p>)}</div></details>
            <details className="rounded-xl border border-border p-3 mb-2"><summary className="font-semibold cursor-pointer">📆 Active days ({d.days.length})</summary><p className="mt-2 text-xs">{d.days.slice(-90).join(" · ") || "—"}</p></details>
            {d.sections.map((x) => (
              <details key={x.key} open={open === x.key} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setOpen(x.key)} className="rounded-xl border border-border p-3 mb-2">
                <summary className="font-semibold cursor-pointer">{x.icon} {x.title} <span className="text-foreground/50 font-normal">({x.denied ? "no access" : x.count})</span></summary>
                <div className="mt-2">{x.rows.slice(0, 60).map((r, i) => (
                  <div key={i} className="py-1.5 border-b border-border/60 text-sm"><span className="text-xs text-foreground/50">{fmt(r.at)}</span><br />{r.link ? <button onClick={() => setLocation(r.link!)} className="text-left underline">{r.text}</button> : r.text}</div>
                ))}{x.count > 60 && <p className="text-xs text-foreground/50 mt-1">+{x.count - 60} more in the saved report</p>}{!x.count && !x.denied && <p className="text-xs text-foreground/50">Nothing yet.</p>}</div>
              </details>
            ))}
          </>)}
          <p className="text-xs text-foreground/50 mt-4">Private chats, call content and phone backups are not readable by the admin, by design.</p>
        </>)}
      </div>
    </div>
  );
}

export function ExportAllUsers() {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} onClick={async () => { setBusy(true); try { await saveText("learn-islam-all-users.csv", await allUsersCsv()); } catch (e: any) { alert(e?.message || "Failed"); } setBusy(false); }} className="w-full rounded-full bg-muted py-2.5 text-sm font-semibold mb-3 disabled:opacity-60">{busy ? "Preparing…" : "⬇️ Download all users (CSV)"}</button>;
}
