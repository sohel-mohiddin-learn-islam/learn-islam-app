/** Every section has a colour that matches what it is for, and its logo shines in that colour. */
export type ThemeName = "gold" | "blood" | "emerald" | "sky" | "indigo" | "violet" | "rose" | "orange" | "amber" | "teal" | "silver" | "lime";

export const ROUTE_THEME: Record<string, ThemeName> = {
  "/istikhara": "gold", "/asmaul-husna": "gold", "/hajj": "gold",
  "/karbala": "blood",
  "/learn": "emerald", "/read-quran": "emerald", "/surahs": "emerald", "/memorize": "emerald", "/khatam": "emerald",
  "/duas": "sky", "/school": "sky", "/exams": "orange", "/exam": "orange", "/books": "violet", "/arabic": "sky", "/ask-scholar": "sky", "/prayer-tracker": "sky",
  "/courses": "indigo", "/ramadan": "indigo", "/islamic-dates": "indigo", "/circles": "indigo", "/scholars": "indigo", "/calendar": "indigo",
  "/flashcards": "violet", "/qaza": "violet", "/dua-requests": "violet", "/invites": "violet",
  "/kid-stories": "rose", "/kids-mode": "rose", "/kids": "rose", "/charity": "rose", "/events": "rose",
  "/samjhao": "amber", "/seerah": "amber", "/hadiths": "amber", "/daily-quiz": "amber",
  "/challenge": "orange", "/adhkar": "orange",
  "/prophets": "teal", "/sahabah": "teal", "/zakat": "teal", "/nearby": "teal",
  "/qibla": "silver", "/names": "silver", "/inheritance": "silver", "/about": "silver",
  "/tasbih": "lime", "/deeds": "lime", "/fasting": "lime",
};
export const CAT_THEME: Record<string, ThemeName> = { Learn: "emerald", Worship: "gold", "Qur'an": "emerald", Community: "rose", Tools: "sky" };

/** Theme for the page the user is on (the first part of the path decides). */
export function themeFor(path: string): ThemeName | null {
  const base = "/" + (path.split("/")[1] || "");
  return ROUTE_THEME[base] || null;
}
/** Small stable delay so the tiles do not all pulse at the same moment. */
export const delayFor = (key: string) => `${((key.length * 7 + key.charCodeAt(key.length - 1)) % 17) * 0.23}s`;
