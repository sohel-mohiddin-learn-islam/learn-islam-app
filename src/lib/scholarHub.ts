import { addDoc, collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { db } from "./firebase";
import { pushTo } from "./notifications";
import { followerCount, hostEvents } from "./events";
import { teacherClasses } from "./school";
import { hostTickets } from "./tickets";
import { balanceOf, getMyPayouts, getTipsReceived } from "./tips";
import { avg, scholarReviews } from "./reviews";
import { SITE } from "./certs";
import { THEMES } from "./shareCard";

/* ================= dashboard ================= */
export type HubStats = {
  followers: number | null; classes: number; students: number; upcoming: number; sessionsDone: number;
  rating: number; ratings: number; balance: number; total: number; week: number; month: number; pending: number;
};
export async function hubStats(uid: string): Promise<HubStats> {
  const now = Date.now();
  const [followers, ev, cls, tips, tix, pays, revs, pend] = await Promise.all([
    followerCount(uid).catch(() => null), hostEvents(uid).catch(() => []), teacherClasses(uid).catch(() => []),
    getTipsReceived(uid).catch(() => []), hostTickets(uid).catch(() => []), getMyPayouts(uid).catch(() => []),
    scholarReviews(uid).catch(() => []),
    getCountFromServer(query(collection(db, "bookings"), where("scholarId", "==", uid), where("status", "==", "requested"))).then((s) => s.data().count).catch(() => 0),
  ]);
  const counts = await Promise.all(cls.map((c) => getCountFromServer(collection(db, "classes", c.id, "students")).then((s) => s.data().count).catch(() => 0)));
  const money = [...tips.map((t: any) => ({ at: t.createdAt, a: t.creatorShare })), ...tix.map((k: any) => ({ at: k.createdAt, a: k.amount }))];
  const since = (d: number) => money.filter((m) => m.at >= now - d * 86400000).reduce((a, m) => a + (m.a || 0), 0);
  return {
    followers, classes: cls.length, students: counts.reduce((a, b) => a + b, 0),
    upcoming: ev.filter((e) => e.endAt >= now).length, sessionsDone: ev.filter((e) => e.endAt < now).length,
    rating: avg(revs), ratings: revs.length,
    balance: balanceOf([...tips, ...tix.map((k: any) => ({ creatorShare: k.amount }))] as any, pays),
    total: money.reduce((a, m) => a + (m.a || 0), 0), week: since(7), month: since(30), pending: pend,
  };
}

/* ================= scholar room (scholars only) ================= */
export type RoomMsg = { id: string; from: string; name: string; text: string; at: number };
const roomCol = () => collection(db, "scholarRoom", "main", "messages");
export const watchRoom = (cb: (m: RoomMsg[]) => void, err?: () => void) =>
  onSnapshot(query(roomCol(), orderBy("at", "desc"), limit(80)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).reverse()), err);
export const sendRoom = (u: { uid: string; name: string }, text: string) => addDoc(roomCol(), { from: u.uid, name: u.name, text: text.trim().slice(0, 600), at: Date.now() });
export const deleteRoomMsg = (id: string) => deleteDoc(doc(db, "scholarRoom", "main", "messages", id));
export type Monthly = { uid: string; name: string; month: string };
export async function scholarOfMonth(): Promise<Monthly | null> { try { const d = await getDoc(doc(db, "scholarRoom", "meta")); return d.exists() ? (d.data() as Monthly) : null; } catch { return null; } }
export async function setScholarOfMonth(s: { uid: string; name: string }) {
  await setDoc(doc(db, "scholarRoom", "meta"), { uid: s.uid, name: s.name, month: new Date().toISOString().slice(0, 7) });
  pushTo(s.uid, "🏆 Scholar of the month", "JazakAllah khair! The community chose you as Learn Islam's Scholar of the month.", "/scholar-hub").catch(() => {});
}

/* ================= 1-to-1 booking ================= */
export type Slot = { d: number; t: string }; // weekday 0-6 (Sunday = 0), start time "HH:MM" in the scholar's own clock
export type BookingProfile = { uid: string; name: string; on: boolean; mins: number; note: string; tz: number; slots: Slot[] };
export type Booking = { id: string; scholarId: string; scholarName: string; studentId: string; studentName: string; start: number; mins: number; note: string; status: "requested" | "confirmed" | "declined" | "cancelled"; meetLink?: string; reply?: string; createdAt: number };

export async function getBookingProfile(uid: string): Promise<BookingProfile | null> { try { const d = await getDoc(doc(db, "bookingProfiles", uid)); return d.exists() ? (d.data() as BookingProfile) : null; } catch { return null; } }
export const saveBookingProfile = (p: BookingProfile) => setDoc(doc(db, "bookingProfiles", p.uid), { ...p, tz: new Date().getTimezoneOffset(), note: p.note.slice(0, 300), slots: p.slots.slice(0, 60) });

/** The next 14 days of bookable times, in real time (the scholar's weekly clock is converted using the offset saved with it). */
export function upcomingSlots(p: BookingProfile, taken: Set<number>): number[] {
  const out: number[] = [], now = Date.now(), base = new Date();
  for (let i = 0; i < 15; i++) {
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    for (const s of p.slots) {
      if (s.d !== day.getDay()) continue;
      const [h, m] = s.t.split(":").map(Number);
      const abs = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), h, m) + (p.tz || 0) * 60000;
      if (abs > now + 30 * 60000 && !taken.has(abs)) out.push(abs);
    }
  }
  return out.sort((a, b) => a - b);
}
export async function takenSlots(scholarId: string): Promise<Set<number>> {
  const s = await getDocs(query(collection(db, "bookingSlots"), where("scholarId", "==", scholarId), limit(300)));
  return new Set(s.docs.map((d) => Number(d.data().start)).filter((t) => t > Date.now() - 86400000));
}
const fmt = (t: number) => new Date(t).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const fmtSlot = fmt;

export async function requestBooking(p: BookingProfile, u: { uid: string; name: string }, start: number, note: string) {
  const mine = await getDocs(query(collection(db, "bookings"), where("studentId", "==", u.uid), limit(100)));
  const active = mine.docs.map((d) => d.data()).filter((b: any) => b.scholarId === p.uid && (b.status === "requested" || b.status === "confirmed") && b.start > Date.now());
  if (active.length >= 3) throw new Error("You already have 3 upcoming bookings with this scholar.");
  const ref = doc(collection(db, "bookings"));
  const b = writeBatch(db);
  b.set(doc(db, "bookingSlots", `${p.uid}_${start}`), { scholarId: p.uid, start, by: u.uid });
  b.set(ref, { scholarId: p.uid, scholarName: p.name, studentId: u.uid, studentName: u.name, start, mins: p.mins, note: note.trim().slice(0, 200), status: "requested", createdAt: Date.now() });
  try { await b.commit(); } catch { throw new Error("That time was just taken. Please pick another."); }
  pushTo(p.uid, "📅 New 1-to-1 request", `${u.name} asked for ${fmt(start)}. Open Scholar Hub to confirm.`, "/scholar-hub").catch(() => {});
}
export async function myBookings(uid: string, as: "student" | "scholar"): Promise<Booking[]> {
  const s = await getDocs(query(collection(db, "bookings"), where(as === "student" ? "studentId" : "scholarId", "==", uid), limit(100)));
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Booking)).sort((a, b) => a.start - b.start);
}
export async function answerBooking(b: Booking, status: "confirmed" | "declined", meetLink: string, reply: string) {
  const w = writeBatch(db);
  w.update(doc(db, "bookings", b.id), status === "confirmed" ? { status, meetLink, reply: reply.slice(0, 200) } : { status, reply: reply.slice(0, 200) });
  if (status === "declined") w.delete(doc(db, "bookingSlots", `${b.scholarId}_${b.start}`));
  await w.commit();
  pushTo(b.studentId, status === "confirmed" ? "✅ Your 1-to-1 is confirmed" : "Booking not available", status === "confirmed" ? `${b.scholarName} confirmed ${fmt(b.start)}. Open My bookings for the meeting link.` : `${b.scholarName} could not take ${fmt(b.start)}. You can pick another time.`, "/bookings").catch(() => {});
}
export async function cancelBooking(b: Booking, by: "student" | "scholar") {
  const w = writeBatch(db);
  w.update(doc(db, "bookings", b.id), { status: "cancelled" });
  w.delete(doc(db, "bookingSlots", `${b.scholarId}_${b.start}`));
  await w.commit();
  pushTo(by === "student" ? b.scholarId : b.studentId, "Booking cancelled", `${by === "student" ? b.studentName : b.scholarName} cancelled ${fmt(b.start)}.`, by === "student" ? "/scholar-hub" : "/bookings").catch(() => {});
}

/* ================= teaching tools ================= */
const wrapLines = (ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) => {
  const words = text.split(/\s+/).filter(Boolean), lines: string[] = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
};
export type PosterInput = { kicker: string; title: string; who: string; when: string; line: string; url: string; theme: number };
/** A shareable class / session poster with a QR code that opens the page in the app's website. */
export async function drawPoster(p: PosterInput): Promise<Blob> {
  const W = 1080, H = 1350, th = THEMES[p.theme % THEMES.length];
  try { await Promise.all([document.fonts.load("56px Amiri"), document.fonts.load("600 40px Poppins")]); } catch { /* optional */ }
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.from); g.addColorStop(1, th.to); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = th.accent + "66"; ctx.lineWidth = 3; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.textAlign = "center"; ctx.fillStyle = th.accent; ctx.font = "70px Amiri, serif"; ctx.fillText("﷽", W / 2, 150);
  ctx.font = "600 34px Poppins, sans-serif"; ctx.fillText(p.kicker.toUpperCase(), W / 2, 270);
  let size = 78, lines: string[] = [];
  for (; size >= 44; size -= 6) { ctx.font = `700 ${size}px Poppins, sans-serif`; lines = wrapLines(ctx, p.title, 880, 5); if (lines.length <= 3 || size <= 50) break; }
  ctx.fillStyle = th.ink; let y = 400;
  for (const l of lines) { ctx.fillText(l, W / 2, y); y += size * 1.25; }
  y += 30; ctx.fillStyle = th.accent; ctx.font = "600 44px Poppins, sans-serif"; ctx.fillText(p.who, W / 2, y);
  y += 70; ctx.fillStyle = th.ink; ctx.font = "500 40px Poppins, sans-serif"; ctx.fillText(p.when, W / 2, y);
  if (p.line) { y += 62; ctx.fillStyle = th.ink + "cc"; ctx.font = "34px Poppins, sans-serif"; ctx.fillText(p.line, W / 2, y); }
  try {
    const m: any = await import("qrcode");
    const url: string = await (m.default || m).toDataURL(p.url, { margin: 1, width: 300, errorCorrectionLevel: "M", color: { dark: "#0b3d2e", light: "#ffffff" } });
    const img: HTMLImageElement | null = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
    if (img) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); (ctx as any).roundRect(W / 2 - 170, H - 560, 340, 340, 24); ctx.fill(); ctx.drawImage(img, W / 2 - 150, H - 540, 300, 300); }
  } catch { /* the poster still works without the QR */ }
  ctx.fillStyle = th.accent; ctx.font = "600 34px Poppins, sans-serif"; ctx.fillText("Scan to join on the Learn Islam app", W / 2, H - 160);
  ctx.fillStyle = th.ink + "aa"; ctx.font = "28px Poppins, sans-serif"; ctx.fillText(p.url.replace(/^https?:\/\//, ""), W / 2, H - 110);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
}

const b64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onloadend = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(b); });
/** Saves/shares a file made here (an attendance sheet). */
export async function sendBlob(blob: Blob, name: string, text: string): Promise<string> {
  try {
    if (Capacitor.isNativePlatform()) {
      const f = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
      await Share.share({ title: name, text, files: [f.uri], dialogTitle: "Save or share" });
    } else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
    return "";
  } catch (e: any) { return e?.name === "AbortError" || /cancel/i.test(String(e?.message)) ? "" : "Could not save the file. Please try again."; }
}

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
/** One class session as a spreadsheet: every enrolled student with present / absent and minutes attended. */
export async function attendanceCsv(cid: string, eventId: string): Promise<{ csv: string; present: number; total: number }> {
  const [st, at] = await Promise.all([
    getDocs(query(collection(db, "classes", cid, "students"), limit(500))),
    getDocs(query(collection(db, "classes", cid, "attendance"), where("eventId", "==", eventId), limit(500))),
  ]);
  const att = new Map(at.docs.map((d) => [String(d.data().uid), d.data() as any]));
  const rows = st.docs.map((d) => d.data() as any).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  let present = 0;
  const lines = [["Name", "Status", "Minutes", "First joined"].map(csvCell).join(",")];
  for (const s of rows) {
    const a = att.get(String(s.uid)); if (a) present++;
    lines.push([s.name, a ? "Present" : "Absent", a ? (a.mins ?? Math.max(1, Math.round((a.lastSeen - a.firstJoin) / 60000))) : "", a ? new Date(a.firstJoin).toLocaleString() : ""].map(csvCell).join(","));
  }
  return { csv: "\uFEFF" + lines.join("\n"), present, total: rows.length };
}

export const classLink = (cid: string) => `${SITE}/school/class/${cid}`;
export const sessionLink = (eid: string) => `${SITE}/live/${eid}`;
export const scholarLink = (uid: string) => `${SITE}/scholar/${uid}`;

export const TEMPLATES: { icon: string; title: string; body: string }[] = [
  { icon: "🕌", title: "Jumu'ah khutba outline", body: "1. Khutbat-ul-haajah (hamd, shahadah, salawat)\n2. Ek ayat ya hadees jo topic ka markaz ho\n3. Topic ka aasaan introduction: aaj humein yeh kyun sunna chahiye\n4. Do ya teen amali baatein (kya karein, kya chhodein)\n5. Ek sachcha qissa ya misaal Nabi ﷺ ya sahaba ki zindagi se\n6. Dusra khutba: dua, ummat ke liye, walidain ke liye\n7. Aakhir mein taqwa ki nasihat aur dua" },
  { icon: "📖", title: "Bayan / dars (30 min)", body: "0-3 min: Bismillah, salam, aaj ka topic ek jumle mein\n3-8 min: Quran ki ek ayat, uska tarjuma aur shaan-e-nuzool\n8-15 min: Hadees aur uski wazahat\n15-22 min: Zindagi se misaal, taaki baat dil mein utre\n22-27 min: 3 amali points (aaj hi karne wale kaam)\n27-30 min: Sawal-jawab, dua, aakhir mein shukriya" },
  { icon: "🧒", title: "Bachon ki class (30 min)", body: "0-5 min: Salam, dua, pichhla sabaq 2 sawalon mein\n5-15 min: Naya sabaq chhoti kahani ya dua ke zariye\n15-22 min: Khel ya quiz (ek bacche se ek sawal)\n22-27 min: Dohrana: bachche khud dohrayen\n27-30 min: Homework (ek chhota kaam), taareef, dua par khatam" },
  { icon: "🔤", title: "Quran padhna / tajweed class", body: "1. Makhraj ki mashq: 5 harf, har ek 3 baar\n2. Pichhle sabaq ki tilawat, har student ka 1-1 minute\n3. Naya qaida ya rule (1 hi rule)\n4. Misalein: Quran se 3 ayaat jahan yeh rule aata hai\n5. Student ki tilawat par saaf ghaltiyan theek karein\n6. Homework: 5 ayaat, roz 10 minute mashq" },
  { icon: "❓", title: "Sawal-jawab (Q&A) ka aaghaz", body: "Assalamu alaikum wa rahmatullah. Aaj ke Q&A mein aap apne sawal chat mein likh sakte hain. Kuch usool: sawal chhota aur saaf likhein; ek waqt mein ek sawal; zaati ya fatwa wale masle ke liye apne qareebi mufti se zaroor rujoo karein; aur personal number ya link na daalein. Bismillah, shuru karte hain." },
  { icon: "📜", title: "Class ke usool (rules)", body: "1. Waqt par aayen aur salam karein\n2. Teacher baat kare to mic band rakhein\n3. Sawal hand raise karke ya chat mein poochhein\n4. Adab: koi mazaak ya bura lafz nahi\n5. Class ki recording ya screenshot bina ijazat share na karein\n6. Homework waqt par jama karein, jazakAllah khair" },
];
export { THEMES };
