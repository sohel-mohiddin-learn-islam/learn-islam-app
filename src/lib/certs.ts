import { collection, doc, getDoc, getDocs, limit, query, setDoc, updateDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { pushTo } from "./notifications";
import { schoolId } from "./school";

export const SITE = "https://sohel-mohiddin-learn-islam.github.io/learn-islam-app";
/** A digital certificate of course completion. The document id is the public verification code. */
export type Cert = {
  id: string; studentUid: string; studentName: string; studentId: string; classId: string; courseName: string; schoolName: string;
  scholarUid: string; scholarName: string; completedAt: number; issuedAt: number; grade?: string; revoked?: boolean;
};
export const certUrl = (id: string) => `${SITE}/cert/${id}`;
const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Random, hard-to-guess code such as LIC-7K3QX9TD2M. */
export const newCertCode = () => { const b = new Uint8Array(10); crypto.getRandomValues(b); return "LIC-" + Array.from(b, (x) => A[x % A.length]).join(""); };
export const validCode = (s: string) => /^LIC-[A-Z0-9]{10}$/.test(s);
const map = (d: any) => ({ id: d.id, ...d.data() }) as Cert;

export async function issueCert(i: { studentUid: string; studentName: string; classId: string; courseName: string; schoolName: string; scholarUid: string; scholarName: string; completedAt: number; grade?: string }) {
  const id = newCertCode();
  const c: Omit<Cert, "id"> = {
    studentUid: i.studentUid, studentName: i.studentName.trim().slice(0, 80), studentId: schoolId(i.studentUid), classId: i.classId,
    courseName: i.courseName.trim().slice(0, 120), schoolName: i.schoolName.trim().slice(0, 80), scholarUid: i.scholarUid, scholarName: i.scholarName.trim().slice(0, 80),
    completedAt: i.completedAt, issuedAt: Date.now(), revoked: false, ...(i.grade?.trim() ? { grade: i.grade.trim().slice(0, 30) } : {}),
  };
  await setDoc(doc(db, "certificates", id), c);
  pushTo(i.studentUid, "🎓 Your certificate is ready", `${c.schoolName} gave you a certificate for "${c.courseName}". Open it to download or share.`, "/certificates").catch(() => {});
  return { id, ...c } as Cert;
}
/** Anyone with the code can check a certificate. */
export async function getCert(code: string): Promise<Cert | null> { const s = await getDoc(doc(db, "certificates", code)); return s.exists() ? map(s) : null; }
export async function myCerts(uid: string): Promise<Cert[]> { return (await getDocs(query(collection(db, "certificates"), where("studentUid", "==", uid), limit(100)))).docs.map(map).sort((a, b) => b.issuedAt - a.issuedAt); }
export async function classCerts(classId: string, scholarUid: string): Promise<Cert[]> { return (await getDocs(query(collection(db, "certificates"), where("scholarUid", "==", scholarUid), where("classId", "==", classId), limit(300)))).docs.map(map); }
export const setCertRevoked = (id: string, revoked: boolean) => updateDoc(doc(db, "certificates", id), { revoked });
