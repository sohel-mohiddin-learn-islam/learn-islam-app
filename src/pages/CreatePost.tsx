import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Image as ImageIcon, Camera, Video, ChevronRight } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";
import { createPost, uploadThumbnail, uploadVideo } from "@/lib/posts";
import { reportNaat } from "@/lib/naatReports";
import { getNaats, searchUsers, type Naat } from "@/lib/storyTools";
import { addStory } from "@/lib/stories";
import { deleteDraft, listDrafts, saveDraft, type ReelDraft } from "@/lib/reelDrafts";

// defined outside the page so typing in it does not lose focus
const Field = (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} className="w-full rounded-xl bg-white/[0.06] border border-white/10 focus:border-emerald-400/70 px-4 py-3 text-white placeholder:text-white/35 outline-none transition mb-3 [color-scheme:dark]" />;

export default function CreatePost() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [thumbBlob, setThumbBlob] = useState<Blob | null>(null);
  const [thumbPreview, setThumbPreview] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // Instagram-style options
  const [open, setOpen] = useState<"" | "tag" | "location" | "link" | "audio" | "cover" | "music">("");
  const [location, setLocation_] = useState("");
  const [link, setLink] = useState("");
  const [audioName, setAudioName] = useState("");
  const [aiLabel, setAiLabel] = useState(false);
  const [audience, setAudience] = useState<"everyone" | "followers">("everyone");
  const [hideLikes, setHideLikes] = useState(false);
  const [hideShares, setHideShares] = useState(false);
  const [commentsOff, setCommentsOff] = useState(false);
  const [dur, setDur] = useState(0), [trimS, setTrimS] = useState(0), [trimE, setTrimE] = useState(0);
  const [overlayText, setOverlayText] = useState(""), [overlayPos, setOverlayPos] = useState<"top" | "middle" | "bottom">("bottom"), [sensitive, setSensitive] = useState(false);
  const [shareStory, setShareStory] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [when, setWhen] = useState("");
  const [tagged, setTagged] = useState<{ uid: string; name: string }[]>([]);
  const [music, setMusic] = useState<{ title: string; url: string } | null>(null);
  const [naats, setNaats] = useState<Naat[] | null>(null);
  const [playing, setPlaying] = useState("");
  const [subs, setSubs] = useState<{ t: number; x: string }[]>([]);
  const [subT, setSubT] = useState(""), [subX, setSubX] = useState("");
  const [drafts, setDrafts] = useState<ReelDraft[]>([]);
  const [draftId, setDraftId] = useState("");
  const [note, setNote] = useState("");
  const pendingTrim = useRef<{ s: number; e: number } | null>(null);
  useEffect(() => {
    if (!user) return;
    listDrafts(user.uid).then(setDrafts);
    // "Use this sound" from the sound page
    try {
      const raw = sessionStorage.getItem("li_use_naat");
      if (raw) { sessionStorage.removeItem("li_use_naat"); const n = JSON.parse(raw); if (n?.url && n?.title) setMusic({ title: String(n.title), url: String(n.url) }); }
    } catch { /* ignore */ }
  }, [user?.uid]);
  const prevAudio = useRef<HTMLAudioElement | null>(null);
  const playNaat = (n: Naat) => {
    prevAudio.current?.pause();
    if (playing === n.id) { setPlaying(""); return; }
    const a = new Audio(n.url); prevAudio.current = a; a.play().catch(() => {}); a.onended = () => setPlaying(""); setPlaying(n.id);
  };
  useEffect(() => { if (open === "music" && naats === null) getNaats().then(setNaats); if (open !== "music") { prevAudio.current?.pause(); setPlaying(""); } }, [open]);
  const [tagQ, setTagQ] = useState("");
  const [tagRes, setTagRes] = useState<{ uid: string; name: string; photo: string | null }[]>([]);
  const toggle = (k: typeof open) => setOpen((o) => (o === k ? "" : k));
  const searchTag = async (q: string) => {
    setTagQ(q);
    if (!q.trim()) { setTagRes([]); return; }
    const cap = q.trim()[0].toUpperCase() + q.trim().slice(1);
    const [a, b] = await Promise.all([searchUsers(q.trim()).catch(() => []), searchUsers(cap).catch(() => [])]);
    const m = new Map([...a, ...b].map((u) => [u.uid, u])); setTagRes(Array.from(m.values()).filter((u) => u.uid !== user?.uid));
  };

  if (!user) {
    setLocation("/login");
    return null;
  }

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setError("");

    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("video/")) {
      setError("Please select a video file.");
      return;
    }

    // Keep the first public version reasonably small.
    if (selectedFile.size > 100 * 1024 * 1024) {
      setError("Video must be smaller than 100 MB.");
      return;
    }

    setFile(selectedFile);

    const url = URL.createObjectURL(selectedFile);
    setPreview(url);
  };

  const setThumb = (blob: Blob) => {
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbBlob(blob);
    setThumbPreview(URL.createObjectURL(blob));
  };

  const handleThumbFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const f = event.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please select an image for the thumbnail.");
      return;
    }
    setError("");
    setThumb(f);
  };

  // take the picture from the video at the moment you paused it
  const captureFrame = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) {
      setError("Play the video a little first, then pause on the frame you want.");
      return;
    }
    const scale = Math.min(1, 720 / v.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (b) => {
        if (b) {
          setError("");
          setThumb(b);
        }
      },
      "image/jpeg",
      0.85
    );
  };

  const clearThumb = () => {
    if (thumbPreview) URL.revokeObjectURL(thumbPreview);
    setThumbBlob(null);
    setThumbPreview("");
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  };

  const removeVideo = () => {
    clearThumb();
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(null);
    setPreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const addSub = () => {
    const t = Math.round(parseFloat(subT.replace(",", ".")) * 10);
    if (!subX.trim() || !isFinite(t) || t < 0) { setError("Write the subtitle text and the second it should appear at."); return; }
    if (subs.length >= 40) { setError("You can add up to 40 subtitle lines."); return; }
    setError("");
    setSubs([...subs, { t, x: subX.trim().slice(0, 80) }].sort((a, b) => a.t - b.t));
    setSubX("");
  };

  const restoreDraft = (d: ReelDraft) => {
    const f = d.form || {};
    const vf = new File([d.file], d.fileName || "draft.mp4", { type: d.file.type || "video/mp4" });
    setFile(vf);
    setPreview(URL.createObjectURL(vf));
    if (d.thumb) setThumb(d.thumb);
    setCaption(f.caption || ""); setLocation_(f.location || ""); setLink(f.link || ""); setAudioName(f.audioName || "");
    setAiLabel(!!f.aiLabel); setAudience(f.audience === "followers" ? "followers" : "everyone");
    setHideLikes(!!f.hideLikes); setHideShares(!!f.hideShares); setCommentsOff(!!f.commentsOff);
    setOverlayText(f.overlayText || ""); setOverlayPos(f.overlayPos || "bottom"); setSensitive(!!f.sensitive);
    setTagged(Array.isArray(f.tagged) ? f.tagged : []); setMusic(f.music || null); setSubs(Array.isArray(f.subs) ? f.subs : []);
    pendingTrim.current = { s: f.trimS || 0, e: f.trimE || 99999 };
    setDraftId(d.id); setError("");
  };

  const handleSaveDraft = async () => {
    if (!file || !user) return;
    try {
      const id = draftId || `d${Date.now()}`;
      const ok = await saveDraft(user.uid, {
        id, savedAt: Date.now(), file, fileName: file.name, thumb: thumbBlob,
        form: { caption, location, link, audioName, aiLabel, audience, hideLikes, hideShares, commentsOff, overlayText, overlayPos, sensitive, tagged, music, subs, trimS, trimE },
      });
      if (!ok) { setError("You can keep up to 5 drafts. Delete one first."); return; }
      setDraftId(id);
      setDrafts(await listDrafts(user.uid));
      setNote("Draft saved on this phone ✓");
      setTimeout(() => setNote(""), 2500);
    } catch (e) {
      console.error(e);
      setError("Could not save the draft (phone storage may be full).");
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a video.");
      return;
    }

    if (!user) {
      setError("Please sign in first.");
      return;
    }
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) { setError("The link must start with http:// or https://"); return; }
    if (schedule && (!when || new Date(when).getTime() < Date.now() + 60000)) { setError("Pick a date and time in the future to schedule."); return; }

    setError("");
    setUploading(true);

    try {
      setProgress(0);
      setStage("");
      const videoUrl = await uploadVideo(file, user.uid, (p) => {
        setProgress(p);
        if (p >= 99) setStage("Processing video…");
      });
      setStage("Uploading thumbnail…");
      const thumbnailUrl = thumbBlob ? await uploadThumbnail(thumbBlob) : null;

      setStage("Saving post…");
      await createPost({
        userId: user.uid,
        userName: user.displayName || "Learn Islam User",
        userPhoto: user.photoURL || null,
        caption: caption.trim(),
        videoUrl,
        thumbnailUrl,
        extra: {
          audience, location: location.trim(), link: link.trim(), audioName: audioName.trim(), aiLabel, hideLikes, hideShares, commentsOff, tagged, naat: music,
          ...(dur > 2 && trimS > 0 ? { trimStart: trimS } : {}), ...(dur > 2 && trimE > 0 && trimE < dur ? { trimEnd: trimE } : {}),
          subs: subs.length ? subs : undefined, overlayText: overlayText.trim().slice(0, 80), ...(overlayText.trim() ? { overlayPos } : {}), sensitive,
          publishAt: schedule && when ? new Date(when).getTime() : null,
        },
      });
      if (shareStory && !(schedule && when)) { try { await addStory(user.uid, videoUrl, "video", false, { caption: caption.trim() }); } catch { /* story is optional */ } }

      if (draftId) { try { await deleteDraft(user.uid, draftId); } catch { /* ignore */ } }
      if (preview) {
        URL.revokeObjectURL(preview);
      }

      try { sessionStorage.setItem("reel-start", "mine-latest"); } catch { /* ignore */ }
      setLocation("/reels");
    } catch (err) {
      console.error(err);
      setError(
        (err instanceof Error && err.message) ||
          "Upload failed. Please check your internet connection and try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const Toggle = ({ on, set, label, sub, disabled }: { on: boolean; set: (v: boolean) => void; label: string; sub?: string; disabled?: boolean }) => (
    <button type="button" disabled={disabled || uploading} onClick={() => set(!on)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left disabled:opacity-40">
      <span className="flex-1"><span className="block">{label}</span>{sub && <span className="block text-xs text-white/45 mt-0.5">{sub}</span>}</span>
      <span className={`w-11 h-6 rounded-full p-0.5 transition shrink-0 ${on ? "bg-emerald-400" : "bg-white/20"}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${on ? "translate-x-5" : ""}`} /></span>
    </button>
  );
  const RowBtn = ({ k, icon, label, value }: { k: typeof open; icon: string; label: string; value?: string }) => (
    <button type="button" onClick={() => toggle(k)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
      <span className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {value && <span className="text-sm text-emerald-300/90 truncate max-w-[45%]">{value}</span>}
      <ChevronRight className={`w-5 h-5 text-white/40 transition ${open === k ? "rotate-90" : ""}`} />
    </button>
  );
  const Card = ({ title, children }: { title?: string; children: React.ReactNode }) => (
    <div className="mb-4">
      {title && <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2 px-1">{title}</p>}
      <div className="rounded-2xl bg-white/[0.06] border border-white/10 divide-y divide-white/10 overflow-hidden">{children}</div>
    </div>
  );

  return (
    <div className="min-h-full text-white" style={{ background: "radial-gradient(1200px 500px at 50% -10%, #0f5a47 0%, #0a1b2e 45%, #060b16 100%)" }}>
      <input ref={fileInputRef} type="file" accept="video/*,.mp4,.mov,.webm,application/octet-stream" onChange={handleFileChange} className="hidden" />
      <input ref={thumbInputRef} type="file" accept="image/*" onChange={handleThumbFile} className="hidden" />
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 px-4 py-3 sticky top-0 z-10 backdrop-blur-md bg-[#060b16]/70">
          <button onClick={() => (preview ? removeVideo() : setLocation("/reels"))} disabled={uploading} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-lg" aria-label="Back">←</button>
          <h1 className="text-lg font-semibold">New reel</h1>
          <span className="ml-auto text-[11px] tracking-wide uppercase rounded-full bg-emerald-400/15 text-emerald-300 px-2.5 py-1">Creator Studio</span>
        </div>

        <div className="px-4 pt-2">
          {!preview ? (
            <button onClick={() => fileInputRef.current?.click()} className="w-full rounded-3xl border-2 border-dashed border-white/20 bg-white/[0.04] py-16 flex flex-col items-center justify-center gap-3 mb-4">
              <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg,#34d399,#6366f1)" }}><Video className="w-9 h-9 text-white" /></div>
              <p className="text-lg font-semibold">Select a video</p>
              <p className="text-sm text-white/50">MP4, MOV, WebM · up to 100 MB</p>
            </button>
          ) : null}
          {!preview && drafts.length > 0 && (
            <div className="mb-4 rounded-2xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-xs uppercase tracking-wider text-white/45 font-semibold mb-2">📝 Your drafts ({drafts.length}/5)</p>
              {drafts.map((d) => (
                <div key={d.id} className="flex items-center gap-2 py-2 border-t border-white/10 first:border-0">
                  <button type="button" onClick={() => restoreDraft(d)} className="flex-1 text-left min-w-0">
                    <span className="block truncate">{d.form?.caption || d.fileName || "Untitled draft"}</span>
                    <span className="block text-[11px] text-white/45">{new Date(d.savedAt).toLocaleString()}</span>
                  </button>
                  <button type="button" onClick={async () => { if (!confirm("Delete this draft?")) return; await deleteDraft(user.uid, d.id); setDrafts(await listDrafts(user.uid)); }} className="text-white/50 px-2" aria-label="Delete draft">🗑</button>
                </div>
              ))}
            </div>
          )}
          {!preview ? null : (
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-36 shrink-0 aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-white/15 shadow-2xl shadow-emerald-900/40">
                {thumbPreview && open !== "cover" ? <img loading="lazy" decoding="async" src={thumbPreview} alt="" className="w-full h-full object-cover" /> : <video ref={videoRef} src={preview} onLoadedMetadata={(e) => { const d = Math.floor((e.target as HTMLVideoElement).duration || 0); if (d > 0) { setDur(d); const pt = pendingTrim.current; pendingTrim.current = null; setTrimS(pt ? pt.s : 0); setTrimE(pt ? Math.min(pt.e, d) : d); } }} controls={open === "cover"} playsInline muted preload="metadata" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs text-white/50 truncate">{file?.name}</p>
                <p className="text-xs text-white/50">{file ? (file.size / 1048576).toFixed(1) + " MB" : ""}</p>
                <button type="button" onClick={() => toggle("cover")} className="w-full rounded-xl bg-white/10 py-2 text-sm font-semibold">🖼️ Edit cover</button>
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full rounded-xl bg-white/10 py-2 text-sm font-semibold">🔁 Change video</button>
              </div>
            </div>
          )}

          {preview && open === "cover" && (
            <div className="mb-4 p-3 rounded-2xl bg-white/[0.06] border border-white/10 text-sm flex flex-col gap-2">
              <p className="text-xs text-white/60">Pause the preview on the frame you want, then tap “Use current frame”.</p>
              <button type="button" onClick={captureFrame} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/10"><Camera className="w-4 h-4" /> Use current frame</button>
              <button type="button" onClick={() => thumbInputRef.current?.click()} className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/10"><ImageIcon className="w-4 h-4" /> Choose a picture</button>
              {thumbPreview && <button type="button" onClick={clearThumb} className="text-left text-red-300 px-1">Remove cover</button>}
            </div>
          )}

          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-4">
            <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption and add hashtags…" maxLength={500} rows={3} disabled={uploading} className="w-full bg-transparent resize-none outline-none text-base text-white placeholder:text-white/35" />
            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setCaption((c) => (c && !/\s$/.test(c) ? c + " #" : c + "#"))} className="px-3 py-1.5 rounded-full bg-white/10 text-sm font-semibold"># Hashtags</button>
              <span className="ml-auto text-xs text-white/40">{caption.length}/500</span>
            </div>
          </div>

          <Card title="Add details">
            <div>
              <RowBtn k="tag" icon="👤" label="Tag people" value={tagged.length ? `${tagged.length} tagged` : ""} />
              {open === "tag" && (
                <div className="px-4 pb-3">
                  {tagged.length > 0 && <div className="flex flex-wrap gap-2 mb-2">{tagged.map((t) => <button key={t.uid} onClick={() => setTagged((x) => x.filter((y) => y.uid !== t.uid))} className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-sm">{t.name} ✕</button>)}</div>}
                  <Field value={tagQ} onChange={(e) => searchTag(e.target.value)} placeholder="Search a name…" />
                  {tagRes.map((u) => (
                    <button key={u.uid} type="button" onClick={() => { if (!tagged.some((t) => t.uid === u.uid) && tagged.length < 10) setTagged((x) => [...x, { uid: u.uid, name: u.name }]); setTagQ(""); setTagRes([]); }} className="w-full flex items-center gap-3 py-1.5 text-left">
                      <span className="w-8 h-8 rounded-full bg-white/10 overflow-hidden flex items-center justify-center">{u.photo ? <img loading="lazy" decoding="async" src={u.photo} alt="" className="w-full h-full object-cover" /> : "👤"}</span>{u.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <RowBtn k="location" icon="📍" label="Add location" value={location} />
              {open === "location" && <div className="px-4"><Field value={location} onChange={(e) => setLocation_(e.target.value)} placeholder="City or place" maxLength={80} /></div>}
            </div>
            <div>
              <RowBtn k="link" icon="🔗" label="Add link" value={link.replace(/^https?:\/\//, "")} />
              {open === "link" && <div className="px-4"><Field value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" inputMode="url" maxLength={300} /></div>}
            </div>
            <div>
              <RowBtn k="music" icon="🎶" label="Add naat / music" value={music?.title || ""} />
              {open === "music" && (
                <div className="px-4 pb-3">
                  {music && <button type="button" onClick={() => setMusic(null)} className="mb-2 text-sm text-red-300">Remove music</button>}
                  {naats === null && <p className="text-sm text-white/50">Loading…</p>}
                  {naats && naats.length === 0 && <p className="text-sm text-white/50">The library is empty for now.</p>}
                  {naats?.map((n) => (
                    <div key={n.id} className="flex items-center gap-3 py-2 border-b border-white/10">
                      <button type="button" onClick={() => playNaat(n)} className="w-9 h-9 rounded-full bg-white/10">{playing === n.id ? "⏸" : "▶"}</button>
                      <div className="flex-1 min-w-0"><p className="truncate font-semibold text-sm">{n.title}</p><p className="text-xs text-white/50 truncate">{n.artist}</p></div>
                      <button type="button" onClick={() => reportNaat(n)} aria-label="Report" className="text-white/50 px-1">⚑</button>
                      <button type="button" onClick={() => { setMusic({ title: `${n.title} · ${n.artist}`, url: n.url }); setOpen(""); }} className={`rounded-full px-3 py-1 text-xs font-semibold ${music?.url === n.url ? "bg-emerald-400 text-black" : "bg-white text-black"}`}>{music?.url === n.url ? "Selected" : "Use"}</button>
                    </div>
                  ))}
                  <p className="text-[11px] text-white/45 mt-2">Want your own naat here? Settings → Submit your naat.</p>
                </div>
              )}
            </div>
            <div>
              <RowBtn k="audio" icon="🎵" label="Rename audio" value={audioName || "Original audio"} />
              {open === "audio" && <div className="px-4"><Field value={audioName} onChange={(e) => setAudioName(e.target.value)} placeholder="Original audio" maxLength={60} /></div>}
            </div>
            {dur > 3 && (
              <div className="px-4 py-3 border-t border-white/10">
                <p className="text-sm font-semibold">✂️ Trim video</p>
                <p className="text-xs text-white/50 mb-2">Keep from {trimS}s to {trimE}s ({Math.max(0, trimE - trimS)} seconds)</p>
                <label className="text-[11px] text-white/50">Start</label>
                <input type="range" min={0} max={Math.max(0, dur - 1)} value={trimS} onChange={(e) => { const v = Math.min(parseInt(e.target.value), trimE - 1); setTrimS(v); if (videoRef.current) videoRef.current.currentTime = v; }} className="w-full" />
                <label className="text-[11px] text-white/50">End</label>
                <input type="range" min={1} max={dur} value={trimE} onChange={(e) => { const v = Math.max(parseInt(e.target.value), trimS + 1); setTrimE(v); if (videoRef.current) videoRef.current.currentTime = Math.max(0, v - 1); }} className="w-full" />
                <p className="text-[11px] text-white/40">The cut is applied when people watch. The original video stays safe.</p>
              </div>
            )}
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-sm font-semibold">🔤 Text on the video</p>
              <Field value={overlayText} onChange={(e) => setOverlayText(e.target.value)} placeholder="e.g. Dua before eating" maxLength={80} />
              {overlayText.trim() && <div className="flex gap-2 mt-2">{(["top", "middle", "bottom"] as const).map((p) => <button key={p} onClick={() => setOverlayPos(p)} className={`flex-1 rounded-full py-1.5 text-xs capitalize ${overlayPos === p ? "bg-emerald-400 text-black font-bold" : "bg-white/10"}`}>{p}</button>)}</div>}
            </div>
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-sm font-semibold">💬 Subtitles</p>
              <p className="text-xs text-white/50 mb-2">Add lines that appear on the video at the second you choose (seconds from the start of the original video).</p>
              <div className="flex gap-2 mb-2">
                <input value={subT} onChange={(e) => setSubT(e.target.value)} inputMode="decimal" placeholder="sec" className="w-16 shrink-0 rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2.5 text-white outline-none" />
                {videoRef.current && !thumbPreview && <button type="button" onClick={() => setSubT(String(Math.round((videoRef.current?.currentTime || 0) * 10) / 10))} className="shrink-0 rounded-xl bg-white/10 px-3 text-xs">⏱ now</button>}
                <input value={subX} onChange={(e) => setSubX(e.target.value)} maxLength={80} placeholder="Subtitle text" className="flex-1 min-w-0 rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2.5 text-white outline-none" />
                <button type="button" onClick={addSub} className="shrink-0 rounded-xl bg-emerald-400 text-black font-bold px-3">+</button>
              </div>
              {subs.map((l, i) => (
                <div key={i} className="flex items-center gap-2 py-1 text-sm">
                  <span className="text-emerald-300 w-12 shrink-0">{(l.t / 10).toFixed(1)}s</span>
                  <span className="flex-1 truncate">{l.x}</span>
                  <button type="button" onClick={() => setSubs(subs.filter((_, j) => j !== i))} className="text-white/50 px-1" aria-label="Delete line">✕</button>
                </div>
              ))}
            </div>
            <Toggle on={sensitive} set={setSensitive} label="⚠️ Sensitive content" sub="Viewers must tap before watching. Use it for upsetting or graphic scenes." />
            <Toggle on={aiLabel} set={setAiLabel} label="✨ Add AI label" sub="Required for realistic photos and videos made with AI." />
          </Card>

          <Card title="Share settings">
            <div className="p-3 flex gap-2">
              {([["everyone", "🌍 Everyone"], ["followers", "👥 Followers"]] as const).map(([k, t]) => (
                <button key={k} type="button" disabled={uploading} onClick={() => setAudience(k)} className={`flex-1 rounded-xl py-2.5 text-sm border transition ${audience === k ? "bg-emerald-400 text-black border-emerald-300 font-bold" : "bg-white/[0.06] border-white/10"}`}>{t}</button>
              ))}
            </div>
            <Toggle on={schedule} set={setSchedule} label="🕒 Schedule this reel" sub="It appears for others at the time you pick." />
            {schedule && <div className="px-4 pt-3"><Field type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></div>}
            <Toggle on={shareStory} set={setShareStory} label="⭕ Also share to your story" disabled={schedule} />
          </Card>

          <Card title="How others can interact">
            <Toggle on={hideLikes} set={setHideLikes} label="Hide like count" />
            <Toggle on={hideShares} set={setHideShares} label="Hide share count" sub="Only you will see the numbers on this reel." />
            <Toggle on={commentsOff} set={setCommentsOff} label="Turn off commenting" />
          </Card>

          {error && <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-sm">{error}</div>}
        </div>

        <div className="sticky bottom-0 backdrop-blur-md bg-[#060b16]/80 border-t border-white/10 p-3">
          {uploading && <div className="h-1.5 rounded-full bg-white/10 mb-2 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${progress}%` }} /></div>}
          {file && !uploading && (
            <button type="button" onClick={handleSaveDraft} className="w-full mb-2 rounded-2xl py-2.5 text-sm font-semibold bg-white/10 border border-white/15">{note || (draftId ? "💾 Update draft" : "💾 Save as draft")}</button>
          )}
          <button onClick={handleUpload} disabled={!file || uploading} className="w-full rounded-2xl py-3.5 font-bold text-black disabled:opacity-50 active:scale-[.99] transition" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>
            {uploading ? (stage || `Uploading ${progress}%`) : schedule ? "Schedule reel" : "Share reel"}
          </button>
        </div>
      </div>
    </div>
  );
}
