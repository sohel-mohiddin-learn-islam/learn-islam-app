import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";

import { auth, db } from "./firebase";

const WORKER = ((import.meta.env.VITE_AI_TUTOR_ENDPOINT as string | undefined) || "").replace(/\/$/, "");
const PUSH_TEXT: Record<string, string> = {
  follow: "started following you",
  like: "liked your post",
  comment: "commented on your post",
  request: "sent you a follow request",
  mention: "mentioned you",
  message: "sent you a message",
};

/** Ask the free push server to wake the other phone (works even when the app is closed). */
async function sendPush(toUid: string, type: string, text?: string, route?: string) {
  if (!WORKER || !auth.currentUser) return;
  try {
    const token = await auth.currentUser.getIdToken();
    const name = auth.currentUser.displayName || "Someone";
    const body = type === "message" && text ? text : `${PUSH_TEXT[type] || "sent a notification"}${type === "comment" && text ? `: ${text}` : ""}`;
    const r = await fetch(`${WORKER}/push`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ toUid, route, title: type === "message" ? name : "Learn Islam", body: type === "message" ? body : `${name} ${body}` }),
    });
    const j: any = await r.json().catch(() => ({}));
    try { localStorage.setItem("li_push_last", `${type}: server ${r.status}, receiver phones ${j.tokens ?? "?"}, sent ${j.sent ?? 0}${j.error ? ", " + j.error : ""}${j.errors?.length ? ", FCM " + j.errors.join("|") : ""}`); } catch {}
  } catch (e: any) { try { localStorage.setItem("li_push_last", `${type}: failed ${e?.message || e}`); } catch {} }
}

/** Send one custom alert to a person's phones (used for scholar sessions). Never throws. */
export async function pushTo(toUid: string, title: string, body: string, route: string) {
  if (!WORKER || !auth.currentUser) return;
  try {
    const token = await auth.currentUser.getIdToken();
    await fetch(`${WORKER}/push`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ toUid, title, body, route }) });
  } catch { /* best effort */ }
}

/** Diagnostic: asks the push server to send a test alert to this user's own phones. Returns a readable result. */
export async function testPush(): Promise<string> {
  if (!WORKER) return "Push server address is missing in this build.";
  if (!auth.currentUser) return "Not signed in.";
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch(`${WORKER}/push`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ toUid: auth.currentUser.uid, title: "Learn Islam", body: "Test notification ✅", test: true }),
    });
    const j: any = await r.json().catch(() => ({}));
    let reg = "";
    try { reg = localStorage.getItem("li_push_status") || ""; } catch {}
    return `Server ${r.status}. Phones registered: ${j.tokens ?? 0}. Sent: ${j.sent ?? 0}.${j.error ? "\nError: " + j.error : ""}${j.errors?.length ? "\nFCM: " + j.errors.join(" | ") : ""}\nThis phone: ${reg || "no status yet"}\nLast push I sent: ${(() => { try { return localStorage.getItem("li_push_last") || "none yet"; } catch { return "?"; } })()}`;
  } catch (e: any) {
    return "Could not reach the push server: " + (e?.message || e);
  }
}

export type NotifType = "follow" | "like" | "comment" | "request" | "mention" | "message";

export type Notif = {
  id: string;
  type: NotifType;
  fromId: string;
  postId?: string;
  thumb?: string | null;
  text?: string;
  createdAt: number;
  read: boolean;
};

/** Tell `toUid` that `fromId` did something. The id is fixed per action so repeating it never duplicates. */
export async function notify(
  toUid: string,
  fromId: string,
  type: NotifType,
  extra: { postId?: string; thumb?: string | null; text?: string; key?: string } = {}
) {
  if (toUid === fromId) return;
  const id = `${type}_${fromId}_${extra.key || extra.postId || ""}`;
  await setDoc(doc(db, "users", toUid, "notifications", id), {
    type,
    fromId,
    postId: extra.postId || null,
    thumb: extra.thumb || null,
    text: extra.text || "",
    createdAt: Date.now(),
    read: false,
  }).catch((e) => console.warn("Could not send notification:", e));
  const key = extra.key || "";
  const route =
    type === "message"
      ? key.startsWith("group_") ? `/group/${key.slice(6)}`
      : key.startsWith("gcall_") ? "/messages"
      : `/chat/${fromId}`
    : type === "follow" || type === "request" ? `/user/${fromId}`
    : "/notifications";
  void sendPush(toUid, type, extra.text, route);
}

export function watchNotifications(uid: string, cb: (n: Notif[]) => void, onError?: (e: any) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, "users", uid, "notifications"), orderBy("createdAt", "desc"), limit(100)),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }) as Notif)),
    onError
  );
}

export async function markAllRead(uid: string, items: Notif[]) {
  await Promise.all(
    items.filter((n) => !n.read).map((n) => updateDoc(doc(db, "users", uid, "notifications", n.id), { read: true }).catch(() => {}))
  );
}

export async function clearAll(uid: string) {
  const snap = await getDocs(collection(db, "users", uid, "notifications"));
  const { deleteDoc } = await import("firebase/firestore");
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
}
