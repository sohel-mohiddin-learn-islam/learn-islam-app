import { CAT_THEME, ROUTE_THEME } from "@/lib/theme";
import { useState, useEffect } from "react";
import { ShoppingBag, School as SchoolIcon, FileText, Library, BookOpen, BookText, Heart, Scroll, Hand, Star, Users, Calendar, Compass, Hash, MessageCircle, Flame, Info, ListChecks, Brain, Trophy, Calculator, BookMarked, Moon, CalendarClock, RotateCcw, Languages, Lightbulb, Baby, MessageSquareQuote, MapPin, HandHeart, UsersRound, CheckCheck, Sprout, Sunrise, Landmark, Tags, Scale, CalendarDays, GraduationCap, Gift } from "lucide-react";
import { Link } from "wouter";
import { tr, useUi } from "@/lib/i18n";
import { registerPlugin } from "@capacitor/core";
import NextPrayerCard, { ADHAN_CHOICES, getAdhan, type Upcoming } from "@/components/NextPrayerCard";
import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";
import StoriesBar from "@/components/StoriesBar";
import NotificationBell from "@/components/NotificationBell";
import { LocalNotifications } from '@capacitor/local-notifications';
import { HadithCard, VerseCard } from "@/components/DailyCards";
import { usePrefs } from "@/lib/prefs";
import { setJumuahReminder, setRamadanReminders, setAyahReminders } from "@/lib/reminders";

const features = [
  { href: "/learn", icon: GraduationCap, label: "Learn Islam Path", color: "bg-emerald-700", cat: "Learn" },
  { href: "/samjhao", icon: Lightbulb, label: "Simple Answers", color: "bg-emerald-800", cat: "Learn" },
  { href: "/read-quran", icon: BookText, label: "Read the Qur'an", color: "bg-emerald-700", cat: "Qur'an" },
  { href: "/courses", icon: GraduationCap, label: "Scholar Courses", color: "bg-emerald-700", cat: "Learn" },
  { href: "/seerah", icon: CalendarClock, label: "Seerah Timeline", color: "bg-emerald-800", cat: "Learn" },
  { href: "/kid-stories", icon: Baby, label: "Kids Stories", color: "bg-emerald-700", cat: "Learn" },
  { href: "/istikhara", icon: HandHeart, label: "Istikhara", color: "bg-emerald-700", cat: "Worship" },
  { href: "/flashcards", icon: Brain, label: "Flashcards", color: "bg-emerald-800", cat: "Learn" },
  { href: "/prophets", icon: BookOpen, label: "Prophet Stories", color: "bg-emerald-800", cat: "Learn" },
  { href: "/surahs", icon: BookText, label: "Qur'an", color: "bg-emerald-700", cat: "Qur'an" },
  { href: "/hadiths", icon: Scroll, label: "Hadith", color: "bg-emerald-800", cat: "Learn" },
  { href: "/duas", icon: Hand, label: "Duas", color: "bg-emerald-700", cat: "Worship" },
  { href: "/qibla", icon: Compass, label: "Qibla", color: "bg-emerald-800", cat: "Worship" },
  { href: "/tasbih", icon: Hash, label: "Tasbih", color: "bg-emerald-700", cat: "Worship" },
  { href: "/challenge", icon: Trophy, label: "Weekly Challenge", color: "bg-emerald-700", cat: "Community" },
  { href: "/memorize", icon: Brain, label: "Memorise Qur'an", color: "bg-emerald-800", cat: "Qur'an" },
  { href: "/deeds", icon: ListChecks, label: "Daily Deeds", color: "bg-emerald-700", cat: "Worship" },
  { href: "/zakat", icon: Calculator, label: "Zakat Calculator", color: "bg-emerald-700", cat: "Tools" },
  { href: "/khatam", icon: BookMarked, label: "Qur'an Plan", color: "bg-emerald-800", cat: "Qur'an" },
  { href: "/ramadan", icon: Moon, label: "Ramadan Planner", color: "bg-emerald-700", cat: "Worship" },
  { href: "/qaza", icon: RotateCcw, label: "Qaza Tracker", color: "bg-emerald-800", cat: "Worship" },
  { href: "/islamic-dates", icon: CalendarClock, label: "Islamic Dates", color: "bg-emerald-700", cat: "Tools" },
  { href: "/arabic", icon: Languages, label: "Arabic Letters", color: "bg-emerald-800", cat: "Learn" },
  { href: "/daily-quiz", icon: Lightbulb, label: "Daily Quiz", color: "bg-emerald-700", cat: "Learn" },
  { href: "/ask-scholar", icon: MessageSquareQuote, label: "Ask a Scholar", color: "bg-emerald-800", cat: "Community" },
  { href: "/kids-mode", icon: Baby, label: "Kids Mode", color: "bg-emerald-700", cat: "Learn" },
  { href: "/nearby", icon: MapPin, label: "Masjids & Halal Food", color: "bg-emerald-800", cat: "Tools" },
  { href: "/dua-requests", icon: Hand, label: "Dua Requests", color: "bg-emerald-700", cat: "Community" },
  { href: "/circles", icon: UsersRound, label: "Study Circles", color: "bg-emerald-800", cat: "Community" },
  { href: "/charity", icon: HandHeart, label: "Charity", color: "bg-emerald-700", cat: "Community" },
  { href: "/prayer-tracker", icon: CheckCheck, label: "Prayer Tracker", color: "bg-emerald-700", cat: "Worship" },
  { href: "/fasting", icon: Sprout, label: "Sunnah Fasting", color: "bg-emerald-800", cat: "Worship" },
  { href: "/adhkar", icon: Sunrise, label: "Daily Adhkar", color: "bg-emerald-700", cat: "Worship" },
  { href: "/hajj", icon: Landmark, label: "Hajj & Umrah", color: "bg-emerald-800", cat: "Learn" },
  { href: "/names", icon: Tags, label: "Islamic Names", color: "bg-emerald-700", cat: "Tools" },
  { href: "/inheritance", icon: Scale, label: "Inheritance", color: "bg-emerald-800", cat: "Tools" },
  { href: "/exams", icon: FileText, label: "Digital Exams", color: "bg-emerald-700", cat: "Learn" },
  { href: "/shop", icon: ShoppingBag, label: "Shop", color: "bg-emerald-700", cat: "Community" },
  { href: "/books", icon: Library, label: "Digital Books", color: "bg-emerald-800", cat: "Learn" },
  { href: "/school", icon: SchoolIcon, label: "Islamic School", color: "bg-emerald-800", cat: "Learn" },
  { href: "/events", icon: CalendarDays, label: "Events & Live", color: "bg-emerald-700", cat: "Community" },
  { href: "/scholars", icon: GraduationCap, label: "Our Scholars", color: "bg-emerald-800", cat: "Community" },
  { href: "/invites", icon: Gift, label: "Invite Friends", color: "bg-emerald-700", cat: "Community" },
  { href: "/calendar", icon: Calendar, label: "Calendar", color: "bg-emerald-800", cat: "Tools" },
  { href: "/asmaul-husna", icon: Star, label: "99 Names", color: "bg-emerald-700", cat: "Learn" },
  { href: "/karbala", icon: Flame, label: "Karbala", color: "bg-emerald-800", cat: "Learn" },
  { href: "/sahabah", icon: Users, label: "Sahabah", color: "bg-emerald-700", cat: "Learn" },
  { href: "/kids", icon: Heart, label: "Kids Zone", color: "bg-emerald-800", cat: "Learn" },
  { href: "/about", icon: Info, label: "About", color: "bg-emerald-700", cat: "Tools" },
];

export const FEATURE_CATS = ["Worship", "Qur'an", "Learn", "Community", "Tools"];

const hijriMonths = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"];

function getHijriDate() {
  const now = new Date();
  const day = now.getDate();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  let jd = Math.floor((1461 * (year + 4800 + Math.floor((month - 14) / 12))) / 4) +
    Math.floor((367 * (month - 2 - 12 * Math.floor((month - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((year + 4900 + Math.floor((month - 14) / 12)) / 100)) / 4) +
    day - 32075;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;

  return { day: hDay, month: hijriMonths[hMonth - 1], year: hYear };
}

function calcPrayerTimes(lat: number, lng: number, date: Date, offsets: number[] = [0, 0, 0, 0, 0]) {
  const coordinates = new Coordinates(lat, lng);
  const params = CalculationMethod.MuslimWorldLeague();
  const prayerTimes = new PrayerTimes(coordinates, date, params);

  const formatTime = (d: Date, offsetMinutes: number) => {
    const adjusted = new Date(d.getTime() + offsetMinutes * 60000);
    let hours = adjusted.getHours();
    const minutes = adjusted.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return `${hours}:${minutes.toString().padStart(2, "0")} ${ampm}`;
  };

  return {
    display: [
      formatTime(prayerTimes.fajr, offsets[0]),
      formatTime(prayerTimes.dhuhr, offsets[1]),
      formatTime(prayerTimes.asr, offsets[2]),
      formatTime(prayerTimes.maghrib, offsets[3]),
      formatTime(prayerTimes.isha, offsets[4]),
    ],
    raw: [
      new Date(prayerTimes.fajr.getTime() + offsets[0] * 60000),
      new Date(prayerTimes.dhuhr.getTime() + offsets[1] * 60000),
      new Date(prayerTimes.asr.getTime() + offsets[2] * 60000),
      new Date(prayerTimes.maghrib.getTime() + offsets[3] * 60000),
      new Date(prayerTimes.isha.getTime() + offsets[4] * 60000),
    ],
  };
}

async function scheduleNativeNotifications(days: Date[][], prayerNames: string[], adhanId = "azan") {
  const choice = ADHAN_CHOICES.find((c) => c.id === adhanId) || ADHAN_CHOICES[0];
  // ids: day * 10 + prayer number (1..5); cancel the whole window first so changed offsets/locations replace old alerts
  await LocalNotifications.cancel({ notifications: Array.from({ length: 70 }, (_, k) => ({ id: Math.floor(k / 5) * 10 + (k % 5) + 1 })) });

  await LocalNotifications.createChannel({
    id: choice.ch,
    name: 'Prayer Notifications · ' + choice.label,
    ...(choice.sound ? { sound: choice.sound } : {}),
    importance: adhanId === 'silent' ? 2 : 5,
    visibility: 1,
  });

  const notifications = days.flatMap((rawTimes, d) =>
    rawTimes.map((time, i) => {
      const reminderTime = new Date(time.getTime() - 5 * 60000);
      if (reminderTime.getTime() <= Date.now()) return null;
      return {
        id: d * 10 + i + 1,
        title: 'Prayer Reminder',
        body: `${prayerNames[i]} prayer in 5 minutes!`,
        schedule: { at: reminderTime, allowWhileIdle: true },
        smallIcon: 'ic_stat_icon',
        channelId: choice.ch,
      };
    })
  ).filter((n): n is NonNullable<typeof n> => n !== null);

  if (notifications.length > 0) {
    await LocalNotifications.schedule({ notifications });
  }
}

export default function HomePage() {
  const ui = useUi();
  const [q, setQ] = useState('');
  const [editFav, setEditFav] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('li_fav') || '[]'); } catch { return []; } });
  const toggleFav = (h: string) => setFavs((f) => { const n = f.includes(h) ? f.filter((x) => x !== h) : [...f, h]; try { localStorage.setItem('li_fav', JSON.stringify(n)); } catch { /* ignore */ } return n; });
  const [adhan, setAdhanState] = useState(getAdhan());
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
  const setAdhan = (id: string) => { setAdhanState(id); try { localStorage.setItem("li_adhan", id); } catch { /* ignore */ } };
  const [currentPrayer, setCurrentPrayer] = useState(0);
  const [prayerTimes, setPrayerTimes] = useState(['5:00 AM', '12:30 PM', '3:45 PM', '6:30 PM', '8:00 PM']);
  const [rawPrayerTimes, setRawPrayerTimes] = useState<Date[]>([]);
  const [notifPermission, setNotifPermission] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [coords, setCoords] = useState<{ lat: number, lng: number } | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<number | null>(null);

  const [offsets, setOffsets] = useState<number[]>(() => {
    const saved = localStorage.getItem('prayerTimeOffsets');
    return saved ? JSON.parse(saved) : [0, 0, 0, 0, 0];
  });

  const adjustOffset = (delta: number) => {
    if (selectedPrayer === null) return;
    const newOffsets = [...offsets];
    newOffsets[selectedPrayer] += delta;
    setOffsets(newOffsets);
    localStorage.setItem('prayerTimeOffsets', JSON.stringify(newOffsets));
  };

  const prefs = usePrefs();
  const hijri = getHijriDate();
  const isFriday = new Date().getDay() === 5;
  const inRamadan = hijri.month === "Ramadan";
  const ramadanOn = prefs.ramadan || inRamadan;
  const fajrAt = rawPrayerTimes[0];
  const maghribAt = rawPrayerTimes[3];
  const nextOf = (t?: Date) => {
    if (!t) return "";
    const d = new Date(t.getTime());
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    const mins = Math.max(0, Math.round((d.getTime() - Date.now()) / 60000));
    return `in ${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  useEffect(() => {
    if (notifPermission !== "granted") return;
    setJumuahReminder(prefs.jumuah);
  }, [notifPermission, prefs.jumuah]);

  useEffect(() => {
    if (notifPermission !== "granted" || !fajrAt || !maghribAt) return;
    const f = new Date(fajrAt.getTime());
    if (f.getTime() - 40 * 60000 < Date.now()) f.setDate(f.getDate() + 1);
    const m = new Date(maghribAt.getTime());
    if (m.getTime() < Date.now()) m.setDate(m.getDate() + 1);
    setRamadanReminders(ramadanOn, f, m);
  }, [notifPermission, ramadanOn, rawPrayerTimes]);
  const today = new Date();
  const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  useEffect(() => {
    LocalNotifications.checkPermissions().then(res => {
      if (res.display === 'granted') setNotifPermission('granted');
      else if (res.display === 'denied') setNotifPermission('denied');
    }).catch(() => {});

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        const { display, raw } = calcPrayerTimes(pos.coords.latitude, pos.coords.longitude, new Date(), offsets);
        setPrayerTimes(display);
        setRawPrayerTimes(raw);

        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        display.forEach((t, i) => {
          const [timePart, ampm] = t.split(' ');
          const [h, m] = timePart.split(':').map(Number);
          let hours = h;
          if (ampm === 'PM' && h !== 12) hours += 12;
          if (ampm === 'AM' && h === 12) hours = 0;
          if (hours * 60 + m <= nowMin) setCurrentPrayer(i);
        });
      },
      () => {}
    );
  }, []);

  useEffect(() => {
    if (!coords) return;
    const { display, raw } = calcPrayerTimes(coords.lat, coords.lng, new Date(), offsets);
    setPrayerTimes(display);
    setRawPrayerTimes(raw);

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    display.forEach((t, i) => {
      const [timePart, ampm] = t.split(' ');
      const [h, m] = timePart.split(':').map(Number);
      let hours = h;
      if (ampm === 'PM' && h !== 12) hours += 12;
      if (ampm === 'AM' && h === 12) hours = 0;
      if (hours * 60 + m <= nowMin) setCurrentPrayer(i);
    });
  }, [offsets, coords]);

  useEffect(() => {
    if (notifPermission === 'granted' && rawPrayerTimes.length > 0 && coords) {
      // today plus the next 6 days, so reminders keep coming even if the app isn't opened for a week
      const days = Array.from({ length: 7 }, (_, d) => {
        const date = new Date();
        date.setDate(date.getDate() + d);
        return d === 0 ? rawPrayerTimes : calcPrayerTimes(coords.lat, coords.lng, date, offsets).raw;
      });
      scheduleNativeNotifications(days, prayers, adhan).catch(err => {
        console.error('Notification scheduling failed:', err);
      });
    }
  }, [notifPermission, rawPrayerTimes, adhan]);

  useEffect(() => {
    if (!coords || rawPrayerTimes.length === 0) return;
    const names = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const nextDay = calcPrayerTimes(coords.lat, coords.lng, tomorrow, offsets).raw;
    const list = [...rawPrayerTimes, ...nextDay].map((d, i) => ({ name: names[i % 5], at: d.getTime() }));
    setUpcoming(list);
    registerPlugin<{ save(o: { times: Upcoming[] }): Promise<void> }>('PrayerWidget').save({ times: list }).catch(() => {});
  }, [rawPrayerTimes, coords, offsets]);

  useEffect(() => {
    if (notifPermission !== "granted") return;
    setAyahReminders(prefs.ayah, prefs.ayahHour);
  }, [notifPermission, prefs.ayah, prefs.ayahHour]);

  const requestNotifications = async () => {
    try {
      const result = await LocalNotifications.requestPermissions();
      setNotifPermission(result.display === 'granted' ? 'granted' : 'denied');
    } catch (err) {
      console.error('Permission request failed:', err);
      setNotifPermission('denied');
    }
  };

  return (
    <div className="min-h-full bg-background pb-20">
      <div className="flex items-center">
        <div className="flex-1 min-w-0"><StoriesBar /></div>
        <NotificationBell className="shrink-0" />
      </div>
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-900 px-5 pt-8 pb-6 rounded-b-3xl shadow-lg">
        <p className="text-yellow-300 font-serif text-sm mb-1">Assalamu Alaikum</p>
        <h1 className="text-white font-serif text-2xl font-bold mb-1">Learn Islam</h1>
        <p className="text-emerald-200 text-sm">
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · {hijri.day} {hijri.month} {hijri.year} AH
        </p>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {prayers.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => setSelectedPrayer(i)}
              className={`flex-shrink-0 px-3 py-2 rounded-xl text-center border-2 transition-colors ${
                i === currentPrayer ? 'bg-yellow-400 text-emerald-900' : 'bg-white/10 text-white'
              } ${selectedPrayer === i ? 'border-yellow-300' : 'border-transparent'}`}
            >
              <p className="text-xs font-medium">{p}</p>
              <p className="text-sm font-bold">{prayerTimes[i]}</p>
            </button>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-yellow-300">
          {selectedPrayer === null ? (
            <span>Tap a prayer above to adjust its time</span>
          ) : (
            <>
              <span>Adjust {prayers[selectedPrayer]}:</span>
              <button type="button" onClick={() => adjustOffset(-1)} className="px-2 py-0.5 border border-yellow-400/30 rounded">-1 min</button>
              <span>{offsets[selectedPrayer] > 0 ? `+${offsets[selectedPrayer]}` : offsets[selectedPrayer]} min</span>
              <button type="button" onClick={() => adjustOffset(1)} className="px-2 py-0.5 border border-yellow-400/30 rounded">+1 min</button>
            </>
          )}
        </div>

        {notifPermission === 'idle' && (
          <button type="button" onClick={requestNotifications}
            className="mt-3 w-full text-xs text-yellow-300 border border-yellow-400/30 rounded-lg py-1.5 hover:bg-yellow-400/10 transition-colors">
            Enable Prayer Notifications
          </button>
        )}
        {notifPermission === 'granted' && (
          <p className="mt-2 text-xs text-green-300 text-center">Prayer notifications enabled!</p>
        )}
        {notifPermission === 'denied' && (
          <p className="mt-2 text-xs text-red-300 text-center">Notifications blocked — enable them in your device's app settings.</p>
        )}
      </div>
      <NextPrayerCard list={upcoming} adhan={adhan} onAdhan={setAdhan} />

      <div className="px-4 py-5">
        {isFriday && (
          <div className="rounded-2xl p-4 mb-5 bg-yellow-400/15 border border-yellow-400/40">
            <p className="font-serif font-bold text-primary">Jumu'ah Mubarak 🕌</p>
            <p className="text-sm text-foreground/80 mt-1">Read Surah Al-Kahf, send salawat on the Prophet ﷺ, and make dua in the last hour before Maghrib.</p>
          </div>
        )}

        {ramadanOn && (
          <div className="rounded-2xl p-4 mb-5 bg-gradient-to-r from-indigo-900 to-emerald-900 border border-yellow-400/30 text-white">
            <p className="text-yellow-300 font-serif text-xs mb-2">Ramadan {inRamadan ? "Mubarak 🌙" : "mode 🌙"}</p>
            {fajrAt && maghribAt ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-emerald-200">Suhoor ends (Fajr)</p>
                  <p className="text-lg font-bold">{prayerTimes[0]}</p>
                  <p className="text-xs text-emerald-200">{nextOf(fajrAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-200">Iftar (Maghrib)</p>
                  <p className="text-lg font-bold">{prayerTimes[3]}</p>
                  <p className="text-xs text-emerald-200">{nextOf(maghribAt)}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-emerald-100">Allow location to see Suhoor and Iftar times for your city.</p>
            )}
          </div>
        )}

        <VerseCard />

        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-foreground font-serif font-bold text-lg flex-1">Features</h2>
          <button onClick={() => setEditFav((v) => !v)} className={`text-xs rounded-full px-3 py-1 border ${editFav ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"}`}>{editFav ? "Done" : "★ Pin favourites"}</button>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search features…" className="w-full bg-muted text-foreground text-sm rounded-xl px-3 py-2.5 border border-border mb-4 outline-none" />
        {(() => {
          const ql = q.trim().toLowerCase();
          const match = (f: (typeof features)[number]) => !ql || f.label.toLowerCase().includes(ql) || tr(f.label, ui).toLowerCase().includes(ql) || f.cat.toLowerCase().includes(ql);
          const Tile = ({ f }: { f: (typeof features)[number] }) => (
            <div className="relative">
              <Link href={f.href}>
                <div className="flex flex-col items-center gap-1 cursor-pointer group">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-md shine-tile th-${ROUTE_THEME[f.href] || CAT_THEME[f.cat] || "emerald"}${f.href === "/karbala" || f.href === "/istikhara" ? " shine-live" : ""}`}>
                    <f.icon className="w-6 h-6 text-yellow-300" />
                  </div>
                  <span className="text-xs text-center text-muted-foreground font-medium leading-tight">{tr(f.label, ui)}</span>
                </div>
              </Link>
              {editFav && <button onClick={() => toggleFav(f.href)} aria-label="Pin" className="absolute -top-1 right-0 w-6 h-6 rounded-full bg-background border border-border text-sm leading-none">{favs.includes(f.href) ? "★" : "☆"}</button>}
            </div>
          );
          const favList = features.filter((f) => favs.includes(f.href) && match(f));
          const shown = features.filter(match);
          if (ql && shown.length === 0) return <p className="text-sm text-muted-foreground mb-4">Nothing found for “{q}”.</p>;
          return (
            <>
              {favList.length > 0 && <><p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">★ Favourites</p><div className="grid grid-cols-4 gap-3 mb-5">{favList.map((f) => <Tile key={"fav" + f.href} f={f} />)}</div></>}
              {FEATURE_CATS.map((c) => { const items = shown.filter((f) => f.cat === c); return items.length === 0 ? null : <div key={c}><p className={`text-xs uppercase tracking-wider font-bold mb-2 shine-text th-${CAT_THEME[c] || "emerald"}`}>{c}</p><div className="grid grid-cols-4 gap-3 mb-5">{items.map((f) => <Tile key={f.href} f={f} />)}</div></div>; })}
            </>
          );
        })()}

        <HadithCard />
      </div>
    </div>
  );
    }
