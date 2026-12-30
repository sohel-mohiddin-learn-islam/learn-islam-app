import AdminNaats from "@/components/AdminNaats";
import AdminUser360, { ExportAllUsers } from "@/components/AdminUser360";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { collection, deleteField, doc, getCountFromServer, getDoc, getDocs, limit, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { ADMIN_EMAIL } from "@/lib/ads";
import { approveNaatRequest, getAllNaatRequests, rejectNaatRequest, type NaatRequest } from "@/lib/naatRequests";
import { dismissNaatReport, getNaatReports, takeDownNaat, type NaatReport } from "@/lib/naatReports";
import { dismissReport, getReports, removeReportedPost, type Report } from "@/lib/reports";
import { announceWinners, getRecentChallenges, saveChallenge, weekIdOf, type Challenge } from "@/lib/challenge";
import { getAllPayouts, setPayoutStatus, type Payout } from "@/lib/tips";
import { answerQuestion, openQuestions, type Question } from "@/lib/scholar";
import { closeCampaign, createCampaign, donationsFor, getCampaigns, recalcRaised, type Campaign, type Donation } from "@/lib/community";
import { clearErrors, getErrors, type AppError } from "@/lib/errors";
import { addScholar, approveEvent, deleteEvent, getScholars, pendingEvents, removeScholar, setScholarShare, type EventItem, type Scholar } from "@/lib/events";
import AdminShop from "./AdminShop";
import { registerAdminUid, shopAlerts } from "@/lib/shop";
import AdminEdu, { BookReports, PkPayments } from "./AdminEdu";
import VerifiedBadge, { markVerified } from "@/components/VerifiedBadge";

type U = { uid: string; name: string; photo: string | null; verified: boolean };
const toU = (id: string, x: any): U => ({ uid: id, name: x.displayName || "User", photo: x.photoURL || null, verified: x.verified === true });

/** Admin only: give or remove the green tick for free. Firestore rules let only the admin's verified email do this. */
export default function Admin() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<U[]>([]);
  const [ticked, setTicked] = useState<U[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const isAdmin = !!user && user.email === ADMIN_EMAIL;
  const [reqs, setReqs] = useState<NaatRequest[]>([]);
  const [reports, setReports] = useState<NaatReport[]>([]);
  const loadReports = () => getNaatReports().then(setReports).catch(() => {});
  useEffect(() => { if (isAdmin) loadReports(); }, [isAdmin]);
  const takeDown = async (r: NaatReport) => { if (!confirm(`Remove “${r.title}” from the app?`)) return; try { await takeDownNaat(r.url); setMsg("Naat removed from the library."); } catch (e: any) { setMsg("Could not remove: " + (e?.code || e?.message || "")); } loadReports(); };
  const [rpts, setRpts] = useState<Report[]>([]);
  const loadRpts = () => getReports().then(setRpts).catch(() => {});
  useEffect(() => { if (isAdmin) loadRpts(); }, [isAdmin]);
  const removePost = async (r: Report) => { if (!confirm("Delete this reel for everyone?")) return; try { await removeReportedPost(r.targetId); await dismissReport(r.id); setMsg("Reel deleted."); } catch (e: any) { setMsg("Could not delete: " + (e?.code || "")); } loadRpts(); };
  const [chal, setChal] = useState<Challenge[]>([]);
  const [cf, setCf] = useState({ kind: "quiz" as "quiz" | "goal", title: "", question: "", o: ["", "", "", ""], correct: 0, explanation: "" });
  const loadChal = () => getRecentChallenges(5).then(setChal).catch(() => {});
  useEffect(() => { if (isAdmin) loadChal(); }, [isAdmin]);
  const publishChal = async () => {
    if (!cf.title.trim() || !cf.question.trim()) return setMsg("Add a title and a question / goal.");
    const options = cf.o.map((x) => x.trim()).filter(Boolean);
    if (cf.kind === "quiz" && options.length < 2) return setMsg("A quiz needs at least 2 options.");
    try {
      await saveChallenge({ id: weekIdOf(), kind: cf.kind, title: cf.title.trim(), question: cf.question.trim(), options: cf.kind === "quiz" ? options : [], correct: cf.kind === "quiz" ? Math.min(cf.correct, options.length - 1) : 0, explanation: cf.explanation.trim(), createdAt: Date.now() });
      setMsg("This week's challenge is live."); loadChal();
    } catch (e: any) { setMsg("Could not publish: " + (e?.code || "")); }
  };
  const winnersFor = async (id: string) => { try { const w = await announceWinners(id); setMsg(`Winners announced: ${(w || []).map((x) => x.name).join(", ") || "nobody answered"}`); loadChal(); } catch (e: any) { setMsg("Could not announce: " + (e?.code || "")); } };
  const [pays, setPays] = useState<Payout[]>([]);
  const loadPays = () => getAllPayouts().then(setPays).catch(() => {});
  useEffect(() => { if (isAdmin) loadPays(); }, [isAdmin]);
  const payDone = async (p: Payout, st: "paid" | "rejected") => { try { await setPayoutStatus(p.id, st, st === "rejected" ? prompt("Reason (optional)") || "" : ""); loadPays(); } catch (e: any) { setMsg("Could not update: " + (e?.code || "")); } };
  const [qs, setQs] = useState<Question[]>([]);
  const [ans, setAns] = useState<Record<string, string>>({});
  const loadQs = () => openQuestions().then(setQs).catch(() => {});
  useEffect(() => { if (isAdmin) loadQs(); }, [isAdmin]);
  const sendAns = async (q: Question) => { const a = (ans[q.id] || "").trim(); if (a.length < 3) return; try { await answerQuestion(q.id, a, user?.displayName || "Scholar"); loadQs(); } catch (e: any) { setMsg("Could not answer: " + (e?.code || "")); } };
  const [camps, setCamps] = useState<Campaign[]>([]);
  const [don, setDon] = useState<{ title: string; list: Donation[] } | null>(null);
  const [cf2, setCf2] = useState({ title: "", story: "", orgName: "", goal: "" });
  const loadCamps = () => getCampaigns().then(setCamps).catch(() => {});
  useEffect(() => { if (isAdmin) loadCamps(); }, [isAdmin]);
  const addCamp = async () => { const g = parseInt(cf2.goal); if (!cf2.title.trim() || !cf2.orgName.trim() || !g) return setMsg("Add title, organisation and goal."); try { await createCampaign({ title: cf2.title.trim(), story: cf2.story.trim(), orgName: cf2.orgName.trim(), goal: g }); setCf2({ title: "", story: "", orgName: "", goal: "" }); loadCamps(); } catch (e: any) { setMsg("Could not create: " + (e?.code || "")); } };
  const [pkN, setPkN] = useState(0), [shopN, setShopN] = useState(0);
  useEffect(() => { if (isAdmin && user) { registerAdminUid(user.uid); shopAlerts().then(setShopN).catch(() => {}); } }, [isAdmin]);
  useEffect(() => { if (isAdmin) getCountFromServer(query(collection(db, "manualPayments"), where("status", "==", "pending"))).then((c) => setPkN(c.data().count)).catch(() => {}); }, [isAdmin]);
  const [tab, setTab] = useState<"over" | "people" | "mod" | "edu" | "money" | "content" | "shop">("over");
  const [stats, setStats] = useState<Record<string, string> | null>(null);
  const loadStats = async () => {
    const cnt = async (c: string, ...w: any[]) => { try { return (await getCountFromServer(w.length ? query(collection(db, c), ...w) : collection(db, c))).data().count; } catch { return -1; } };
    const sum = async (c: string, f: string) => { try { return (await getDocs(query(collection(db, c), limit(1000)))).docs.reduce((a, d) => a + ((d.data() as any)[f] || 0), 0); } catch { return -1; } };
    const iso = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    const [users, posts, ads, qOpen, rep, dau, wau, tips, tipSum, don, donSum, circles] = await Promise.all([cnt("users"), cnt("posts"), cnt("ads"), cnt("questions", where("status", "==", "open")), cnt("reports"), cnt("dailyActive", where("day", "==", iso(0))), cnt("dailyActive", where("day", ">=", iso(6))), cnt("tips"), sum("tips", "amount"), cnt("donations"), sum("donations", "amount"), cnt("circles")]);
    const f = (n: number) => (n < 0 ? "?" : String(n));
    setStats({ "Users": f(users), "Reels": f(posts), "Active today": f(dau), "Active (7 days, visits)": f(wau), "Ads": f(ads), "Tips": `${f(tips)} · ₹${f(tipSum)}`, "Donations": `${f(don)} · ₹${f(donSum)}`, "Study circles": f(circles), "Open questions": f(qOpen), "Open reports": f(rep) });
  };
  useEffect(() => { if (isAdmin) loadStats(); }, [isAdmin]);
  const [errs, setErrs] = useState<AppError[]>([]);
  const loadErrs = () => getErrors().then(setErrs).catch(() => {});
  useEffect(() => { if (isAdmin) loadErrs(); }, [isAdmin]);
  const [scholars, setScholars] = useState<Scholar[]>([]);
  const loadSch = () => getScholars().then(setScholars).catch(() => {});
  useEffect(() => { if (isAdmin) loadSch(); }, [isAdmin]);
  const toggleScholar = async (u: U) => { try { if (scholars.some((s) => s.uid === u.uid)) await removeScholar(u.uid); else await addScholar({ uid: u.uid, name: u.name, bio: prompt("Short introduction for " + u.name + " (qualification, field)") || "Scholar", photo: u.photo, addedAt: Date.now() }); loadSch(); } catch (e: any) { setMsg("Could not change: " + (e?.code || "")); } };
  const [appeals, setAppeals] = useState<any[]>([]);
  const loadAp = () => getDocs(query(collection(db, "appeals"), where("status", "==", "open"), limit(50))).then((s) => setAppeals(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => {});
  useEffect(() => { if (isAdmin) loadAp(); }, [isAdmin]);
  const [evs, setEvs] = useState<EventItem[]>([]);
  const loadEvs = () => pendingEvents().then(setEvs).catch(() => {});
  useEffect(() => { if (isAdmin) loadEvs(); }, [isAdmin]);
  const loadReqs = () => getAllNaatRequests().then(setReqs).catch(() => {});
  useEffect(() => { if (isAdmin) loadReqs(); }, [isAdmin]);
  const approveReq = async (r: NaatRequest) => { try { await approveNaatRequest(r); setMsg(`Approved “${r.title}”. It is now in the library.`); } catch (e: any) { setMsg("Could not approve: " + (e?.code || e?.message || "")); } loadReqs(); };
  const rejectReq = async (r: NaatRequest) => {
    const reason = prompt("Reason for rejecting (shown to the user):", "Could not verify that this naat is yours");
    if (reason === null) return;
    try { const out = await rejectNaatRequest(r, reason); setMsg(out === "done" ? "Rejected and ₹50 refunded automatically." : `Rejected. Refund ₹${r.amount} manually in Razorpay (payment ${r.paymentId}).`); } catch (e: any) { setMsg("Could not reject: " + (e?.code || e?.message || "")); }
    loadReqs();
  };

  const loadTicked = async () => {
    try {
      const snap = await getDocs(query(collection(db, "users"), where("verified", "==", true), limit(100)));
      setTicked(snap.docs.map((d) => toU(d.id, d.data())));
    } catch { /* ignore */ }
  };
  useEffect(() => { if (isAdmin) loadTicked(); }, [isAdmin]);

  useEffect(() => {
    const t = q.trim();
    if (!isAdmin || !t) { setResults([]); return; }
    const h = window.setTimeout(async () => {
      try {
        // a pasted user id / profile link opens that account directly
        const id = /([A-Za-z0-9]{20,40})\/?$/.exec(t)?.[1];
        const out = new Map<string, U>();
        if (id) { const d = await getDoc(doc(db, "users", id)); if (d.exists()) out.set(id, toU(id, d.data())); }
        // names are matched from the start, as typed and with a capital first letter
        for (const v of Array.from(new Set([t, t[0].toUpperCase() + t.slice(1), t.toLowerCase()]))) {
          const snap = await getDocs(query(collection(db, "users"), where("displayName", ">=", v), where("displayName", "<=", v + ""), limit(15)));
          snap.docs.forEach((d) => out.set(d.id, toU(d.id, d.data())));
        }
        setResults(Array.from(out.values()));
      } catch { setResults([]); }
    }, 350);
    return () => window.clearTimeout(h);
  }, [q, isAdmin]);

  const setTick = async (u: U, on: boolean) => {
    setBusy(u.uid); setMsg("");
    try {
      await updateDoc(doc(db, "users", u.uid), on ? { verified: true, verifiedAt: Date.now() } : { verified: false, verifiedAt: deleteField() });
      markVerified(u.uid, on);
      setResults((r) => r.map((x) => (x.uid === u.uid ? { ...x, verified: on } : x)));
      setMsg(on ? `Green tick given to ${u.name}.` : `Green tick removed from ${u.name}.`);
      loadTicked();
    } catch (e: any) {
      setMsg("Could not change it. Publish the latest Firestore rules first. " + (e?.code || ""));
    }
    setBusy("");
  };

  if (!user) { setLocation("/login"); return null; }
  if (!isAdmin) return <div className="p-8 text-center text-foreground/60">This page is only for the admin.</div>;

  const [deep, setDeep] = useState<U | null>(null);
  const Row = ({ u }: { u: U }) => (
    <div className="flex items-center gap-3 py-2">
      <span className="w-10 h-10 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0">{u.photo ? <img loading="lazy" decoding="async" src={u.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span>
      <span className="flex-1 min-w-0"><span className="block truncate font-medium">{u.name}<VerifiedBadge uid={u.verified ? u.uid : undefined} size={14} /></span><span className="block text-[10px] text-foreground/40 truncate">{u.uid}</span></span>
      <button disabled={busy === u.uid} onClick={() => setTick(u, !u.verified)} className={`px-3 py-1.5 rounded-full text-sm font-semibold ${u.verified ? "bg-red-500/15 text-red-500" : "bg-primary text-primary-foreground"}`}>
        {busy === u.uid ? "…" : u.verified ? "Remove tick" : "Give tick"}
      </button>
      <button onClick={() => setDeep(u)} className="px-2.5 py-1.5 rounded-full text-sm bg-muted" aria-label="All data">📂</button>
      <button onClick={() => toggleScholar(u)} className="px-2.5 py-1.5 rounded-full text-sm bg-muted">{scholars.some((s) => s.uid === u.uid) ? "🎓 Remove" : "🎓 Scholar"}</button>
    </div>
  );

  return (
    <div className="max-w-lg mx-auto p-4 pb-12 text-foreground">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => window.history.back()} className="text-2xl" aria-label="Back">←</button>
        <h1 className="text-xl font-bold">Admin</h1>
      </div>
      {msg && <p className="text-sm mb-2 text-primary">{msg}</p>}
      <div className="sticky top-0 z-20 -mx-4 px-4 py-2 bg-background/95 backdrop-blur flex gap-1.5 overflow-x-auto">
        {([["over", "📊 Overview", 0], ["mod", "🛡️ Moderation", appeals.length + rpts.length + reports.length + evs.length + qs.length], ["people", "👥 People", 0], ["edu", "🎓 Education", 0], ["money", "💰 Money", pays.filter((x) => x.status === "pending").length + pkN], ["shop", "🛍️ Shop", shopN], ["content", "🎬 Content", reqs.filter((r) => r.status === "pending").length]] as const).map(([k, l, n]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm ${tab === k ? "bg-primary text-primary-foreground font-semibold" : "bg-muted"}`}>{l}{n > 0 && <span className="ml-1.5 rounded-full bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5">{n}</span>}</button>
        ))}
      </div>
      {deep && <AdminUser360 uid={deep.uid} name={deep.name} onClose={() => setDeep(null)} />}
      {tab === "people" && (<>
      <ExportAllUsers />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name, or paste a user ID / profile link" className="w-full bg-muted rounded-full px-4 py-2.5 outline-none mb-2" />
      <div className="divide-y divide-border">{results.map((u) => <Row key={u.uid} u={u} />)}</div>
      {q.trim() && !results.length && <p className="text-sm text-foreground/50 py-3">No accounts found. Names match from the first letters.</p>}
      </>)}
      {tab === "over" && (<>
      <div className="grid grid-cols-2 gap-2 mt-3">{([["🛡️ To review", appeals.length + rpts.length + reports.length + evs.length, "mod"], ["❓ Open questions", qs.length, "mod"], ["💰 Payouts waiting", pays.filter((x) => x.status === "pending").length, "money"], ["🎬 Naat requests", reqs.filter((r) => r.status === "pending").length, "content"]] as const).map(([l, n, t]) => <button key={l} onClick={() => setTab(t)} className={`rounded-2xl p-3 text-left ${n > 0 ? "bg-red-500/10 border border-red-500/30" : "bg-muted"}`}><p className="text-2xl font-extrabold">{n}</p><p className="text-xs text-foreground/60">{l}</p></button>)}</div>
      </>)}
      {tab === "mod" && <BookReports />}
      {tab === "edu" && <AdminEdu mode="edu" />}
      {tab === "shop" && <AdminShop />}
      {tab === "money" && <PkPayments />}
      {tab === "money" && <AdminEdu mode="money" />}
      {tab === "mod" && (<>
      <h2 className="font-bold mt-8 mb-2">Appeals ({appeals.length})</h2>
      {appeals.map((p) => (
        <div key={p.id} className="rounded-2xl border border-border p-3 mb-2 text-sm">
          <p className="font-semibold">{p.name} <span className="text-xs text-muted-foreground">{p.email}</span></p><p className="mt-1 whitespace-pre-wrap">{p.text}</p>
          <button onClick={async () => { const reply = prompt("Reply to the user (optional)") || ""; await updateDoc(doc(db, "appeals", p.id), { status: "closed", reply, closedAt: Date.now() }).catch(() => {}); loadAp(); }} className="mt-2 rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-semibold">Mark reviewed</button>
        </div>
      ))}
      </>)}
      {tab === "mod" && (<>
      <h2 className="font-bold mt-8 mb-2">Events waiting ({evs.length})</h2>
      {evs.map((e) => (
        <div key={e.id} className="rounded-2xl border border-border p-3 mb-2 text-sm">
          <p className="font-semibold">{e.title} <span className="text-xs text-muted-foreground">({e.kind})</span></p><p className="text-xs text-muted-foreground">{new Date(e.startAt).toLocaleString()} · {e.hostName}</p>
          <p className="mt-1 break-all">{e.place || e.link}</p>{e.desc && <p className="text-muted-foreground mt-1">{e.desc}</p>}
          <div className="flex gap-2 mt-2"><button onClick={async () => { await approveEvent(e.id).catch(() => {}); loadEvs(); }} className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-semibold">Approve</button><button onClick={async () => { await deleteEvent(e.id).catch(() => {}); loadEvs(); }} className="rounded-full bg-muted px-4 py-1.5">Reject</button></div>
        </div>
      ))}
      <button onClick={() => setLocation("/admin-scholars")} className="w-full rounded-2xl bg-primary text-primary-foreground py-3 font-bold mt-8">🎓 Invite scholars</button>
      </>)}
      {tab === "people" && (<>
      <h2 className="font-bold mt-4 mb-2">Scholars ({scholars.length})</h2>
      <p className="text-xs text-muted-foreground mb-1">To add one, search the person's name at the top and tap “🎓 Scholar”.</p>
      {scholars.map((s) => <div key={s.uid} className="flex items-center gap-2 py-1.5 border-b border-border text-sm"><span className="flex-1 truncate">{s.name} · {s.bio}</span><button onClick={async () => { const v = prompt(`Share for ${s.name} in % (0-100). Now: ${s.share ?? 100}%`, String(s.share ?? 100)); if (v === null) return; const n = parseInt(v); if (isNaN(n) || n < 0 || n > 100) return setMsg("Enter a number from 0 to 100."); try { await setScholarShare(s.uid, n); setMsg(`${s.name} now gets ${n}%`); loadSch(); } catch { setMsg("Could not save the share."); } }} className="text-xs rounded-full bg-amber-500/20 px-2 py-1 font-semibold">{s.share ?? 100}%</button><button onClick={async () => { await removeScholar(s.uid).catch(() => {}); loadSch(); }} className="text-xs underline">remove</button></div>)}

      </>)}
      {tab === "over" && (<>
      <h2 className="font-bold mt-8 mb-2">App errors ({errs.length}) <button onClick={async () => { await clearErrors().catch(() => {}); loadErrs(); }} className="text-xs underline ml-2 font-normal">clear all</button></h2>
      {errs.length === 0 && <p className="text-sm text-muted-foreground">No errors reported. 🎉</p>}
      {errs.map((e) => <div key={e.id} className="border-b border-border py-2 text-xs"><p className="font-semibold break-all">{e.message}</p><p className="text-muted-foreground break-all">{e.route} · {e.where} · {new Date(e.at).toLocaleString()}</p><p className="text-muted-foreground break-all">{e.ua}</p></div>)}

      </>)}
      {tab === "over" && (<>
      <h2 className="font-bold mt-8 mb-2">App numbers <button onClick={loadStats} className="text-xs underline ml-2 font-normal">refresh</button></h2>
      <div className="grid grid-cols-2 gap-2 mb-2">{stats ? Object.entries(stats).map(([k, v]) => <div key={k} className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">{k}</p><p className="text-lg font-bold">{v}</p></div>) : <p className="text-sm text-muted-foreground">Loading…</p>}</div>
      <p className="text-xs text-muted-foreground">A "?" means that number could not be read. "Active" counts people who opened the app while signed in (once a day each).</p>

      </>)}
      {tab === "money" && (<>
      <h2 className="font-bold mt-8 mb-2">Charity campaigns</h2>
      <p className="text-xs text-muted-foreground mb-2">Only list organisations you have verified. Check each donation's payment id in Razorpay, then tap Recalculate to update the public total.</p>
      <div className="rounded-2xl border border-border p-3 mb-3 space-y-2">
        <input value={cf2.title} onChange={(e) => setCf2({ ...cf2, title: e.target.value })} placeholder="Campaign title" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <input value={cf2.orgName} onChange={(e) => setCf2({ ...cf2, orgName: e.target.value })} placeholder="Organisation name" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <textarea value={cf2.story} onChange={(e) => setCf2({ ...cf2, story: e.target.value })} rows={3} placeholder="Story and how the money will be used" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <input value={cf2.goal} inputMode="numeric" onChange={(e) => setCf2({ ...cf2, goal: e.target.value.replace(/\D/g, "") })} placeholder="Goal in rupees" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <button onClick={addCamp} className="w-full rounded-full bg-primary text-primary-foreground py-2.5 font-semibold">Add campaign</button>
      </div>
      {camps.map((c) => (
        <div key={c.id} className="py-2 border-b border-border text-sm">
          <p><b>{c.title}</b> · ₹{c.raised} / ₹{c.goal} · {c.status}</p>
          <div className="flex gap-2 mt-1 flex-wrap">
            <button onClick={async () => { const t = await recalcRaised(c.id).catch(() => -1); setMsg(t >= 0 ? `Raised total is now ₹${t}` : "Could not recalculate"); loadCamps(); }} className="rounded-full bg-muted px-3 py-1.5">Recalculate</button>
            <button onClick={async () => setDon({ title: c.title, list: await donationsFor(c.id).catch(() => []) })} className="rounded-full bg-muted px-3 py-1.5">Donations</button>
            {c.status === "active" && <button onClick={async () => { await closeCampaign(c.id).catch(() => {}); loadCamps(); }} className="rounded-full bg-muted px-3 py-1.5">Close</button>}
          </div>
        </div>
      ))}
      {don && <div className="rounded-2xl border border-border p-3 my-2 text-xs"><p className="font-semibold mb-1">{don.title} · {don.list.length} donations <button onClick={() => setDon(null)} className="underline ml-2">hide</button></p>{don.list.map((d) => <p key={d.id}>₹{d.amount} · {d.donorName} · {d.paymentId}</p>)}</div>}

      </>)}
      {tab === "mod" && (<>
      <h2 className="font-bold mt-8 mb-2">Scholar questions ({qs.length} open)</h2>
      {qs.map((q) => (
        <div key={q.id} className="rounded-2xl border border-border p-3 mb-2 text-sm">
          <p className="text-xs text-muted-foreground">{q.askerName}{q.isPublic ? " · public" : " · private"}</p><p className="font-semibold">{q.text}</p>
          <textarea value={ans[q.id] || ""} onChange={(e) => setAns({ ...ans, [q.id]: e.target.value })} rows={3} placeholder="Write the answer…" className="w-full bg-muted rounded-xl px-3 py-2 mt-2 outline-none" />
          <button onClick={() => sendAns(q)} className="mt-2 rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-semibold">Send answer</button>
        </div>
      ))}

      </>)}
      {tab === "money" && (<>
      <h2 className="font-bold mt-8 mb-2">Creator payouts ({pays.filter((p) => p.status === "pending").length} pending)</h2>
      <p className="text-xs text-muted-foreground mb-2">Send the amount to the UPI id yourself, then tap Mark paid. Check the creator's tips in the Razorpay dashboard if in doubt.</p>
      {pays.map((p) => (
        <div key={p.id} className="flex items-center gap-2 py-2 border-b border-border text-sm">
          <span className="flex-1 min-w-0"><b>{p.name}</b> · ₹{p.amount} · {p.upi} · {p.status}</span>
          {p.status === "pending" && <><button onClick={() => payDone(p, "paid")} className="rounded-full bg-green-600 text-white px-3 py-1.5 font-semibold shrink-0">Mark paid</button><button onClick={() => payDone(p, "rejected")} className="rounded-full bg-muted px-3 py-1.5 shrink-0">Reject</button></>}
        </div>
      ))}

      </>)}
      {tab === "content" && (<>
      <AdminNaats />
      <h2 className="font-bold mt-8 mb-2">Weekly challenge ({weekIdOf()})</h2>
      <div className="rounded-2xl border border-border p-3 mb-3 space-y-2">
        <div className="flex gap-2">{(["quiz", "goal"] as const).map((k) => <button key={k} onClick={() => setCf({ ...cf, kind: k })} className={`flex-1 rounded-full py-2 font-semibold ${cf.kind === k ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{k === "quiz" ? "Question" : "Goal"}</button>)}</div>
        <input value={cf.title} onChange={(e) => setCf({ ...cf, title: e.target.value })} placeholder="Title (e.g. Friday with Surah Al-Kahf)" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        <textarea value={cf.question} onChange={(e) => setCf({ ...cf, question: e.target.value })} rows={2} placeholder={cf.kind === "quiz" ? "Question" : "Goal (e.g. Read Surah Al-Kahf on Friday)"} className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />
        {cf.kind === "quiz" && cf.o.map((x, k) => (
          <div key={k} className="flex items-center gap-2">
            <button onClick={() => setCf({ ...cf, correct: k })} className={`w-7 h-7 rounded-full shrink-0 ${cf.correct === k ? "bg-green-600 text-white" : "bg-muted"}`} aria-label="Correct answer">{cf.correct === k ? "✓" : ""}</button>
            <input value={x} onChange={(e) => setCf({ ...cf, o: cf.o.map((y, j) => (j === k ? e.target.value : y)) })} placeholder={`Option ${k + 1}`} className="flex-1 bg-muted rounded-xl px-3 py-2 outline-none" />
          </div>
        ))}
        {cf.kind === "quiz" && <input value={cf.explanation} onChange={(e) => setCf({ ...cf, explanation: e.target.value })} placeholder="Short explanation (optional)" className="w-full bg-muted rounded-xl px-3 py-2 outline-none" />}
        <button onClick={publishChal} className="w-full rounded-full bg-primary text-primary-foreground py-2.5 font-semibold">Publish for this week</button>
      </div>
      {chal.map((c) => (
        <div key={c.id} className="flex items-center gap-2 py-2 border-b border-border text-sm">
          <span className="flex-1 min-w-0"><b>{c.id}</b> · {c.title}{c.winners?.length ? ` · winners: ${c.winners.map((w) => w.name).join(", ")}` : ""}</span>
          {!c.winners?.length && <button onClick={() => winnersFor(c.id)} className="rounded-full bg-amber-500 text-black px-3 py-1.5 font-semibold shrink-0">Announce winners</button>}
        </div>
      ))}

      </>)}
      {tab === "mod" && (<>
      <h2 className="font-bold mt-8 mb-2">Content reports ({rpts.length})</h2>
      {rpts.length === 0 && <p className="text-sm text-foreground/50">No reports.</p>}
      {rpts.map((r) => (
        <div key={r.id} className="rounded-2xl border border-red-500/40 p-3 mb-3">
          <p className="font-semibold capitalize">{r.kind} · {r.reason}</p>
          <p className="text-xs text-foreground/60">About: {r.ownerName || r.ownerId} · {new Date(r.createdAt).toLocaleString()}</p>
          {r.preview && <p className="text-sm mt-1">“{r.preview}”</p>}
          {r.detail && <p className="text-sm mt-1 text-foreground/70">Reporter says: {r.detail}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            {(r.kind === "user" || r.kind === "chat") && <button onClick={() => setLocation(`/user/${r.ownerId}`)} className="rounded-full bg-muted px-4 py-2 font-semibold">Open profile</button>}
            {r.kind === "reel" && <button onClick={() => { try { sessionStorage.setItem("reel-start", r.targetId); } catch { /* ignore */ } setLocation("/reels"); }} className="rounded-full bg-muted px-4 py-2 font-semibold">Open reel</button>}
            {r.kind === "reel" && <button onClick={() => removePost(r)} className="rounded-full bg-red-600 text-white px-4 py-2 font-semibold">Delete reel</button>}
            <button onClick={() => dismissReport(r.id).then(loadRpts)} className="rounded-full bg-muted px-4 py-2 font-semibold">Dismiss</button>
          </div>
        </div>
      ))}

      </>)}
      {tab === "mod" && (<>
      <h2 className="font-bold mt-8 mb-2">Reported naats ({reports.length})</h2>
      {reports.length === 0 && <p className="text-sm text-foreground/50">No reports.</p>}
      {reports.map((r) => (
        <div key={r.id} className="rounded-2xl border border-red-500/40 p-3 mb-3">
          <p className="font-semibold">{r.title}</p>
          <p className="text-sm mt-1">“{r.reason}”</p>
          <audio controls preload="none" src={r.url} className="w-full mt-2" />
          <div className="flex gap-2 mt-3">
            <button onClick={() => takeDown(r)} className="flex-1 rounded-full bg-red-600 text-white py-2 font-semibold">Remove naat</button>
            <button onClick={() => dismissNaatReport(r.id).then(loadReports)} className="flex-1 rounded-full bg-muted py-2 font-semibold">Dismiss</button>
          </div>
        </div>
      ))}

      </>)}
      {tab === "content" && (<>
      <h2 className="font-bold mt-8 mb-2">Naat requests ({reqs.filter((r) => r.status === "pending").length} waiting)</h2>
      {reqs.length === 0 && <p className="text-sm text-foreground/50">No requests yet.</p>}
      {reqs.map((r) => (
        <div key={r.id} className="rounded-2xl border border-border p-3 mb-3">
          <p className="font-semibold">{r.title} <span className="text-foreground/50 font-normal">· {r.artist || r.ownerName}</span></p>
          <p className="text-xs text-foreground/60">Writer: {r.writer || "—"} · Source: {r.source || "—"}</p>
          <p className="text-xs text-foreground/60">By {r.ownerName} · ₹{r.amount} · payment {r.paymentId} · {r.status}{r.status === "rejected" ? ` (${r.refund === "done" ? "refunded" : "refund manually"})` : ""}</p>
          <audio controls preload="none" src={r.audioUrl} className="w-full mt-2" />
          <p className="text-xs mt-2 font-semibold">Proof ({r.proofType}):</p>
          {r.proofType === "image" ? <a href={r.proofUrl} target="_blank" rel="noopener noreferrer"><img loading="lazy" decoding="async" src={r.proofUrl} alt="proof" className="mt-1 max-h-56 rounded-lg" /></a>
            : r.proofType === "audio" ? <audio controls preload="none" src={r.proofUrl} className="w-full mt-1" />
            : <video controls preload="metadata" src={r.proofUrl} className="w-full mt-1 rounded-lg max-h-64" />}
          {r.proofNote && <p className="text-sm mt-1">“{r.proofNote}”</p>}
          {r.status === "pending" && (
            <div className="flex gap-2 mt-3">
              <button onClick={() => approveReq(r)} className="flex-1 rounded-full bg-green-600 text-white py-2 font-semibold">Approve</button>
              <button onClick={() => rejectReq(r)} className="flex-1 rounded-full bg-red-600 text-white py-2 font-semibold">Reject + refund</button>
            </div>
          )}
        </div>
      ))}

      </>)}
      {tab === "people" && (<>
      <h2 className="font-bold mt-6 mb-1">Accounts with a green tick ({ticked.length})</h2>
      <div className="divide-y divide-border">{ticked.map((u) => <Row key={u.uid} u={{ ...u, verified: true }} />)}</div>
      </>)}
    </div>
  );
}
