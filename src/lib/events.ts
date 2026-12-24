import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { guardSend, hasContactInfo } from "./safety";
import { authedPost } from "./ads";
import { pushTo } from "./notifications";

/* ---------- events: live online sessions and masjid events ---------- */
export type EventItem = { id: string; kind: "live" | "masjid"; title: string; desc: string; startAt: number; endAt: number; place: string; link: string; hostId: string; hostName: string; status: "pending" | "approved"; createdAt: number; recordingUrl?: string; liveNow?: boolean; chatOff?: boolean; price?: number; classId?: string; coHosts?: string[]; coHostNames?: Record<string, string> };
const mapE = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() })) as EventItem[];
async function approvedAll(): Promise<EventItem[]> { return mapE(await getDocs(query(collection(db, "events"), where("status", "==", "approved"), limit(300)))); }
/** Not yet finished (includes live now). Filtered here so no special index is needed. */
export async function upcomingEvents(): Promise<EventItem[]> { return (await approvedAll()).filter((e) => e.endAt >= Date.now()).sort((a, b) => a.startAt - b.startAt); }
/** Finished sessions, newest first. */
export async function pastEvents(): Promise<EventItem[]> { return (await approvedAll()).filter((e) => e.endAt < Date.now()).sort((a, b) => b.startAt - a.startAt).slice(0, 60); }
/** Approved sessions hosted by one person (two equality filters, so no index needed). */
export async function hostEvents(uid: string): Promise<EventItem[]> { return mapE(await getDocs(query(collection(db, "events"), where("hostId", "==", uid), where("status", "==", "approved"), limit(60)))); }
export async function getScholar(uid: string): Promise<Scholar | null> { try { const d = await getDoc(doc(db, "scholars", uid)); return d.exists() ? (d.data() as Scholar) : null; } catch { return null; } }
/** Paid sessions and class sessions keep their link and recording in a private document that only buyers, students and the host can read. */
export const isGated = (e: { price?: number; classId?: string }) => (e.price || 0) > 0 || !!e.classId;
export const setRecording = (id: string, url: string, gated = false) => gated ? setDoc(doc(db, "events", id, "private", "media"), { recordingUrl: url }, { merge: true }) : updateDoc(doc(db, "events", id), { recordingUrl: url });
export async function getPrivateMedia(id: string): Promise<{ link?: string; recordingUrl?: string } | null> { try { const d = await getDoc(doc(db, "events", id, "private", "media")); return d.exists() ? (d.data() as any) : null; } catch { return null; } }

/* ---------- Q&A inside a session ---------- */
export type QA = { id: string; uid: string; name: string; text: string; createdAt: number; answer?: string; answeredBy?: string; answeredAt?: number };
export async function getQA(eventId: string): Promise<QA[]> { return (await getDocs(query(collection(db, "events", eventId, "qa"), limit(200)))).docs.map((d) => ({ id: d.id, ...d.data() }) as QA).sort((a, b) => a.createdAt - b.createdAt); }
export const askInSession = (eventId: string, uid: string, name: string, text: string) => { guardSend("qa", text, 3, 60000); if (hasContactInfo(text)) throw new Error("Please do not share links, phone numbers or payment details. It is for your safety."); return addDoc(collection(db, "events", eventId, "qa"), { uid, name, text: text.trim().slice(0, 300), createdAt: Date.now() }); };
export const answerInSession = (eventId: string, qid: string, answer: string, by: string) => updateDoc(doc(db, "events", eventId, "qa", qid), { answer: answer.trim().slice(0, 1500), answeredBy: by, answeredAt: Date.now() });
export const deleteQA = (eventId: string, qid: string) => deleteDoc(doc(db, "events", eventId, "qa", qid));
export async function myEvents(uid: string) { return mapE(await getDocs(query(collection(db, "events"), where("hostId", "==", uid), limit(30)))).sort((a, b) => b.createdAt - a.createdAt); }
export async function pendingEvents() { return mapE(await getDocs(query(collection(db, "events"), where("status", "==", "pending"), limit(50)))).sort((a, b) => a.createdAt - b.createdAt); }
export async function createEvent(e: Omit<EventItem, "id" | "createdAt">) {
  const gated = isGated(e);
  const data: any = { ...e, createdAt: Date.now(), ...(gated ? { link: "" } : {}) };
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  const ref = await addDoc(collection(db, "events"), data);
  if (gated && e.link) await setDoc(doc(db, "events", ref.id, "private", "media"), { link: e.link }).catch(() => {});
  return ref;
}
export const approveEvent = (id: string) => updateDoc(doc(db, "events", id), { status: "approved" });
export const deleteEvent = (id: string) => deleteDoc(doc(db, "events", id));

/* ---------- scholars ---------- */
export type Scholar = { uid: string; name: string; bio: string; photo?: string | null; addedAt: number; share?: number };
/** Percent of each ticket sale the scholar keeps. Set by the admin per scholar; 100 when not set. */
export const shareOf = (s?: { share?: number } | null) => { const n = typeof s?.share === "number" ? s.share : 100; return Math.min(100, Math.max(0, n)) / 100; };
export const setScholarShare = (uid: string, pct: number) => updateDoc(doc(db, "scholars", uid), { share: Math.min(100, Math.max(0, Math.round(pct))) });
export async function getScholars(): Promise<Scholar[]> { return (await getDocs(query(collection(db, "scholars"), limit(100)))).docs.map((d) => d.data() as Scholar); }
export async function isScholar(uid: string): Promise<boolean> { try { return (await getDoc(doc(db, "scholars", uid))).exists(); } catch { return false; } }
export const addScholar = (s: Scholar) => setDoc(doc(db, "scholars", s.uid), s);
export const removeScholar = (uid: string) => deleteDoc(doc(db, "scholars", uid));

/* ---------- following a scholar ---------- */
export const followScholar = (suid: string, uid: string) => setDoc(doc(db, "scholars", suid, "followers", uid), { uid, at: Date.now() });
export const unfollowScholar = (suid: string, uid: string) => deleteDoc(doc(db, "scholars", suid, "followers", uid));
export async function isFollowingScholar(suid: string, uid: string): Promise<boolean> { try { return (await getDoc(doc(db, "scholars", suid, "followers", uid))).exists(); } catch { return false; } }
/** Only the scholar (and admin) can read the list. */
export async function followerCount(suid: string): Promise<number | null> { try { return (await getDocs(query(collection(db, "scholars", suid, "followers"), limit(1000)))).size; } catch { return null; } }
/** Push an alert to the scholar's followers (first 55 per call, because the push server allows 60 a minute). Runs in the background. */
export function notifyFollowers(hostId: string, title: string, body: string, route: string) {
  void (async () => {
    try {
      const ids = (await getDocs(query(collection(db, "scholars", hostId, "followers"), limit(55)))).docs.map((d) => d.id);
      for (const id of ids) await pushTo(id, title, body, route);
    } catch { /* not a scholar or offline */ }
  })();
}

/* ---------- letting a viewer speak (host only; the server changes the viewer's permission) ---------- */
/** The host adds or removes co-scholars who can broadcast in the same live room (max 6). */
export const setCoHosts = (id: string, coHosts: string[], coHostNames: Record<string, string>) => updateDoc(doc(db, "events", id), { coHosts: coHosts.slice(0, 6), coHostNames });
export const grantSpeak = (eventId: string, who: string, allow: boolean, video = false) => (video ? authedPost("/live/grant2", { eventId, who, allow, video: true }) : authedPost("/live/grant", { eventId, who, allow }));

/* ---------- invites ---------- */
export const INVITE_TIERS = [[1, "🌱", "First invite"], [5, "🌿", "5 friends"], [10, "🌳", "10 friends"], [25, "⭐", "25 friends"], [50, "🏆", "50 friends"]] as const;
export async function myInviteCode(uid: string): Promise<string> {
  const code = uid.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
  await updateDoc(doc(db, "users", uid), { inviteCode: code }).catch(() => {});
  return code;
}
export async function invitedCount(uid: string): Promise<number> { return (await getDocs(query(collection(db, "invites"), where("inviterId", "==", uid), limit(500)))).size; }
export async function myInviter(uid: string): Promise<string | null> { const d = await getDoc(doc(db, "invites", uid)); return d.exists() ? (d.data() as any).inviterId : null; }
/** Uses a friend's code. Each person can use one code, once. */
export async function useInviteCode(me: string, code: string): Promise<"ok" | "notfound" | "self" | "used"> {
  if (await myInviter(me)) return "used";
  const s = await getDocs(query(collection(db, "users"), where("inviteCode", "==", code.trim().toUpperCase()), limit(1)));
  if (s.empty) return "notfound";
  const inviterId = s.docs[0].id; if (inviterId === me) return "self";
  await setDoc(doc(db, "invites", me), { inviterId, inviteeId: me, at: Date.now() });
  return "ok";
}

/* ---------- scholar invitations (sent by the admin; only invited people see the Settings section) ---------- */
export type ScholarInvite = { uid: string; name: string; photo: string | null; status: "invited" | "accepted" | "declined"; invitedAt: number };
export const inviteScholar = (u: { uid: string; name: string; photo: string | null }) => setDoc(doc(db, "scholarInvites", u.uid), { uid: u.uid, name: u.name, photo: u.photo || null, status: "invited", invitedAt: Date.now() });
export async function getMyInvite(uid: string): Promise<ScholarInvite | null> { try { const d = await getDoc(doc(db, "scholarInvites", uid)); return d.exists() ? (d.data() as ScholarInvite) : null; } catch { return null; } }
export async function allInvites(): Promise<ScholarInvite[]> { return (await getDocs(query(collection(db, "scholarInvites"), limit(200)))).docs.map((d) => d.data() as ScholarInvite).sort((a, b) => b.invitedAt - a.invitedAt); }
export async function cancelInvite(uid: string) { await deleteDoc(doc(db, "scholarInvites", uid)); await deleteDoc(doc(db, "scholars", uid)).catch(() => {}); }
export async function acceptInvite(inv: ScholarInvite, bio: string) {
  await setDoc(doc(db, "scholars", inv.uid), { uid: inv.uid, name: inv.name, bio: bio.trim().slice(0, 200) || "Scholar", photo: inv.photo || null, addedAt: Date.now() });
  await updateDoc(doc(db, "scholarInvites", inv.uid), { status: "accepted" });
}
export const declineInvite = (uid: string) => updateDoc(doc(db, "scholarInvites", uid), { status: "declined" });
export const updateScholarBio = (uid: string, bio: string) => updateDoc(doc(db, "scholars", uid), { bio: bio.trim().slice(0, 200) || "Scholar" });
export async function resignScholar(uid: string) { await deleteDoc(doc(db, "scholars", uid)); await updateDoc(doc(db, "scholarInvites", uid), { status: "declined" }); }

export async function getEvent(id: string): Promise<EventItem | null> { const d = await getDoc(doc(db, "events", id)); return d.exists() ? ({ id: d.id, ...d.data() } as EventItem) : null; }
export const setLiveNow = (id: string, on: boolean) => updateDoc(doc(db, "events", id), { liveNow: on });

/* ---------- live room extras: chat, reactions, raised hands, polls ---------- */
export type ChatMsg = { id: string; uid: string; name: string; text: string; kind: "msg" | "react"; createdAt: number };
let chatSlow = false;
/** Big rooms: the app asks each student to wait longer between chat messages so the room stays readable and cheap. */
export const setChatSlow = (on: boolean) => { chatSlow = on; };
export const sendChat = (eventId: string, uid: string, name: string, text: string, kind: "msg" | "react" = "msg") => {
  if (kind === "msg") chatSlow ? guardSend("lchat", text, 1, 12000) : guardSend("lchat", text, 6, 15000);
  return addDoc(collection(db, "events", eventId, "chat"), { uid, name, text: text.trim().slice(0, 300), kind, createdAt: Date.now() });
};
export type Ban = { uid: string; name: string; at: number };
export const banFromSession = (eventId: string, uid: string, name: string) => setDoc(doc(db, "events", eventId, "bans", uid), { uid, name: name.slice(0, 60), at: Date.now() });
export const unbanFromSession = (eventId: string, uid: string) => deleteDoc(doc(db, "events", eventId, "bans", uid));
export const isBanned = async (eventId: string, uid: string) => { try { return (await getDoc(doc(db, "events", eventId, "bans", uid))).exists(); } catch { return false; } };
export async function sessionBans(eventId: string): Promise<Ban[]> { try { return (await getDocs(collection(db, "events", eventId, "bans"))).docs.map((d) => d.data() as Ban); } catch { return []; } }
export const kickFromLive = (eventId: string, who: string) => authedPost("/live/kick", { eventId, who });
export const deleteChat = (eventId: string, id: string) => deleteDoc(doc(db, "events", eventId, "chat", id));
export const raiseHand = (eventId: string, uid: string, name: string) => setDoc(doc(db, "events", eventId, "hands", uid), { uid, name, at: Date.now() });
export const lowerHand = (eventId: string, uid: string) => deleteDoc(doc(db, "events", eventId, "hands", uid));
export const setChatOff = (eventId: string, on: boolean) => updateDoc(doc(db, "events", eventId), { chatOff: on });
export type Poll = { id: string; q: string; options: string[]; open: boolean; createdAt: number };
export const createPoll = (eventId: string, q: string, options: string[]) => addDoc(collection(db, "events", eventId, "polls"), { q: q.trim().slice(0, 150), options: options.map((o) => o.trim().slice(0, 60)).filter(Boolean).slice(0, 5), open: true, createdAt: Date.now() });
export const closePoll = (eventId: string, pid: string) => updateDoc(doc(db, "events", eventId, "polls", pid), { open: false });
export const votePoll = (eventId: string, pid: string, uid: string, choice: number) => setDoc(doc(db, "events", eventId, "polls", pid, "votes", uid), { choice, at: Date.now() });
