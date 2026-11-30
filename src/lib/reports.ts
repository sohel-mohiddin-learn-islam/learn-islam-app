import { addDoc, collection, deleteDoc, doc, getDocs } from "firebase/firestore";
import { db, auth } from "./firebase";

export type ReportKind = "reel" | "comment" | "user" | "chat";
export const REPORT_REASONS = [
  "Spam or scam",
  "Nudity or sexual content",
  "Hate, abuse or harassment",
  "Violence or dangerous content",
  "False or disrespectful religious content",
  "Copied or stolen content",
  "Something else",
];

export type Report = { id: string; reporterId: string; kind: ReportKind; targetId: string; ownerId: string; ownerName: string; reason: string; detail: string; preview: string; createdAt: number };

export async function sendReport(r: { kind: ReportKind; targetId: string; ownerId: string; ownerName?: string; reason: string; detail?: string; preview?: string }) {
  const u = auth.currentUser;
  if (!u) throw new Error("Please sign in to report.");
  await addDoc(collection(db, "reports"), {
    reporterId: u.uid, kind: r.kind, targetId: r.targetId, ownerId: r.ownerId, ownerName: r.ownerName || "",
    reason: r.reason, detail: (r.detail || "").slice(0, 300), preview: (r.preview || "").slice(0, 200), createdAt: Date.now(),
  });
}

export const getReports = async (): Promise<Report[]> => {
  const snap = await getDocs(collection(db, "reports"));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as Report)).sort((a, b) => b.createdAt - a.createdAt);
};
export const dismissReport = (id: string) => deleteDoc(doc(db, "reports", id));
export const removeReportedPost = (postId: string) => deleteDoc(doc(db, "posts", postId));
