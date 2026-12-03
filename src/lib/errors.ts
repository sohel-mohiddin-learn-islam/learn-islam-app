import { addDoc, collection, deleteDoc, getDocs, limit, orderBy, query } from "firebase/firestore";
import { auth, db } from "./firebase";

export type AppError = { id: string; message: string; where: string; route: string; ua: string; uid: string; at: number; count?: number };
const seen = new Set<string>();
let sent = 0;

/** Sends a short crash note to the admin. At most 5 per app session, and never the same one twice. */
export function reportError(message: string, where = "") {
  try {
    const key = (message + where).slice(0, 200);
    if (!auth.currentUser || seen.has(key) || sent >= 5) return;
    if (/ResizeObserver|Script error|network|Failed to fetch|Load failed|AbortError/i.test(message)) return;
    seen.add(key); sent++;
    addDoc(collection(db, "appErrors"), {
      message: String(message).slice(0, 300), where: String(where).slice(0, 300), route: location.pathname.slice(0, 80),
      ua: navigator.userAgent.slice(0, 160), uid: auth.currentUser.uid, at: Date.now(),
    }).catch(() => {});
  } catch { /* ignore */ }
}
export function initErrorReporting() {
  window.addEventListener("error", (e) => reportError(e.message || "error", `${e.filename || ""}:${e.lineno || ""}`));
  window.addEventListener("unhandledrejection", (e) => reportError(String((e.reason && (e.reason.message || e.reason)) || "promise rejected"), "promise"));
}
export async function getErrors(): Promise<AppError[]> { return (await getDocs(query(collection(db, "appErrors"), orderBy("at", "desc"), limit(40)))).docs.map((d) => ({ id: d.id, ...(d.data() as any) })); }
export async function clearErrors() { const s = await getDocs(query(collection(db, "appErrors"), limit(200))); await Promise.all(s.docs.map((d) => deleteDoc(d.ref))); }
