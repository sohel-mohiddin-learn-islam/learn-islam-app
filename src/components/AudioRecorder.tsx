import { useEffect, useRef, useState } from "react";

/** Records a short voice message (up to 3 minutes) with the phone's microphone. */
export default function AudioRecorder({ onChange, maxSec = 180 }: { onChange: (b: Blob | null) => void; maxSec?: number }) {
  const [state, setState] = useState<"idle" | "rec" | "done">("idle"), [sec, setSec] = useState(0), [url, setUrl] = useState(""), [err, setErr] = useState("");
  const mr = useRef<MediaRecorder | null>(null), chunks = useRef<Blob[]>([]), timer = useRef<any>(null), stream = useRef<MediaStream | null>(null);
  const cleanup = () => { clearInterval(timer.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => () => { cleanup(); try { mr.current?.state === "recording" && mr.current.stop(); } catch { /* */ } }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const start = async () => {
    setErr("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); stream.current = s;
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => (window as any).MediaRecorder?.isTypeSupported?.(t));
      const r = new MediaRecorder(s, type ? { mimeType: type, audioBitsPerSecond: 48000 } : undefined); mr.current = r; chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => { cleanup(); const b = new Blob(chunks.current, { type: r.mimeType || "audio/webm" }); setUrl(URL.createObjectURL(b)); setState("done"); onChange(b); };
      r.start(1000); setState("rec"); setSec(0);
      timer.current = setInterval(() => setSec((n) => { if (n + 1 >= maxSec) { try { r.stop(); } catch { /* */ } } return n + 1; }), 1000);
    } catch { cleanup(); setErr("Could not use the microphone. Please allow microphone access for the app and try again."); }
  };
  const stop = () => { try { mr.current?.stop(); } catch { /* */ } };
  const redo = () => { setUrl(""); setState("idle"); setSec(0); onChange(null); };
  const mm = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  return (
    <div className="rounded-2xl bg-white/5 p-3">
      {state === "idle" && <button type="button" onClick={start} className="w-full rounded-2xl bg-red-500 text-white font-bold py-3">🎙️ Start recording</button>}
      {state === "rec" && <div className="text-center"><p className="text-red-300 font-bold animate-pulse">● Recording {mm(sec)} / {mm(maxSec)}</p><button type="button" onClick={stop} className="mt-2 w-full rounded-2xl bg-white text-black font-bold py-3">⏹ Stop</button></div>}
      {state === "done" && <div><audio controls src={url} className="w-full" /><button type="button" onClick={redo} className="mt-2 text-sm underline text-white/70">Record again</button></div>}
      {err && <p className="text-xs text-amber-300 mt-2">{err}</p>}
    </div>
  );
}
