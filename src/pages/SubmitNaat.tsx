import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { uploadImage, uploadVideo } from "@/lib/posts";
import { checkPayment, hasPaymentServer, startBrowserPayment } from "@/lib/ads";
import { NAAT_PRICE, createNaatRequest, getMyNaatRequests, getPendingNaat, setPendingNaat, type NaatRequest } from "@/lib/naatRequests";

const field = "w-full rounded-xl bg-white/[0.06] border border-white/10 focus:border-emerald-400/70 px-4 py-3 text-white placeholder:text-white/35 outline-none transition";
const isImg = (f: File) => f.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(f.name);

export default function SubmitNaat() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [audio, setAudio] = useState<File | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [writer, setWriter] = useState("");
  const [source, setSource] = useState("");
  const [own, setOwn] = useState(false);
  const [busy, setBusy] = useState("");
  const [percent, setPercent] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState("");
  const [mine, setMine] = useState<NaatRequest[]>([]);
  const polling = useRef(false);
  const up = useRef<{ audio?: { k: string; u: string }; proof?: { k: string; u: string } }>({});

  const load = () => { if (user) getMyNaatRequests(user.uid).then(setMine).catch(() => {}); };
  useEffect(load, [user?.uid]);

  const waitForPayment = async () => {
    const p = getPendingNaat();
    if (!p || polling.current || !user) return;
    polling.current = true; setWaiting(true); setError("");
    const until = Date.now() + 15 * 60 * 1000;
    try {
      while (Date.now() < until) {
        const r = await checkPayment(p.linkId).catch(() => null);
        if (r?.paid && r.paymentId) {
          setBusy("Saving your request…");
          await createNaatRequest({ ...p.form, paymentId: r.paymentId });
          setPendingNaat(null);
          setTitle(""); setArtist(""); setAudio(null); setProof(null); setNote(""); setWriter(""); setSource(""); setOwn(false); up.current = {};
          alert("Payment received. Your naat is waiting for admin approval.");
          load(); return;
        }
        if (r && (r.status === "expired" || r.status === "cancelled")) { setPendingNaat(null); setError("The payment was cancelled or expired."); return; }
        if (!getPendingNaat()) return;
        await new Promise((res) => setTimeout(res, 3000));
      }
      setError("Still waiting for the payment. If you already paid, tap “Check payment” in a minute.");
    } catch (e: any) { setError(e?.message || "Could not confirm the payment."); }
    finally { polling.current = false; setWaiting(false); setBusy(""); }
  };
  useEffect(() => { if (user && getPendingNaat()) waitForPayment(); }, [user?.uid]);

  if (!user) { setLocation("/login"); return null; }

  const key = (f: File) => `${f.name}-${f.size}-${f.lastModified}`;
  const submit = async () => {
    setError("");
    if (!title.trim() || !audio) return setError("Add the naat title and its audio file.");
    if (!writer.trim()) return setError("Write the name of the poet / writer of this naat.");
    if (source.trim().length < 5) return setError("Tell us where this naat was first recorded or published (for example: recorded by me at home, my channel link).");
    if (!proof) return setError("Add a proof that this naat is yours (see the ideas below).");
    if (!own) return setError("Please confirm that this naat is your own.");
    if (!hasPaymentServer) return setError("Payments are not available right now.");
    try {
      let audioUrl = up.current.audio?.k === key(audio) ? up.current.audio.u : "";
      if (!audioUrl) { setBusy("Uploading your naat…"); setPercent(0); audioUrl = await uploadVideo(audio, user.uid, setPercent); up.current.audio = { k: key(audio), u: audioUrl }; }
      let proofUrl = up.current.proof?.k === key(proof) ? up.current.proof.u : "";
      const proofType: "image" | "video" | "audio" = isImg(proof) ? "image" : proof.type.startsWith("audio/") ? "audio" : "video";
      if (!proofUrl) { setBusy("Uploading your proof…"); setPercent(0); proofUrl = proofType === "image" ? await uploadImage(proof) : await uploadVideo(proof, user.uid, setPercent); up.current.proof = { k: key(proof), u: proofUrl }; }
      setPercent(100); setBusy("Opening payment…");
      const form = { ownerId: user.uid, ownerName: user.displayName || "Learn Islam User", title: title.trim(), artist: artist.trim() || user.displayName || "", audioUrl, proofUrl, proofType, proofNote: note.trim(), writer: writer.trim(), source: source.trim(), amount: NAAT_PRICE };
      const linkId = await startBrowserPayment(NAAT_PRICE, `Naat: ${title.trim()}`, user.email, user.displayName);
      setPendingNaat({ linkId, form });
      await waitForPayment();
    } catch (e: any) { setError(e?.message || "Something went wrong."); }
    finally { if (!polling.current) setBusy(""); }
  };

  const pill = (r: NaatRequest) => r.status === "pending" ? ["Under review", "bg-amber-400/15 text-amber-300"] : r.status === "approved" ? ["Live in app", "bg-emerald-400/15 text-emerald-300"] : ["Rejected", "bg-red-400/15 text-red-300"];
  const picker = (label: string, icon: string, f: File | null, set: (f: File | null) => void, accept: string, hint: string) => (
    <label className="block mb-3 cursor-pointer">
      <input type="file" className="hidden" accept={accept} onChange={(e) => set(e.target.files?.[0] || null)} />
      <div className={`flex items-center gap-3 rounded-2xl p-3 border ${f ? "bg-white/[0.06] border-emerald-400/40" : "border-2 border-dashed border-white/20 bg-white/[0.03]"}`}>
        <span className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center text-xl">{f ? "✓" : icon}</span>
        <span className="flex-1 min-w-0"><span className="block font-semibold">{label}</span><span className="block text-xs text-white/50 truncate">{f ? `${f.name} · ${(f.size / 1048576).toFixed(1)} MB` : hint}</span></span>
      </div>
    </label>
  );

  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <div className="max-w-lg mx-auto px-4 pb-16">
        <div className="flex items-center gap-3 py-4">
          <button onClick={() => window.history.back()} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">Submit your naat</h1>
        </div>

        <div className="rounded-3xl p-5 mb-5 border border-white/10" style={{ background: "linear-gradient(135deg, rgba(16,185,129,.25), rgba(99,102,241,.18))" }}>
          <p className="text-2xl font-bold leading-tight">Share your own naat with everyone</p>
          <p className="text-white/70 text-sm mt-2">Once approved, your naat appears in <b>Notes</b>, <b>Story music</b> and <b>Reel music</b> for the whole community. ₹{NAAT_PRICE} per naat. If it is rejected, your ₹{NAAT_PRICE} is returned.</p>
        </div>

        <p className="text-sm font-semibold mb-2">1 · Your naat</p>
        <div className="space-y-3 mb-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Naat title" className={field} />
          <input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={60} placeholder="Reciter / artist name" className={field} />
        </div>
        <div className="space-y-3 mb-3">
          <input value={writer} onChange={(e) => setWriter(e.target.value)} maxLength={80} placeholder="Poet / writer of the naat" className={field} />
          <input value={source} onChange={(e) => setSource(e.target.value)} maxLength={200} placeholder="Where was it first recorded / published? (e.g. recorded by me at home)" className={field} />
        </div>
        {picker("Audio file", "🎵", audio, setAudio, "audio/*,.mp3,.m4a,.wav,.aac,.ogg", "MP3, M4A, WAV…")}

        <p className="text-sm font-semibold mt-5 mb-2">2 · Proof that it is yours</p>
        {picker("Proof file", "🛡️", proof, setProof, "image/*,video/*,audio/*,.mp4,.mov,.jpg,.jpeg,.png", "Photo, video or audio")}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={3} placeholder="Explain your proof (optional)" className={field + " resize-none"} />
        <div className="mt-2 rounded-2xl bg-white/[0.05] border border-white/10 p-3 text-xs text-white/65 space-y-1">
          <p className="font-semibold text-white/80">Good proof (any one):</p>
          <p>• A short video of you reciting this naat</p>
          <p>• Your recording / studio project screenshot showing your name and date</p>
          <p>• A written permission from the writer or label (photo of the letter)</p>
          <p>• Your own social media post of this naat</p>
          <p className="text-amber-300/90 pt-1">Naats copied from other people are rejected.</p>
        </div>

        <button type="button" onClick={() => setOwn((v) => !v)} className="w-full flex items-center gap-3 mt-4 text-left">
          <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${own ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{own ? "✓" : ""}</span>
          <span className="text-sm text-white/80" onClick={(e) => { if ((e.target as HTMLElement).tagName === "A") e.stopPropagation(); }}>I confirm this naat is my own, or I have written permission to share it, and the proof is genuine. I accept the <a href="#/naat-terms" onClick={(e) => { e.preventDefault(); setLocation("/naat-terms"); }} className="underline text-emerald-300">naat terms</a>.</span>
        </button>

        <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 my-4 flex items-end justify-between">
          <span className="font-semibold">Review fee</span><span className="text-3xl font-extrabold text-emerald-300">₹{NAAT_PRICE}</span>
        </div>

        {error && <p className="rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm px-3 py-2 mb-3">{error}</p>}
        <button disabled={!!busy} onClick={submit} className="w-full rounded-2xl py-4 font-bold text-black disabled:opacity-60" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>
          {busy ? (busy.startsWith("Uploading") && percent > 0 && percent < 100 ? `${busy.replace("…", "")} ${percent}%` : busy) : `Pay ₹${NAAT_PRICE} & submit`}
        </button>
        {busy.startsWith("Uploading") && <div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${percent}%` }} /></div>}
        {waiting && (
          <div className="mt-3 rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-sm">
            <p className="font-semibold">⏳ Waiting for your payment…</p>
            <p className="text-white/70 mt-1">Finish paying in the browser window (PhonePe, Google Pay or any UPI app), then come back here.</p>
            <button onClick={() => setPendingNaat(null)} className="mt-2 text-red-300 font-semibold">Cancel</button>
          </div>
        )}
        {!waiting && getPendingNaat() && <button onClick={() => waitForPayment()} className="w-full mt-2 rounded-2xl border border-white/20 py-2.5 font-semibold">Check payment</button>}
        <p className="text-[11px] text-center text-white/40 mt-3">🔒 Secure Razorpay checkout · Every naat is reviewed by the admin</p>

        <h2 className="font-bold text-lg mt-9 mb-3">Your submissions</h2>
        {mine.length === 0 && <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-8 text-center text-white/50"><div className="text-3xl mb-1">🎙️</div>No naats submitted yet.</div>}
        {mine.map((r) => {
          const [label, cls] = pill(r);
          return (
            <div key={r.id} className="rounded-2xl bg-white/[0.06] border border-white/10 p-3 mb-2">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-black/40 flex items-center justify-center text-xl">🎵</span>
                <div className="flex-1 min-w-0"><p className="truncate font-semibold">{r.title}</p><p className="text-xs text-white/50">₹{r.amount} · {new Date(r.createdAt).toLocaleDateString()}</p></div>
                <span className={`text-[11px] font-semibold rounded-full px-2.5 py-1 ${cls}`}>{label}</span>
              </div>
              {r.status === "rejected" && (
                <p className="text-xs text-red-200/90 mt-2">{r.reason ? `Reason: ${r.reason}. ` : ""}{r.refund === "done" ? `Your ₹${r.amount} has been refunded.` : `Your ₹${r.amount} will be refunded to your account within 5–7 working days.`}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
