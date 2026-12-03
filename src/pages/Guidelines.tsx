import { useEffect, useState } from "react";
import { addDoc, collection, getDocs, limit, query, where } from "firebase/firestore";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";

const RULES: [string, string][] = [
  ["🤝 Be respectful", "No abuse, insults, bullying or harassment. Disagree with adab."],
  ["📖 Respect the deen", "Do not mock Islam, the Prophets ﷺ or any belief. Share knowledge only from sources you know. If unsure, say so or ask a scholar."],
  ["🚫 No hate or violence", "No hate towards any group, no threats, no promotion of violence or extremism."],
  ["🙈 Keep it clean", "No nudity or sexual content, and nothing unsuitable for children."],
  ["©️ Your own or allowed content", "Post only what you made or have permission to share."],
  ["🔒 Protect privacy", "Do not share other people's private details or photos without consent."],
  ["💸 No scams or fake giving", "Charity campaigns and payments must be honest. Fraud leads to a permanent ban."],
];

/** Community rules and a way to appeal a removal or ban. */
export default function Guidelines() {
  const { user } = useAuth();
  const [text, setText] = useState(""), [msg, setMsg] = useState(""), [mine, setMine] = useState<any[]>([]), [busy, setBusy] = useState(false);
  const load = () => { if (user) getDocs(query(collection(db, "appeals"), where("uid", "==", user.uid), limit(10))).then((s) => setMine(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a: any, b: any) => b.createdAt - a.createdAt))).catch(() => {}); };
  useEffect(load, [user?.uid]);
  const send = async () => {
    if (!user) return setMsg("Please sign in to appeal.");
    if (text.trim().length < 15) return setMsg("Please explain in at least a couple of sentences.");
    if (mine.some((a) => a.status === "open")) return setMsg("You already have an appeal waiting.");
    setBusy(true); setMsg("");
    try { await addDoc(collection(db, "appeals"), { uid: user.uid, name: user.displayName || "User", email: user.email || "", text: text.trim().slice(0, 800), status: "open", createdAt: Date.now() }); setText(""); setMsg("Sent. The team will review it."); load(); } catch { setMsg("Could not send. Try again."); }
    setBusy(false);
  };
  return (
    <Shell title="Community guidelines">
      <Hero><p className="text-2xl font-bold">A place of adab</p><p className="text-sm text-white/70 mt-1">Learn Islam is for everyone, including children. These rules keep it safe and beneficial.</p></Hero>
      {RULES.map(([t, d]) => <Card key={t}><p className="font-bold">{t}</p><p className="text-sm text-white/70 mt-1">{d}</p></Card>)}
      <Card><p className="font-bold">What happens if rules are broken</p><p className="text-sm text-white/70 mt-1">Anyone can report a post, comment, chat or person with the ⚑ button. The team removes content that breaks these rules and may warn, restrict or ban repeat offenders.</p></Card>
      <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 mt-4 px-1">Appeal a decision</p>
      <Card><p className="text-sm text-white/70 mb-2">If your content was removed or your account limited and you think it was a mistake, tell us what happened.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="What was removed and why it should be reviewed…" className={inputCls} />
        {msg && <p className="text-sm text-amber-200 mt-2">{msg}</p>}
        <Btn disabled={busy} onClick={send} className="mt-2 w-full">{busy ? "Sending…" : "Send appeal"}</Btn>
        {mine.map((a) => <p key={a.id} className="text-xs text-white/55 mt-2">{new Date(a.createdAt).toLocaleDateString()} · {a.status === "open" ? "Waiting" : "Reviewed"}{a.reply ? ` · Reply: ${a.reply}` : ""}</p>)}
      </Card>
    </Shell>
  );
}
