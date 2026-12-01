import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

const SKIP = ["li_pending", "li_kids", "li_backup_at", "li_autobackup", "li_offline"];
const isMine = (k: string) => (k.startsWith("li_") || k === "li-prefs" || k === "prayerTimeOffsets") && !SKIP.some((s) => k.startsWith(s));

export function collectLocal(): Record<string, string> {
  const o: Record<string, string> = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (isMine(k)) o[k] = localStorage.getItem(k) || ""; } } catch { /* ignore */ }
  return o;
}
export async function backupNow(uid: string): Promise<number> {
  const data = collectLocal();
  const json = JSON.stringify(data);
  if (json.length > 900000) throw new Error("Your data is too large to back up.");
  await setDoc(doc(db, "backups", uid), { uid, data: json, at: Date.now() });
  try { localStorage.setItem("li_backup_at", String(Date.now())); } catch { /* ignore */ }
  return Object.keys(data).length;
}
export async function restoreNow(uid: string): Promise<number | null> {
  const s = await getDoc(doc(db, "backups", uid)); if (!s.exists()) return null;
  const data = JSON.parse((s.data() as any).data || "{}") as Record<string, string>;
  let n = 0; for (const [k, v] of Object.entries(data)) if (isMine(k)) { try { localStorage.setItem(k, v); n++; } catch { /* ignore */ } }
  return n;
}
export const lastBackup = (): number => { try { return +(localStorage.getItem("li_backup_at") || 0); } catch { return 0; } };
export const autoOn = (): boolean => { try { return localStorage.getItem("li_autobackup") !== "off"; } catch { return true; } };
export const setAuto = (on: boolean) => { try { localStorage.setItem("li_autobackup", on ? "on" : "off"); } catch { /* ignore */ } };
/** Runs once a day when someone is signed in; also notes today as an active day for the admin's numbers. */
export async function dailyTasks(uid: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (localStorage.getItem("li_active_day") !== day) { await setDoc(doc(db, "dailyActive", `${day}_${uid}`), { uid, day, at: Date.now() }).then(() => localStorage.setItem("li_active_day", day)).catch(() => {}); }
  if (autoOn() && Date.now() - lastBackup() > 86400000) await backupNow(uid).catch(() => {});
}

/** Everything about this person that the app can read, for the export file. */
export async function exportMyData(uid: string) {
  const safe = async (c: string, field: string) => { try { return (await getDocs(query(collection(db, c), where(field, "==", uid)))).docs.map((d) => ({ id: d.id, ...d.data() })); } catch { return []; } };
  const profile = await getDoc(doc(db, "users", uid)).then((d) => d.data() || null).catch(() => null);
  return { exportedAt: new Date().toISOString(), profile, posts: await safe("posts", "userId"), questions: await safe("questions", "askerId"), tipsReceived: await safe("tips", "toId"), tipsSent: await safe("tips", "fromId"), donations: await safe("donations", "donorId"), naatRequests: await safe("naatRequests", "ownerId"), phoneData: collectLocal() };
}

/** Deletes what the app owns for this person. Chats stay visible to the other person. */
export async function deleteMyData(uid: string) {
  const del = async (c: string, field: string) => { try { const s = await getDocs(query(collection(db, c), where(field, "==", uid))); await Promise.all(s.docs.map((d) => deleteDoc(d.ref))); } catch { /* ignore */ } };
  await Promise.all([del("posts", "userId"), del("questions", "askerId"), del("duaRequests", "uid"), del("follows", "followerId"), del("follows", "followingId"), del("followRequests", "from"), del("followRequests", "to")]);
  for (const sub of ["stories", "highlights", "closeStories", "tokens", "notifications", "saved", "collections", "closeFriends"]) {
    try { const s = await getDocs(collection(db, "users", uid, sub)); await Promise.all(s.docs.map((d) => deleteDoc(d.ref))); } catch { /* ignore */ }
  }
  await deleteDoc(doc(db, "backups", uid)).catch(() => {});
  await deleteDoc(doc(db, "users", uid)).catch(() => {});
}
