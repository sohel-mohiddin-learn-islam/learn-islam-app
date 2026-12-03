import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type Question = { id: string; askerId: string; askerName: string; text: string; isPublic: boolean; status: "open" | "answered"; answer?: string; answeredBy?: string; createdAt: number; answeredAt?: number };
const map = (s: any) => s.docs.map((d: any) => ({ id: d.id, ...d.data() })) as Question[];

import { guardSend } from "./safety";
export const askQuestion = (q: Pick<Question, "askerId" | "askerName" | "text" | "isPublic">) => (guardSend("ask", q.text, 3, 60000), addDoc(collection(db, "questions"), { ...q, status: "open", createdAt: Date.now() }));
export async function myQuestions(uid: string) { return map(await getDocs(query(collection(db, "questions"), where("askerId", "==", uid), limit(50)))).sort((a, b) => b.createdAt - a.createdAt); }
export async function publicAnswers() { return map(await getDocs(query(collection(db, "questions"), where("isPublic", "==", true), where("status", "==", "answered"), limit(30)))).sort((a, b) => (b.answeredAt || 0) - (a.answeredAt || 0)); }
export async function openQuestions() { return map(await getDocs(query(collection(db, "questions"), where("status", "==", "open"), limit(50)))).sort((a, b) => a.createdAt - b.createdAt); }
export const answerQuestion = (id: string, answer: string, by: string) => updateDoc(doc(db, "questions", id), { answer, answeredBy: by, status: "answered", answeredAt: Date.now() });
export const deleteQuestion = (id: string) => deleteDoc(doc(db, "questions", id));
void orderBy;
