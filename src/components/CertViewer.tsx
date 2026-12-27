import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { Btn } from "@/components/Shell";
import { certPdf, certPng } from "@/lib/certImage";
import { certUrl, type Cert } from "@/lib/certs";
import { shareContent } from "@/lib/share";

const b64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onloadend = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(b); });
async function sendFile(blob: Blob, name: string, text: string): Promise<string> {
  try {
    if (Capacitor.isNativePlatform()) {
      const f = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
      await Share.share({ title: "Certificate", text, files: [f.uri], dialogTitle: "Save or share" });
      return "";
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); return "";
  } catch (e: any) { return e?.name === "AbortError" || /cancel/i.test(String(e?.message)) ? "" : "Could not save the file. Please try again."; }
}

/** Shows the certificate and lets the student save it as a picture or a PDF, or share the verification link. */
export default function CertViewer({ cert, onClose }: { cert: Cert; onClose: () => void }) {
  const [url, setUrl] = useState(""), [busy, setBusy] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => { let u = ""; certPng(cert).then((b) => { u = URL.createObjectURL(b); setUrl(u); }).catch(() => setMsg("Could not draw the certificate.")); return () => { if (u) URL.revokeObjectURL(u); }; }, [cert.id]);
  const safe = cert.studentName.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 30) || "student";
  const text = `${cert.studentName} completed "${cert.courseName}" at ${cert.schoolName}. Verify: ${certUrl(cert.id)}`;
  return (
    <div className="fixed inset-0 z-[120] bg-black/85 overflow-y-auto" onClick={onClose}>
      <div className="max-w-2xl mx-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-3"><p className="flex-1 font-bold text-white truncate">🎓 {cert.courseName}</p><button onClick={onClose} className="rounded-full bg-white/15 w-9 h-9 text-white">✕</button></div>
        {cert.revoked && <p className="rounded-xl bg-red-500/25 text-red-200 text-sm p-3 mb-3">This certificate was cancelled by the school and is not valid.</p>}
        {url ? <img loading="lazy" decoding="async" src={url} alt="Certificate" className="w-full rounded-xl shadow-2xl bg-white" /> : <div className="aspect-[1.414] rounded-xl bg-white/10 flex items-center justify-center text-white/60 text-sm">{msg || "Preparing your certificate…"}</div>}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Btn disabled={!!busy || !url} onClick={async () => { setBusy("i"); setMsg(await sendFile(await certPng(cert), `certificate-${safe}.png`, text)); setBusy(""); }}>{busy === "i" ? "…" : "🖼️ Save / share picture"}</Btn>
          <Btn disabled={!!busy} onClick={async () => { setBusy("p"); setMsg(await sendFile(await certPdf(cert), `certificate-${safe}.pdf`, text)); setBusy(""); }}>{busy === "p" ? "…" : "📄 Save PDF"}</Btn>
        </div>
        <button onClick={async () => { const r = await shareContent({ title: "Certificate", text, url: certUrl(cert.id) }); setMsg(r === "copied" ? "Link copied." : r === "failed" ? "Could not share." : ""); }} className="w-full mt-2 rounded-2xl bg-white/10 text-white py-3 text-sm font-semibold">🔗 Share verification link</button>
        {msg && <p className="text-amber-300 text-sm mt-2">{msg}</p>}
        <p className="text-xs text-white/50 mt-3 leading-relaxed">Anyone can check that this certificate is genuine by scanning the QR code or opening the link and entering the number <b className="font-mono">{cert.id}</b>.</p>
      </div>
    </div>
  );
}
