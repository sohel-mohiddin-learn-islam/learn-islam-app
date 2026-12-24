import { useEffect, useState } from "react";
import { useBackClose } from "@/lib/backButton";
import { getCommentFilter, saveCommentFilter } from "@/lib/commentFilter";

/** Creator's word filter: comments with these words are blocked and hidden on all of their reels. */
export default function CommentSettings({ uid, onClose }: { uid: string; onClose: () => void }) {
  useBackClose(onClose);
  const [words, setWords] = useState<string[]>([]);
  const [w, setW] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { getCommentFilter(uid).then(setWords); }, [uid]);

  const update = async (next: string[]) => {
    setErr("");
    try { setWords(await saveCommentFilter(uid, next)); } catch (e) { console.error(e); setErr("Could not save. Try again."); }
  };
  const add = () => {
    const x = w.trim();
    if (x.length < 2) return;
    setW("");
    update([...words, x]);
  };

  return (
    <div className="fixed inset-0 z-[9990] bg-black/60 flex items-end" onClick={onClose}>
      <div className="w-full max-h-[75vh] overflow-y-auto bg-background text-foreground rounded-t-2xl p-4 font-sans" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <p className="font-semibold">🛡 Comment filter</p>
          <button onClick={onClose} className="text-2xl leading-none">×</button>
        </div>
        <p className="text-sm text-foreground/60 mb-3">Comments with these words cannot be posted on your reels, and they are hidden from others. Works on all your reels.</p>
        <div className="flex gap-2 mb-3">
          <input value={w} onChange={(e) => setW(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} maxLength={30} placeholder="Add a word or phrase" className="flex-1 bg-muted rounded-full px-4 py-2 outline-none" />
          <button onClick={add} className="text-primary font-semibold px-2">Add</button>
        </div>
        {err && <p className="text-sm text-red-400 mb-2">{err}</p>}
        <div className="flex flex-wrap gap-2">
          {words.map((x) => (
            <span key={x} className="bg-muted rounded-full pl-3 pr-1 py-1 text-sm flex items-center gap-1">
              {x}
              <button onClick={() => update(words.filter((y) => y !== x))} className="w-5 h-5 text-foreground/60" aria-label={`Remove ${x}`}>✕</button>
            </span>
          ))}
          {words.length === 0 && <p className="text-sm text-foreground/50">No words yet.</p>}
        </div>
      </div>
    </div>
  );
}
