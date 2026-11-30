/** Hijri dates from the phone's own calendar data (Umm al-Qura). Local moon sighting can differ by a day. */
const fmt = (() => { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }); } catch { return null; } })();
export function hijriOf(d: Date): { d: number; m: number; y: number } | null {
  if (!fmt) return null;
  const p = fmt.formatToParts(d); const g = (t: string) => parseInt(p.find((x) => x.type === t)?.value || "0");
  const y = g("relatedYear") || g("year");
  return { d: g("day"), m: g("month"), y };
}
export const HIJRI_MONTHS = ["Muharram", "Safar", "Rabi' al-awwal", "Rabi' al-thani", "Jumada al-awwal", "Jumada al-thani", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhul Qa'dah", "Dhul Hijjah"];
export type Occasion = { id: string; name: string; m: number; d: number; note: string; icon: string };
export const OCCASIONS: Occasion[] = [
  { id: "newyear", name: "Islamic New Year", m: 1, d: 1, note: "1 Muharram", icon: "🌙" },
  { id: "ashura", name: "Day of Ashura", m: 1, d: 10, note: "Fast on the 10th, and the 9th or 11th", icon: "🤲" },
  { id: "ramadan", name: "First of Ramadan", m: 9, d: 1, note: "The month of fasting begins", icon: "🌙" },
  { id: "eidfitr", name: "Eid al-Fitr", m: 10, d: 1, note: "1 Shawwal", icon: "🎉" },
  { id: "arafah", name: "Day of Arafah", m: 12, d: 9, note: "Fasting expiates two years of sins (for those not on Hajj)", icon: "⛰️" },
  { id: "eidadha", name: "Eid al-Adha", m: 12, d: 10, note: "10 Dhul Hijjah", icon: "🐑" },
];
/** White Days: 13, 14, 15 of every month (recommended fasts). */
export function nextOccurrence(m: number, d: number, from = new Date()): Date | null {
  for (let i = 0; i < 400; i++) { const x = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i); const h = hijriOf(x); if (!h) return null; if (h.m === m && h.d === d) return x; }
  return null;
}
export function nextWhiteDays(from = new Date()): Date | null {
  for (let i = 0; i < 40; i++) { const x = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i); const h = hijriOf(x); if (h && h.d === 13) return x; }
  return null;
}
export const daysUntil = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime()) / 86400000);
