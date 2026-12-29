import { useEffect, useState } from "react";
import { Share } from "@capacitor/share";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { BUILD, otaApplyNow, otaCheck, otaJustUpdated, otaState, otaSubscribe } from "@/lib/ota";
import { autoOn, backupNow, deleteMyData, exportMyData, lastBackup, restoreNow, setAuto } from "@/lib/backup";

/** Cloud backup, a copy of your data, and account deletion. */
export default function MyData() {
  const { user, signOut } = useAuth();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(""), [auto, setAutoState] = useState(autoOn()), [last, setLast] = useState(lastBackup()), [confirmText, setConfirmText] = useState("");
  useEffect(() => { setLast(lastBackup()); }, [busy]);
  const [ota, setOta] = useState(otaState());
  useEffect(() => otaSubscribe(setOta), []);
  if (!user) return <Shell title="My data"><p>Please sign in.</p></Shell>;
  const run = async (name: string, f: () => Promise<void>) => { setBusy(name); setMsg(""); try { await f(); } catch (e: any) { setMsg(e?.message || "Something went wrong."); } setBusy(""); };
  const backup = () => run("b", async () => { const n = await backupNow(user.uid); setMsg(`Backed up ${n} items.`); });
  const restore = () => run("r", async () => { if (!confirm("Replace the data on this phone with your last backup?")) return; const n = await restoreNow(user.uid); setMsg(n === null ? "No backup found yet." : `Restored ${n} items. Reopen the app to see them everywhere.`); });
  const exp = () => run("e", async () => { const d = await exportMyData(user.uid); const text = JSON.stringify(d, null, 2); try { await Share.share({ title: "My Learn Islam data", text, dialogTitle: "Save or send your data" }); } catch { try { await navigator.clipboard.writeText(text); setMsg("Copied your data to the clipboard."); } catch { setMsg("Could not export on this device."); } } });
  const del = () => run("d", async () => {
    if (confirmText.trim().toUpperCase() !== "DELETE") { setMsg("Type DELETE to confirm."); return; }
    await deleteMyData(user.uid);
    try { await FirebaseAuthentication.deleteUser(); } catch (e: any) { setMsg("Your data was removed, but Google needs a fresh sign-in to finish deleting the login. Sign out, sign in again, and tap delete once more."); return; }
    try { await signOut(); } catch { /* ignore */ }
    window.location.href = import.meta.env.BASE_URL || "/";
  });
  return (
    <Shell title="My data">
      <Hero><p className="text-2xl font-bold">Your data is yours</p><p className="text-sm text-white/70 mt-1">Back up your habits and progress, take a copy, or delete your account.</p></Hero>
      <Card><p className="font-semibold">Cloud backup</p><p className="text-xs text-white/55 mb-2">Saves Daily Deeds, tasbih, memorisation, Qur'an plan, Qaza, Zakat numbers and settings, so a new phone does not start from zero. {last ? "Last backup: " + new Date(last).toLocaleString() : "No backup yet."}</p>
        <label className="flex items-center gap-2 text-sm mb-2"><input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); setAutoState(e.target.checked); }} /> Back up automatically once a day</label>
        <div className="flex gap-2"><Btn disabled={!!busy} onClick={backup} className="flex-1">{busy === "b" ? "Saving…" : "Back up now"}</Btn><button disabled={!!busy} onClick={restore} className="flex-1 rounded-2xl bg-white/10 py-3 font-semibold">{busy === "r" ? "Restoring…" : "Restore"}</button></div></Card>
      <Card><p className="font-semibold">Download my data</p><p className="text-xs text-white/55 mb-2">A copy of your profile, reels, questions, tips, donations and phone data as a text file you can save or share.</p><button disabled={!!busy} onClick={exp} className="w-full rounded-2xl bg-white/10 py-3 font-semibold">{busy === "e" ? "Preparing…" : "Export my data"}</button></Card>
      <Card className="border-red-400/40"><p className="font-semibold text-red-300">Delete my account</p><p className="text-xs text-white/55 my-2">This removes your profile, reels, stories, follows, questions and backup, and then your login. It cannot be undone. Messages you sent stay visible to the other person. Payments you made are kept for accounting, as the law requires.</p>
        <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type DELETE" className="w-full bg-white/10 rounded-xl px-3 py-2.5 outline-none mb-2" /><button disabled={!!busy} onClick={del} className="w-full rounded-2xl bg-red-500 py-3 font-bold">{busy === "d" ? "Deleting…" : "Delete my account"}</button></Card>
      <Card><p className="font-semibold">App updates</p><p className="text-xs text-white/55 mb-2">Updates download by themselves when you are online, and start the next time you leave and open the app. Everything saved on your phone stays. App build {BUILD || "web"}.</p>
        <Btn disabled={busy === "u" || ota.phase === "checking" || ota.phase === "downloading"} onClick={async () => { setBusy("u"); setMsg(""); const r = await otaCheck(true); setMsg(r === "latest" ? `✅ You already have the latest version (build ${BUILD}).` : r === "web" ? "On the website you always get the latest version." : ""); setBusy(""); }} className="w-full">{ota.phase === "downloading" ? `Downloading… ${ota.pct}%` : busy === "u" || ota.phase === "checking" ? "Checking…" : "Check for updates"}</Btn></Card>
      {otaJustUpdated() > 0 && !msg && <p className="rounded-xl bg-emerald-500/20 text-emerald-300 text-sm px-3 py-2 font-semibold">✅ Successfully updated! You are on build {BUILD}.</p>}
      {ota.phase === "downloading" && (
        <div className="rounded-xl bg-white/10 text-sm px-3 py-2"><p className="mb-1.5">⬇️ Downloading the new version in the background… you can keep using the app.</p><div className="h-2 rounded-full bg-white/15 overflow-hidden"><div className="h-full bg-emerald-400" style={{ width: `${Math.max(3, ota.pct)}%` }} /></div></div>
      )}
      {(ota.phase === "downloading" || ota.phase === "error") && (
        <div className="rounded-xl bg-white/5 text-xs px-3 py-2 text-white/70">
          {ota.note && <p className="whitespace-pre-line mb-2">{ota.note}</p>}
          <p className="mb-1.5">Update stuck? Download the full app once, then open the file to install over this one (your data stays).</p>
          <a href="https://github.com/sohel-mohiddin-learn-islam/learn-islam-app/releases/download/apk-latest/learn-islam.apk" target="_blank" rel="noopener noreferrer" className="block text-center rounded-lg bg-white/15 py-2 font-semibold text-white">⬇️ Download full app (APK)</a>
        </div>
      )}
      {ota.phase === "ready" && (
        <div className="rounded-xl bg-emerald-500/15 text-sm px-3 py-2">
          <p className="text-emerald-300 font-semibold mb-2">✅ The new version is downloaded.</p>
          <button onClick={async () => { if (!(await otaApplyNow())) setMsg("Close the app and open it again to start the new version."); }} className="w-full rounded-xl bg-emerald-400 text-black font-bold py-2.5">Restart now to update</button>
        </div>
      )}
      {ota.phase === "error" && <p className="rounded-xl bg-red-500/15 text-red-200 text-sm px-3 py-2">{ota.err}</p>}
      {msg && <p className="rounded-xl bg-white/10 text-sm px-3 py-2">{msg}</p>}
    </Shell>
  );
}
