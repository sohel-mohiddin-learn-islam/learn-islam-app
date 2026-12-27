import { useEffect, useState } from "react";
import { THEMES, renderCard, shareImage, type CardInput } from "@/lib/shareCard";

/** Preview and share a verse or hadith as a picture. */
export default function ShareCardSheet({ card, onClose }: { card: CardInput; onClose: () => void }) {
  const [theme, setTheme] = useState(0), [url, setUrl] = useState(""), [blob, setBlob] = useState<Blob | null>(null), [msg, setMsg] = useState("");
  useEffect(() => { let u = ""; let dead = false; renderCard({ ...card, theme }).then((b) => { if (dead) return; setBlob(b); u = URL.createObjectURL(b); setUrl(u); }).catch(() => setMsg("Could not make the picture.")); return () => { dead = true; if (u) URL.revokeObjectURL(u); }; }, [card.text, card.arabic, theme]);
  const share = async () => { if (!blob) return; const r = await shareImage(blob, `${card.text}\n— ${card.source}\n\nLearn Islam app`); setMsg(r === "failed" ? "Could not share. Try again." : r === "saved" ? "Picture saved to your downloads." : ""); };
  return (
    <div className="fixed inset-0 z-[9600] bg-black/80 flex flex-col items-center justify-end" onClick={onClose}>
      <div className="w-full max-w-lg rounded-t-3xl p-4 pb-6 text-white" style={{ background: "#0a1b2e" }} onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 rounded-2xl overflow-hidden bg-black/30 flex items-center justify-center" style={{ maxHeight: "55vh", aspectRatio: "1080/1350", maxWidth: "100%", width: "auto" }}>{url ? <img loading="lazy" decoding="async" src={url} alt="Preview" className="max-h-[55vh] w-auto" /> : <p className="p-10 text-white/60">Making your picture…</p>}</div>
        <div className="flex justify-center gap-2 mb-3">{THEMES.map((t, i) => <button key={t.name} onClick={() => setTheme(i)} aria-label={t.name} className={`w-9 h-9 rounded-full border-2 ${theme === i ? "border-white" : "border-transparent"}`} style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />)}</div>
        <button onClick={share} disabled={!blob} className="w-full rounded-2xl py-3 font-bold text-black disabled:opacity-50" style={{ background: "linear-gradient(90deg,#34d399,#a3e635)" }}>Share picture</button>
        {msg && <p className="text-center text-sm text-amber-200 mt-2">{msg}</p>}
      </div>
    </div>
  );
}
