import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { db } from "./firebase";

export type Sec = { key: string; title: string; icon: string; rows: { at?: number; text: string; link?: string }[]; count: number; denied?: boolean };
export type User360 = { uid: string; profile: Record<string, any> | null; sections: Sec[]; timeline: { at: number; sec: string; text: string }[]; days: string[] };

const t = (v: any): number => (typeof v === "number" ? v : v?.toMillis ? v.toMillis() : 0);
const s = (v: any, n = 90) => String(v ?? "").replace(/\s+/g, " ").slice(0, n);
const money = (v: any) => (v === undefined || v === null ? "" : ` · ₹${v}`);

async function q(col: string, field: string, uid: string, max = 200) {
  const snap = await getDocs(query(collection(db, col), where(field, "==", uid), limit(max)));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as any[];
}

type Def = { key: string; title: string; icon: string; run: (uid: string) => Promise<{ at?: number; text: string; link?: string }[]> };

const DEFS: Def[] = [
  { key: "posts", title: "Reels and posts", icon: "🎬", run: async (u) => (await q("posts", "userId", u, 300)).map((p) => ({ at: p.createdAt || p.at, text: `${s(p.caption || p.title || "(no caption)")}${p.isPrivate ? " · private" : ""}`, link: `/reels?reel=${p.id}` })) },
  { key: "follows_out", title: "Follows (people they follow)", icon: "➡️", run: async (u) => (await q("follows", "followerId", u, 500)).map((f) => ({ at: f.createdAt, text: `followed ${s(f.followingName || f.followingId)}`, link: `/user/${f.followingId}` })) },
  { key: "follows_in", title: "Followers", icon: "⬅️", run: async (u) => (await q("follows", "followingId", u, 500)).map((f) => ({ at: f.createdAt, text: `followed by ${s(f.followerName || f.followerId)}`, link: `/user/${f.followerId}` })) },
  { key: "tips_sent", title: "Tips sent", icon: "💚", run: async (u) => (await q("tips", "fromId", u)).map((x) => ({ at: x.createdAt, text: `tip to ${s(x.toName || x.toId)}${money(x.amount)}` })) },
  { key: "tips_got", title: "Tips received", icon: "💰", run: async (u) => (await q("tips", "toId", u)).map((x) => ({ at: x.createdAt, text: `tip from ${s(x.fromName || x.fromId)}${money(x.amount)}` })) },
  { key: "payouts", title: "Payout requests", icon: "🏦", run: async (u) => (await q("payouts", "uid", u)).map((x) => ({ at: x.createdAt, text: `payout ${x.status || ""}${money(x.amount)}` })) },
  { key: "donations", title: "Donations", icon: "🤲", run: async (u) => (await q("donations", "donorId", u)).map((x) => ({ at: x.createdAt, text: `donated${money(x.amount)} to ${s(x.campaignTitle || x.campaignId)}` })) },
  { key: "orders_buy", title: "Shop orders (bought)", icon: "🛒", run: async (u) => (await q("orders", "buyerId", u)).map((x) => ({ at: x.createdAt, text: `${s(x.title || x.productTitle || x.productId)} · ${x.status || ""}${money(x.total ?? x.amount)}` })) },
  { key: "orders_sell", title: "Shop orders (sold)", icon: "📦", run: async (u) => (await q("orders", "sellerId", u)).map((x) => ({ at: x.createdAt, text: `${s(x.title || x.productTitle || x.productId)} · ${x.status || ""}${money(x.total ?? x.amount)}` })) },
  { key: "products", title: "Products listed", icon: "🏷️", run: async (u) => (await q("products", "sellerId", u)).map((x) => ({ at: x.createdAt, text: `${s(x.title)} · ${x.status || ""}${money(x.price)}` })) },
  { key: "tickets", title: "Tickets bought (paid classes/events)", icon: "🎟️", run: async (u) => (await q("tickets", "uid", u)).map((x) => ({ at: x.createdAt, text: `${s(x.title || x.eventTitle || x.eventId)}${money(x.amount)}` })) },
  { key: "pk", title: "Pakistan payments", icon: "🇵🇰", run: async (u) => (await q("manualPayments", "uid", u)).map((x) => ({ at: x.createdAt, text: `${s(x.kind || x.targetId)} · ${x.status || ""}${money(x.amount)}` })) },
  { key: "classes", title: "Classes they teach", icon: "🏫", run: async (u) => (await q("classes", "teacherId", u, 60)).map((x) => ({ at: x.createdAt, text: `${s(x.title || x.name)}`, link: `/school/class/${x.id}` })) },
  { key: "certs", title: "Certificates earned", icon: "🎓", run: async (u) => (await q("certificates", "studentUid", u, 100)).map((x) => ({ at: x.issuedAt || x.createdAt, text: `${s(x.courseName)} · ${s(x.schoolName)}` })) },
  { key: "exams", title: "Exams created", icon: "📝", run: async (u) => (await q("exams", "teacherId", u, 100)).map((x) => ({ at: x.createdAt, text: `${s(x.title)} · ${x.status || ""}` })) },
  { key: "bookings", title: "1-to-1 bookings (as student)", icon: "📅", run: async (u) => (await q("bookings", "studentId", u, 100)).map((x) => ({ at: x.createdAt, text: `with ${s(x.scholarName || x.scholarId)} · ${x.status || ""}` })) },
  { key: "bookings_s", title: "1-to-1 bookings (as scholar)", icon: "🌟", run: async (u) => (await q("bookings", "scholarId", u, 100)).map((x) => ({ at: x.createdAt, text: `from ${s(x.studentName || x.studentId)} · ${x.status || ""}` })) },
  { key: "questions", title: "Questions asked to scholars", icon: "❓", run: async (u) => (await q("questions", "askerId", u, 100)).map((x) => ({ at: x.createdAt, text: `${s(x.question || x.text)} · ${x.status || ""}` })) },
  { key: "naats", title: "Naats submitted", icon: "🎙️", run: async (u) => (await q("naatRequests", "ownerId", u, 50)).map((x) => ({ at: x.createdAt, text: `${s(x.title)} · ${x.status || ""}` })) },
  { key: "ads", title: "Ads", icon: "📣", run: async (u) => (await q("ads", "ownerId", u, 50)).map((x) => ({ at: x.createdAt, text: `${s(x.title)} · ${x.status || ""}${money(x.amount)}` })) },
  { key: "reported_by", title: "Reports AGAINST them", icon: "🚩", run: async (u) => (await q("reports", "ownerId", u, 100)).map((x) => ({ at: x.createdAt, text: `${x.kind}: ${s(x.reason)} ${s(x.detail, 60)}` })) },
  { key: "reported", title: "Reports they made", icon: "📢", run: async (u) => (await q("reports", "reporterId", u, 100)).map((x) => ({ at: x.createdAt, text: `${x.kind}: ${s(x.reason)} (on ${s(x.ownerName || x.ownerId)})` })) },
  { key: "appeals", title: "Appeals / messages to admin", icon: "✉️", run: async (u) => (await q("appeals", "uid", u, 50)).map((x) => ({ at: x.createdAt, text: `${s(x.text)} · ${x.status || ""}` })) },
  { key: "errors", title: "App crashes on their phone", icon: "🐞", run: async (u) => (await q("appErrors", "uid", u, 40)).map((x) => ({ at: x.at, text: `${s(x.message, 70)} @ ${s(x.route, 30)}` })) },
];

/** Everything the admin is allowed to see about one account (private chats, call content and phone backups are never read). */
export async function loadUser360(uid: string): Promise<User360> {
  const prof = await getDoc(doc(db, "users", uid)).then((d) => (d.exists() ? (d.data() as any) : null)).catch(() => null);
  const days = await getDocs(query(collection(db, "dailyActive"), where("uid", "==", uid), limit(400))).then((r) => r.docs.map((d) => String(d.data().day)).sort()).catch(() => [] as string[]);
  const sections: Sec[] = await Promise.all(DEFS.map(async (d) => {
    try { const rows = (await d.run(uid)).sort((a, b) => (b.at || 0) - (a.at || 0)); return { key: d.key, title: d.title, icon: d.icon, rows, count: rows.length }; }
    catch { return { key: d.key, title: d.title, icon: d.icon, rows: [], count: 0, denied: true }; }
  }));
  const timeline = sections.flatMap((x) => x.rows.filter((r) => r.at).map((r) => ({ at: r.at as number, sec: `${x.icon} ${x.title}`, text: r.text }))).sort((a, b) => b.at - a.at).slice(0, 150);
  return { uid, profile: prof, sections, timeline, days };
}

export const fmt = (ms?: number) => (ms ? new Date(ms).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

/** One file with everything about this person, to save or share. */
export function user360Text(d: User360): string {
  const p = d.profile || {};
  const L: string[] = [`USER REPORT — ${p.displayName || d.uid}`, `uid: ${d.uid}`, `generated: ${fmt(Date.now())}`, "", "== PROFILE =="];
  Object.entries(p).forEach(([k, v]) => { if (v !== null && v !== undefined && typeof v !== "function") L.push(`${k}: ${typeof v === "object" ? JSON.stringify(v).slice(0, 300) : v}`); });
  L.push("", `== ACTIVE DAYS (${d.days.length}) ==`, d.days.slice(-60).join(", "));
  d.sections.forEach((x) => { L.push("", `== ${x.title.toUpperCase()} (${x.denied ? "no access" : x.count}) ==`); x.rows.forEach((r) => L.push(`${fmt(r.at) || "—"} | ${r.text}`)); });
  return L.join("\n");
}

/** Every account in one CSV (profile fields + last active day). */
export async function allUsersCsv(): Promise<string> {
  const users = await getDocs(query(collection(db, "users"), limit(5000)));
  const act = await getDocs(query(collection(db, "dailyActive"), orderBy("at", "desc"), limit(5000))).catch(() => null);
  const last = new Map<string, string>(), cnt = new Map<string, number>();
  act?.docs.forEach((a) => { const x: any = a.data(); if (!last.has(x.uid)) last.set(x.uid, x.day); cnt.set(x.uid, (cnt.get(x.uid) || 0) + 1); });
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""').replace(/\n/g, " ")}"`;
  const head = ["uid", "name", "email", "gender", "ageRange", "country", "verified", "private", "createdAt", "lastActiveDay", "activeDays(recent)"];
  const rows = users.docs.map((d) => { const x: any = d.data(); return [d.id, x.displayName, x.email, x.gender, x.ageRange, x.country || x.city, x.verified ? "yes" : "", x.isPrivate ? "yes" : "", t(x.createdAt) ? new Date(t(x.createdAt)).toISOString() : "", last.get(d.id) || "", cnt.get(d.id) || 0].map(esc).join(","); });
  return [head.join(","), ...rows].join("\n");
}
