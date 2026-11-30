// Everything here is stored on the phone (localStorage).
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const read = <T,>(k: string, fb: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/* ---------- Tasbih totals ---------- */
export const DHIKR = [
  { id: "subhanallah", ar: "سُبْحَانَ اللَّه", en: "SubhanAllah", target: 33 },
  { id: "alhamdulillah", ar: "الْحَمْدُ لِلَّه", en: "Alhamdulillah", target: 33 },
  { id: "allahuakbar", ar: "اللَّهُ أَكْبَر", en: "Allahu Akbar", target: 34 },
  { id: "astaghfirullah", ar: "أَسْتَغْفِرُ اللَّه", en: "Astaghfirullah", target: 100 },
  { id: "la-ilaha", ar: "لَا إِلَٰهَ إِلَّا اللَّه", en: "La ilaha illallah", target: 100 },
  { id: "durood", ar: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّد", en: "Durood Shareef", target: 100 },
];
export type TasbihStore = { counts: Record<string, number>; days: Record<string, number>; lifetime: number; dhikr: string };
export const getTasbih = (): TasbihStore => read("li_tasbih", { counts: {}, days: {}, lifetime: 0, dhikr: "subhanallah" });
export const saveTasbih = (t: TasbihStore) => write("li_tasbih", t);
export const dhikrToday = () => getTasbih().days[dayKey()] || 0;

/* ---------- Daily deeds ---------- */
export type Goal = { id: string; name: string; icon: string; on: boolean; auto?: "dhikr" };
export const DEFAULT_GOALS: Goal[] = [
  { id: "fajr", name: "Fajr prayer", icon: "🌅", on: true },
  { id: "dhuhr", name: "Dhuhr prayer", icon: "☀️", on: true },
  { id: "asr", name: "Asr prayer", icon: "🌤️", on: true },
  { id: "maghrib", name: "Maghrib prayer", icon: "🌇", on: true },
  { id: "isha", name: "Isha prayer", icon: "🌙", on: true },
  { id: "quran", name: "Read the Qur'an", icon: "📖", on: true },
  { id: "dhikr", name: "Dhikr (100 or more)", icon: "📿", on: true, auto: "dhikr" },
  { id: "adhkar", name: "Morning & evening adhkar", icon: "🤲", on: false },
  { id: "charity", name: "Give charity (sadaqah)", icon: "💝", on: false },
  { id: "fast", name: "Fasting", icon: "🍃", on: false },
];
export type HabitStore = { goals: Goal[]; log: Record<string, string[]> };
export const getHabits = (): HabitStore => {
  const h = read<HabitStore>("li_habits", { goals: DEFAULT_GOALS, log: {} });
  // newer default goals appear for old users too
  const ids = new Set(h.goals.map((g) => g.id));
  DEFAULT_GOALS.forEach((g) => { if (!ids.has(g.id)) h.goals.push({ ...g, on: false }); });
  return h;
};
export const saveHabits = (h: HabitStore) => write("li_habits", h);

/** Goals done on a given day (dhikr counts by itself once the tasbih reaches 100). */
export function doneOn(h: HabitStore, key: string): string[] {
  const set = new Set(h.log[key] || []);
  if ((getTasbih().days[key] || 0) >= 100) set.add("dhikr");
  return Array.from(set);
}
/** A day is "kept" when at least 80% of the chosen goals are done. */
export function dayKept(h: HabitStore, key: string): boolean {
  const on = h.goals.filter((g) => g.on);
  if (!on.length) return false;
  const done = doneOn(h, key);
  return on.filter((g) => done.includes(g.id)).length / on.length >= 0.8;
}
export function streaks(h: HabitStore): { current: number; best: number; perfect: number } {
  const d = new Date();
  let current = 0;
  // today may still be in progress: do not break the streak because of it
  if (dayKept(h, dayKey(d))) current++;
  for (let i = 1; i < 4000; i++) {
    const x = new Date(); x.setDate(d.getDate() - i);
    if (dayKept(h, dayKey(x))) current++; else break;
  }
  let best = 0, run = 0, perfect = 0;
  const keys = Object.keys(h.log).concat(Object.keys(getTasbih().days)).sort();
  if (keys.length) {
    const start = new Date(keys[0] + "T00:00:00");
    for (let t = new Date(start); t <= d; t.setDate(t.getDate() + 1)) {
      const k = dayKey(t);
      if (dayKept(h, k)) { run++; best = Math.max(best, run); } else run = 0;
      const on = h.goals.filter((g) => g.on); const done = doneOn(h, k);
      if (on.length && on.every((g) => done.includes(g.id))) perfect++;
    }
  }
  return { current, best: Math.max(best, current), perfect };
}
export const HABIT_BADGES = [
  { id: "s3", icon: "🌱", name: "3-day streak", need: (s: ReturnType<typeof streaks>) => s.best >= 3 },
  { id: "s7", icon: "🔥", name: "7-day streak", need: (s: ReturnType<typeof streaks>) => s.best >= 7 },
  { id: "s30", icon: "🌙", name: "30-day streak", need: (s: ReturnType<typeof streaks>) => s.best >= 30 },
  { id: "s100", icon: "👑", name: "100-day streak", need: (s: ReturnType<typeof streaks>) => s.best >= 100 },
  { id: "p10", icon: "⭐", name: "10 perfect days", need: (s: ReturnType<typeof streaks>) => s.perfect >= 10 },
  { id: "p50", icon: "🏅", name: "50 perfect days", need: (s: ReturnType<typeof streaks>) => s.perfect >= 50 },
];
