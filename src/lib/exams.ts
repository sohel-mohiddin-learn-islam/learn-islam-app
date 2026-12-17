import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where, increment } from "firebase/firestore";
import { db } from "./firebase";
import { authedPost } from "./ads";

/* ---------- Digital exams ---------- */
export type Exam = { id: string; title: string; desc: string; teacherId: string; teacherName: string; classId?: string; startAt: number; endAt: number; mins: number; passPct: number; status: "draft" | "published"; qCount: number; createdAt: number; resultsLive?: boolean; totalMarks?: number };
/** mcq = pick an option (1 mark); text = the student types the answer (1, 3 or 10 marks, marked by the scholar). */
export type Question = { id: string; order: number; q: string; o: string[]; kind?: "mcq" | "text"; marks?: number };
export const TEXT_MARKS = [1, 3, 10] as const;
export const maxChars = (marks: number) => (marks >= 10 ? 4000 : marks >= 3 ? 1500 : 400);
export const isText = (q: { kind?: string }) => q.kind === "text";
export type Attempt = { uid: string; name: string; startedAt: number; violations: number; exited?: boolean };
export type Result = { id: string; uid: string; name: string; score: number; total: number; percent: number; passed: boolean; submittedAt: number; violations: number; exited?: boolean; auto?: boolean; late?: boolean; mcqScore?: number; written?: Record<string, string>; grades?: Record<string, number>; pending?: boolean; comment?: string; paste?: number; bulk?: number; mcqAns?: Record<string, number>; mcqRight?: Record<string, number> };

const mapD = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() }));
export const listExams = async () => (mapD(await getDocs(query(collection(db, "exams"), where("status", "==", "published"), limit(100)))) as Exam[]).sort((a, b) => b.startAt - a.startAt);
export const teacherExams = async (uid: string) => (mapD(await getDocs(query(collection(db, "exams"), where("teacherId", "==", uid), limit(100)))) as Exam[]).sort((a, b) => b.createdAt - a.createdAt);
export async function getExam(id: string): Promise<Exam | null> { const d = await getDoc(doc(db, "exams", id)); return d.exists() ? ({ id: d.id, ...d.data() } as Exam) : null; }
export const createExam = (e: Omit<Exam, "id" | "createdAt" | "qCount" | "status">) => { const data: any = { ...e, status: "draft", qCount: 0, createdAt: Date.now() }; Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]); return addDoc(collection(db, "exams"), data); };
export const classExams = async (cid: string) => (mapD(await getDocs(query(collection(db, "exams"), where("classId", "==", cid), where("status", "==", "published"), limit(50)))) as Exam[]).sort((a, b) => b.startAt - a.startAt);
/** Link an exam to a class (only that class's enrolled students can write it) or open it to everyone. */
export const setExamClass = (id: string, classId: string | null) => updateDoc(doc(db, "exams", id), { classId: classId ? classId : deleteField() });
export const deleteExam = (id: string) => deleteDoc(doc(db, "exams", id));
export const setExamStatus = (id: string, status: "draft" | "published") => updateDoc(doc(db, "exams", id), { status });

/** The teacher sees questions together with the right answers (the answers live in a separate private document). */
export async function loadForEdit(id: string): Promise<{ q: Question; a: number; m: string }[]> {
  const [qs, keys] = await Promise.all([getDocs(query(collection(db, "exams", id, "questions"), limit(200))), getDoc(doc(db, "exams", id, "private", "keys"))]);
  const kd = (keys.exists() ? keys.data() : {}) as any, a = kd.a || {}, m = kd.m || {};
  return qs.docs.map((d) => ({ q: { id: d.id, ...d.data() } as Question, a: a[d.id] ?? 0, m: m[d.id] || "" })).sort((x, y) => x.q.order - y.q.order);
}
export async function saveQuestions(id: string, items: { id?: string; q: string; o: string[]; a: number; kind?: "mcq" | "text"; marks?: number; model?: string }[], oldIds: string[]) {
  const keep = new Set<string>(); const answers: Record<string, number> = {}, models: Record<string, string> = {}; let total = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], txt = it.kind === "text", marks = txt ? (it.marks || 1) : 1; total += marks;
    const data = { order: i + 1, q: it.q.trim(), o: txt ? [] : it.o.map((x) => x.trim()), kind: txt ? "text" : "mcq", marks };
    let qid = it.id;
    if (qid) await setDoc(doc(db, "exams", id, "questions", qid), data); else qid = (await addDoc(collection(db, "exams", id, "questions"), data)).id;
    keep.add(qid); if (txt) { if (it.model?.trim()) models[qid] = it.model.trim().slice(0, 2000); } else answers[qid] = it.a;
  }
  for (const o of oldIds) if (!keep.has(o)) await deleteDoc(doc(db, "exams", id, "questions", o)).catch(() => {});
  await setDoc(doc(db, "exams", id, "private", "keys"), { a: answers, m: models });
  await updateDoc(doc(db, "exams", id), { qCount: items.length, totalMarks: total });
}

/* ---------- taking an exam ---------- */
export async function getAttempt(id: string, uid: string): Promise<Attempt | null> { try { const d = await getDoc(doc(db, "exams", id, "attempts", uid)); if (!d.exists()) return null; const x: any = d.data(); return { ...x, startedAt: x.startedAt?.toMillis ? x.startedAt.toMillis() : Date.now() }; } catch { return null; } }
/** Starts the exam. The start time is written by the server clock, so the timer cannot be cheated by changing the phone's time. */
export async function startAttempt(id: string, u: { uid: string; displayName?: string | null }): Promise<Attempt> {
  const ref = doc(db, "exams", id, "attempts", u.uid);
  await setDoc(ref, { uid: u.uid, name: u.displayName || "Student", startedAt: serverTimestamp(), violations: 0 });
  return (await getAttempt(id, u.uid))!;
}
export const addViolation = (id: string, uid: string) => updateDoc(doc(db, "exams", id, "attempts", uid), { violations: increment(1) });
export const markExited = (id: string, uid: string) => updateDoc(doc(db, "exams", id, "attempts", uid), { exited: true }).catch(() => {});
export async function getQuestions(id: string): Promise<Question[]> { return (mapD(await getDocs(query(collection(db, "exams", id, "questions"), limit(200)))) as Question[]).sort((a, b) => a.order - b.order); }
export const submitExam = (id: string, answers: Record<string, number>, flags: { exited?: boolean; auto?: boolean }) => authedPost("/exam/submit", { examId: id, answers, ...flags }) as Promise<{ ok: boolean; already?: boolean }>;
/** Version with typed answers. `sig` counts paste attempts and big sudden insertions, so the scholar can see suspicious typing. */
export const submitExam2 = (id: string, mcq: Record<string, number>, text: Record<string, string>, flags: { exited?: boolean; auto?: boolean; paste?: number; bulk?: number }) => authedPost("/exam/submit2", { examId: id, mcq, text, ...flags }) as Promise<{ ok: boolean; already?: boolean }>;
/** The scholar marks the typed answers. Marks per question are limited to that question's marks. */
export async function gradeResult(examId: string, r: Result, qs: Question[], grades: Record<string, number>, comment: string, total: number, passPct: number) {
  // every question is marked by the scholar (MCQs start from the automatic mark). Old results without per-question MCQ data keep the automatic MCQ score.
  const clean: Record<string, number> = {}; let w = 0; const detail = !!r.mcqRight;
  qs.filter((q) => isText(q) || detail).forEach((q) => { const g = Math.min(q.marks || 1, Math.max(0, Math.round((grades[q.id] || 0) * 2) / 2)); clean[q.id] = g; w += g; });
  const score = (detail ? 0 : r.mcqScore || 0) + w, percent = total ? Math.round((score / total) * 100) : 0;
  await updateDoc(doc(db, "exams", examId, "results", r.uid), { grades: clean, comment: comment.trim().slice(0, 500), score, percent, passed: percent >= passPct, pending: false, gradedAt: Date.now() });
}
export async function getResult(id: string, uid: string): Promise<Result | null> { try { const d = await getDoc(doc(db, "exams", id, "results", uid)); return d.exists() ? ({ id: d.id, ...d.data() } as Result) : null; } catch { return null; } }
export const examResults = async (id: string) => (mapD(await getDocs(query(collection(db, "exams", id, "results"), limit(500)))) as Result[]).sort((a, b) => b.percent - a.percent);

/** Same shuffle for the same student: questions and options are mixed so neighbours see a different paper. */
export function seeded(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }; }
export function shuffleFor<T>(arr: T[], seed: string): T[] { const r = seeded(seed), a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Results stay hidden from students until the scholar (or admin) makes them live. */
export const setResultsLive = (id: string, live: boolean) => updateDoc(doc(db, "exams", id), { resultsLive: live, ...(live ? { resultsAt: Date.now() } : {}) });
