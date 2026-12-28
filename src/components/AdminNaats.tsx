import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { uploadVideo } from "@/lib/posts";
import { addNaat, deleteNaat, getNaats, type Naat } from "@/lib/storyTools";

const DEFAULT_LICENSE = "Original — Learn Islam (lyrics by Learn Islam, voice AI-generated)";

/** Admin: add naats to the app library for free (no ₹50 fee, no proof needed). Many files can be added one after another. */
export default function AdminNaats() {
  const { user } = useAuth();
  const [list, setList] = useState<Naat[] | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("Learn Islam");
  const [license, setLicense] = useState(DEFAULT_LICENSE);
  const [lyrics, setLyrics] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState("");
  const load = () => getNaats().then(setList);
  useEffect(() => { load(); }, []);

  const nameOf = (f: File) => f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

  const add = async () => {
    if (!user || !files.length) return setMsg("Choose at least one audio file.");
    if (files.length === 1 && !title.trim()) return setMsg("Add the naat title.");
    setMsg("");
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const t = files.length === 1 ? title.trim() : nameOf(f);
      try {
        setBusy(`Uploading ${i + 1}/${files.length}: ${t}`); setPct(0);
        const url = await uploadVideo(f, user.uid, setPct);
        await addNaat({ title: t, artist: artist.trim() || "Learn Islam", url, license: license.trim() || DEFAULT_LICENSE, ownerId: user.uid, ownerName: "Learn Islam", ...(files.length === 1 && lyrics.trim() ? { lyrics: lyrics.trim() } : {}) } as any);
        ok++;
      } catch (e: any) { setMsg(`“${t}” failed: ${e?.message || "upload error"}`); break; }
    }
    setBusy("");
    if (ok) { setMsg(`✅ ${ok} naat${ok > 1 ? "s" : ""} added. Everyone can listen to it in Naat library now.`); setFiles([]); setTitle(""); setLyrics(""); }
    load();
  };

  return (
    <div className="mt-8">
      <h2 className="font-bold mb-1">🎵 Naat library — add for free</h2>
      <p className="text-xs text-foreground/60 mb-3">No payment and no proof needed for the admin. Added naats appear in the “Naat library” page, and can be used as music in reels, stories and notes.</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={files.length > 1 ? "Title (each file name is used)" : "Naat title"} disabled={files.length > 1} className="w-full rounded-lg bg-muted px-3 py-3 mb-2 disabled:opacity-50" />
      <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Artist" className="w-full rounded-lg bg-muted px-3 py-3 mb-2" />
      <input value={license} onChange={(e) => setLicense(e.target.value)} placeholder="License / permission" className="w-full rounded-lg bg-muted px-3 py-3 mb-2" />
      {files.length <= 1 && <textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} placeholder="Lyrics (optional, people can read along)" rows={5} className="w-full rounded-lg bg-muted px-3 py-3 mb-2" />}
      <label className="block rounded-lg border border-dashed border-border p-3 mb-2 text-sm">
        🎧 {files.length ? `${files.length} file${files.length > 1 ? "s" : ""} chosen: ${files.map((f) => f.name).join(", ").slice(0, 120)}` : "Choose audio file(s) (MP3, M4A, WAV…)"}
        <input type="file" multiple accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" onChange={(e) => setFiles(Array.from(e.target.files || []))} className="hidden" />
      </label>
      {busy && (<div className="mb-2"><p className="text-sm">{busy} — {pct}%</p><div className="h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div></div>)}
      {msg && <p className="text-sm mb-2">{msg}</p>}
      <button disabled={!!busy} onClick={add} className="w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-60">{busy ? "Uploading…" : "Add to Naat library"}</button>

      <h3 className="font-semibold mt-5 mb-1">In the library ({list?.length ?? "…"})</h3>
      {list?.map((n) => (
        <div key={n.id} className="py-2 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0"><p className="truncate font-medium">{n.title}</p><p className="text-xs text-foreground/60 truncate">{n.artist} · {n.license}</p></div>
            <button onClick={() => confirm(`Remove “${n.title}”?`) && deleteNaat(n.id).then(load)} aria-label="Remove">🗑</button>
          </div>
          <audio controls preload="none" src={n.url} className="w-full mt-1" />
        </div>
      ))}
    </div>
  );
}
