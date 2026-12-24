import { guardSend } from "@/lib/safety";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useBackClose } from "@/lib/backButton";
import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { containsHiddenWord } from "@/lib/prefs";
import { notify } from "@/lib/notifications";
import { getCommentFilter, matchesFilter } from "@/lib/commentFilter";

type Comment = { id: string; userId: string; userName: string; text: string; createdAt: any };

import ReportSheet, { type ReportTarget } from "@/components/ReportSheet";

export default function CommentsSheet({
  postId,
  postOwnerId,
  thumb,
  onClose,
}: {
  postId: string;
  postOwnerId?: string;
  thumb?: string;
  onClose: () => void;
}) {
  useBackClose(onClose);
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [rep, setRep] = useState<ReportTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinnedId, setPinnedId] = useState("");
  const [filterWords, setFilterWords] = useState<string[]>([]);
  const isOwner = !!user && postOwnerId === user.uid;

  const load = () =>
    getDocs(query(collection(db, "posts", postId, "comments"), orderBy("createdAt", "asc")))
      .then((s) => setComments(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))))
      .catch((e) => {
        console.error(e);
        setComments([]);
        setError("Could not load comments.");
      });

  useEffect(() => {
    load();
    getDoc(doc(db, "posts", postId)).then((s) => setPinnedId(s.exists() ? String(s.data().pinnedCommentId || "") : "")).catch(() => {});
    if (postOwnerId) getCommentFilter(postOwnerId).then(setFilterWords);
  }, [postId]);

  const togglePin = async (c: Comment) => {
    const next = pinnedId === c.id ? "" : c.id;
    try {
      await updateDoc(doc(db, "posts", postId), { pinnedCommentId: next });
      setPinnedId(next);
    } catch (e) {
      console.error(e);
      setError("Could not pin the comment.");
    }
  };

  const send = async () => {
    if (!user || !text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      guardSend("comment", text, 6, 30000);
      if (!isOwner && matchesFilter(text, filterWords)) throw new Error("You are not allowed to use some of these words on this reel.");
      await addDoc(collection(db, "posts", postId, "comments"), {
        userId: user.uid,
        userName: user.displayName || "Learn Islam User",
        text: text.trim().slice(0, 500),
        createdAt: serverTimestamp(),
      });
      if (postOwnerId) notify(postOwnerId, user.uid, "comment", { postId, thumb, text: text.trim().slice(0, 120), key: String(Date.now()) });
      setText("");
      await load();
    } catch (e: any) {
      console.error(e);
      setError(e?.message?.startsWith("Please") || e?.message?.startsWith("You are") ? e.message : "Could not post your comment.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: Comment) => {
    if (!confirm("Delete this comment?")) return;
    await deleteDoc(doc(db, "posts", postId, "comments", c.id)).catch(() => setError("Could not delete."));
    load();
  };

  const visible = (comments || [])
    .filter((c) => !containsHiddenWord(c.text))
    .filter((c) => isOwner || (user && c.userId === user.uid) || !matchesFilter(c.text, filterWords))
    .sort((a, b) => (a.id === pinnedId ? -1 : b.id === pinnedId ? 1 : 0));
  const hiddenCount = (comments?.length || 0) - visible.length;

  return (
    <div className="fixed inset-0 z-[9990] bg-black/60 flex items-end" onClick={onClose}>
      <div
        className="w-full max-h-[75vh] bg-background text-foreground rounded-t-2xl flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="font-semibold">Comments {comments ? `(${visible.length})` : ""}</p>
          <button onClick={onClose} className="text-2xl leading-none">×</button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2">
          {comments === null && <p className="py-6 text-foreground/60">Loading…</p>}
          {comments && visible.length === 0 && <p className="py-6 text-foreground/60">No comments yet. Be the first.</p>}
          {visible.map((c) => (
            <div key={c.id} className="py-2 flex gap-2">
              <div className="flex-1">
                {c.id === pinnedId && <span className="block text-[11px] text-emerald-500 mb-0.5">📌 Pinned by creator</span>}
                <span className="font-semibold mr-2">{c.userName}<VerifiedBadge uid={c.userId} size={13} /></span>
                <span>{c.text}</span>
              </div>
              {isOwner && (
                <button onClick={() => togglePin(c)} className={pinnedId === c.id ? "text-emerald-500" : "text-foreground/40"} aria-label={pinnedId === c.id ? "Unpin comment" : "Pin comment"}>📌</button>
              )}
              {user && c.userId !== user.uid && (
                <button onClick={() => setRep({ kind: "comment", targetId: `${postId}/${c.id}`, ownerId: c.userId, ownerName: c.userName, preview: c.text })} className="text-foreground/40" aria-label="Report comment">⚑</button>
              )}
              {user && (c.userId === user.uid || postOwnerId === user.uid) && (
                <button onClick={() => remove(c)} className="text-foreground/50" aria-label="Delete comment">🗑</button>
              )}
            </div>
          ))}
          {rep && <ReportSheet target={rep} onClose={() => setRep(null)} />}
          {hiddenCount > 0 && (
            <p className="text-xs text-foreground/50 py-2">{hiddenCount} comment(s) hidden by your Hidden Words.</p>
          )}
        </div>

        {error && <p className="px-4 text-sm text-red-400">{error}</p>}
        {user ? (
          <div className="flex gap-2 p-3 border-t border-border">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Add a comment…"
              maxLength={500}
              className="flex-1 bg-muted rounded-full px-4 py-2 outline-none"
            />
            <button onClick={send} disabled={busy || !text.trim()} className="text-primary font-semibold px-2 disabled:opacity-40">
              Post
            </button>
          </div>
        ) : (
          <p className="p-4 text-center text-foreground/60">Sign in to comment.</p>
        )}
      </div>
    </div>
  );
}
