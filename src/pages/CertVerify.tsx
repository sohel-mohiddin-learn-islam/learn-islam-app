import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import Shell, { Btn, Card, inputCls } from "@/components/Shell";
import CertViewer from "@/components/CertViewer";
import { getCert, validCode, type Cert } from "@/lib/certs";

/** Public page: anyone (an employer, a school) can check that a certificate is genuine. */
export default function CertVerify() {
  const [, p] = useRoute("/cert/:code");
  const [, go] = useLocation();
  const code = (p?.code || "").toUpperCase();
  const [input, setInput] = useState(""), [cert, setCert] = useState<Cert | null | undefined>(undefined), [open, setOpen] = useState(false);
  useEffect(() => {
    setCert(undefined);
    if (!code) return;
    if (!validCode(code)) { setCert(null); return; }
    getCert(code).then(setCert).catch(() => setCert(null));
  }, [code]);
  const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <Shell title="Check a certificate">
      <Card>
        <p className="font-bold">🔎 Check a Learn Islam certificate</p>
        <p className="text-xs text-white/60 mt-1">Enter the certificate number written on the certificate (it looks like LIC-XXXXXXXXXX), or scan the QR code on it.</p>
        <input value={input} onChange={(e) => setInput(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="LIC-XXXXXXXXXX" className={inputCls + " mt-2 font-mono"} />
        <Btn className="w-full mt-2" onClick={() => input && go(`/cert/${input}`)}>Check</Btn>
      </Card>
      {code && cert === undefined && <p className="text-sm text-white/60">Checking…</p>}
      {code && cert === null && <Card className="border-red-400/40"><p className="font-bold text-red-300">❌ Not found</p><p className="text-sm text-white/70 mt-1">No certificate has this number. Please check the number and try again. If it is correct, the certificate may not be genuine.</p></Card>}
      {cert && (
        <Card className={cert.revoked ? "border-red-400/40" : "border-emerald-400/40"}>
          <p className={`font-bold text-lg ${cert.revoked ? "text-red-300" : "text-emerald-300"}`}>{cert.revoked ? "⚠️ Cancelled by the school" : "✅ Genuine certificate"}</p>
          <div className="mt-3 space-y-2 text-sm">
            <p><span className="text-white/50">Student</span><br /><b className="text-base">{cert.studentName}</b></p>
            <p><span className="text-white/50">Course completed</span><br /><b>{cert.courseName}</b>{cert.grade ? ` · ${cert.grade}` : ""}</p>
            <p><span className="text-white/50">Completed on</span><br /><b>{date(cert.completedAt)}</b></p>
            <p><span className="text-white/50">Issued by</span><br /><b>{cert.schoolName}</b> · {cert.scholarName}</p>
            <p><span className="text-white/50">Certificate number</span><br /><b className="font-mono">{cert.id}</b> · Student ID <b className="font-mono">{cert.studentId}</b></p>
          </div>
          <Btn className="w-full mt-3" onClick={() => setOpen(true)}>View the certificate</Btn>
          <p className="text-[11px] text-white/45 mt-3 leading-relaxed">This confirms that the school named above issued this certificate on Learn Islam. It is a course-completion certificate from that school or scholar, not a government or university degree.</p>
        </Card>
      )}
      {open && cert && <CertViewer cert={cert} onClose={() => setOpen(false)} />}
    </Shell>
  );
}
