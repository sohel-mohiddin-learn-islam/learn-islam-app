import { useMemo, useState } from "react";
import Shell, { Btn, Card, Hero } from "@/components/Shell";
import { asmaulHusna } from "@/data/asmaulHusna";
import { dayKey } from "@/lib/habits";
import { useLocal } from "@/lib/local";

type Q = { q: string; o: string[]; a: number };
const BANK: Q[] = [
  { q: "How many pillars of Islam are there?", o: ["3", "5", "6", "7"], a: 1 },
  { q: "How many pillars of Iman (faith) are there?", o: ["4", "5", "6", "7"], a: 2 },
  { q: "Which is the first surah of the Qur'an?", o: ["Al-Baqarah", "Al-Fatihah", "Al-Ikhlas", "An-Nas"], a: 1 },
  { q: "Which surah is the longest in the Qur'an?", o: ["Al-Baqarah", "Al-Imran", "An-Nisa", "Al-Kahf"], a: 0 },
  { q: "How many surahs are in the Qur'an?", o: ["99", "110", "114", "120"], a: 2 },
  { q: "In which month do Muslims fast?", o: ["Rajab", "Sha'ban", "Ramadan", "Muharram"], a: 2 },
  { q: "Which angel brought the revelation to the Prophet ﷺ?", o: ["Mika'il", "Jibril", "Israfil", "Azrael"], a: 1 },
  { q: "In which city was the Prophet Muhammad ﷺ born?", o: ["Madinah", "Makkah", "Taif", "Jerusalem"], a: 1 },
  { q: "How many daily obligatory prayers are there?", o: ["3", "4", "5", "6"], a: 2 },
  { q: "Which prophet built the Ka'bah with his son Isma'il?", o: ["Nuh", "Ibrahim", "Musa", "Isa"], a: 1 },
  { q: "Which prophet was swallowed by a whale?", o: ["Yunus", "Yusuf", "Ayyub", "Harun"], a: 0 },
  { q: "Which prophet was given the Zabur (Psalms)?", o: ["Musa", "Dawud", "Isa", "Sulayman"], a: 1 },
  { q: "Which prophet was given the Torah (Tawrah)?", o: ["Musa", "Dawud", "Isa", "Ibrahim"], a: 0 },
  { q: "Which prophet was given the Injil (Gospel)?", o: ["Musa", "Dawud", "Isa", "Yahya"], a: 2 },
  { q: "Who was the first Caliph of Islam?", o: ["Umar", "Uthman", "Abu Bakr", "Ali"], a: 2 },
  { q: "What is the night journey of the Prophet ﷺ called?", o: ["Hijrah", "Isra and Mi'raj", "Badr", "Hajj"], a: 1 },
  { q: "The Hijrah was the migration from Makkah to where?", o: ["Taif", "Madinah", "Jerusalem", "Damascus"], a: 1 },
  { q: "Which battle was the first major battle of Islam?", o: ["Uhud", "Badr", "Khandaq", "Hunayn"], a: 1 },
  { q: "What is the Qur'an's last surah?", o: ["Al-Falaq", "Al-Ikhlas", "An-Nas", "Al-Kawthar"], a: 2 },
  { q: "What is the shortest surah of the Qur'an?", o: ["Al-Ikhlas", "Al-Kawthar", "An-Nasr", "Al-Asr"], a: 1 },
  { q: "Which surah is read on Fridays as a sunnah?", o: ["Al-Kahf", "Yasin", "Al-Mulk", "Ar-Rahman"], a: 0 },
  { q: "What is Zakat?", o: ["Pilgrimage", "Obligatory charity", "Fasting", "Prayer"], a: 1 },
  { q: "What is the direction Muslims face in prayer called?", o: ["Mihrab", "Qibla", "Minbar", "Sutra"], a: 1 },
  { q: "What is the call to prayer called?", o: ["Iqamah", "Adhan", "Khutbah", "Takbir"], a: 1 },
  { q: "Which night is better than a thousand months?", o: ["Laylatul Qadr", "Laylatul Bara'ah", "Laylatul Isra", "Night of Arafah"], a: 0 },
  { q: "Who was the mother of the Prophet Isa (Jesus)?", o: ["Hajar", "Maryam", "Asiya", "Khadijah"], a: 1 },
  { q: "What is the name of the Prophet's ﷺ first wife?", o: ["Aisha", "Hafsa", "Khadijah", "Zaynab"], a: 2 },
  { q: "On which day is the congregational Jumu'ah prayer?", o: ["Thursday", "Friday", "Saturday", "Sunday"], a: 1 },
  { q: "What do we say before eating?", o: ["Bismillah", "Alhamdulillah", "SubhanAllah", "Allahu Akbar"], a: 0 },
  { q: "Which is the largest of the five daily prayers in rak'ahs (fard)?", o: ["Fajr", "Dhuhr, Asr and Isha (4 each)", "Maghrib", "Witr"], a: 1 },
  { q: "Which prophet is known as Khalilullah (friend of Allah)?", o: ["Musa", "Ibrahim", "Nuh", "Yusuf"], a: 1 },
  { q: "Which prophet could speak with Allah and is called Kalimullah?", o: ["Musa", "Isa", "Ibrahim", "Adam"], a: 0 },
];
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function todays(): Q[] {
  const key = dayKey(); let seed = 0; for (const c of key) seed = seed * 31 + c.charCodeAt(0);
  const r = mulberry(seed);
  const shuffle = <T,>(x: T[]) => x.map((v) => [r(), v] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const general = shuffle(BANK).slice(0, 3);
  const names = shuffle(asmaulHusna).slice(0, 2).map((n) => { const wrong = shuffle(asmaulHusna.filter((x) => x.number !== n.number)).slice(0, 3).map((x) => x.meaning); const opts = shuffle([n.meaning, ...wrong]); return { q: `What does the name "${n.transliteration}" mean?`, o: opts, a: opts.indexOf(n.meaning) }; });
  return [...general, ...names];
}
type S = { last: string; streak: number; best: number; total: number; points: number };

/** Five questions a day, the same for everyone, with a streak. */
export default function DailyQuiz() {
  const qs = useMemo(todays, []);
  const [s, setS] = useLocal<S>("li_dailyquiz", { last: "", streak: 0, best: 0, total: 0, points: 0 });
  const today = dayKey();
  const [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), [ok, setOk] = useState(0), [fin, setFin] = useState(false);
  const doneToday = s.last === today && !fin;
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const finish = (score: number) => { const streak = s.last === yesterday ? s.streak + 1 : 1; setS({ last: today, streak, best: Math.max(s.best, streak), total: s.total + 1, points: s.points + score * 10 }); setFin(true); };
  const next = () => { if (pick === null) return; const score = ok + (pick === qs[i].a ? 1 : 0); setOk(score); if (i === qs.length - 1) finish(score); else { setI(i + 1); setPick(null); } };
  return (
    <Shell title="Daily quiz">
      <Hero><div className="flex items-center gap-4"><div className="flex-1"><p className="text-2xl font-bold">🔥 {s.streak} day streak</p><p className="text-sm text-white/70">Best {s.best} · {s.points} points · {s.total} quizzes</p></div></div></Hero>
      {doneToday ? <Card className="text-center"><p className="text-4xl">✅</p><p className="font-bold mt-1">You finished today's quiz</p><p className="text-sm text-white/60">Come back tomorrow to keep your streak.</p></Card>
        : fin ? <Card className="text-center"><p className="text-4xl">🎉</p><p className="text-xl font-bold mt-1">{ok} of {qs.length} correct</p><p className="text-sm text-white/60">+{ok * 10} points. See you tomorrow, in shaa Allah.</p></Card>
        : <Card><p className="text-xs text-white/55 mb-1">Question {i + 1} of {qs.length}</p><p className="text-lg font-semibold mb-3">{qs[i].q}</p>
          <div className="space-y-2">{qs[i].o.map((o, k) => <button key={k} onClick={() => pick === null && setPick(k)} className={`w-full text-left rounded-xl px-4 py-3 border ${pick === null ? "bg-white/10 border-white/10" : k === qs[i].a ? "bg-emerald-400 text-black border-emerald-400" : k === pick ? "bg-red-400/70 border-red-400" : "bg-white/5 border-white/10"}`}>{o}</button>)}</div>
          {pick !== null && <Btn onClick={next} className="w-full mt-3">{i === qs.length - 1 ? "Finish" : "Next"}</Btn>}</Card>}
    </Shell>
  );
}
