import { useState } from "react";
import Shell, { Card, Hero } from "@/components/Shell";
import { useLocal } from "@/lib/local";
import { daysUntil, nextOccurrence } from "@/lib/hijri";

const UMRAH = [
  ["Ihram", "Bathe, wear the ihram garments (men: two white unstitched sheets), and make the intention at the miqat: “Labbayka Allahumma 'umrah”."],
  ["Talbiyah", "Recite often until you see the Ka'bah: لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ"],
  ["Tawaf", "Seven rounds around the Ka'bah starting and ending at the Black Stone, keeping the Ka'bah on your left. Men uncover the right shoulder (idtiba') and walk briskly in the first three rounds (raml)."],
  ["Prayer at the Maqam", "Pray two rak'ahs behind the Station of Ibrahim if you can, or anywhere in the mosque."],
  ["Zamzam", "Drink Zamzam water and make dua."],
  ["Sa'i", "Walk seven laps between Safa and Marwa, starting at Safa and ending at Marwa."],
  ["Halq or taqsir", "Men shave the head or trim the hair; women trim a fingertip's length. Your umrah is complete."],
];
const HAJJ = [
  ["8 Dhul Hijjah (Tarwiyah)", "Enter ihram for Hajj and go to Mina. Pray Dhuhr, Asr, Maghrib, Isha and Fajr there, shortening the four-rak'ah prayers."],
  ["9 Dhul Hijjah (Arafah)", "After sunrise go to Arafah and stay until sunset. This is the heart of Hajj. Make abundant dua. Pray Dhuhr and Asr combined and shortened."],
  ["Night in Muzdalifah", "After sunset leave Arafah without praying Maghrib. In Muzdalifah pray Maghrib and Isha combined, rest, pray Fajr and collect pebbles."],
  ["10 Dhul Hijjah (Eid)", "Stone the Jamrat al-Aqabah with seven pebbles, make the sacrifice, shave or trim, and then change into normal clothes. Go to Makkah for Tawaf al-Ifadah and Sa'i."],
  ["11–13 Dhul Hijjah", "Stay in Mina. After noon each day stone the three Jamarat (small, middle, large) with seven pebbles each."],
  ["Tawaf al-Wada'", "Before leaving Makkah, make a farewell tawaf."],
];
const PACK = ["Passport, visa, tickets and copies", "Ihram sheets (men) and modest clothes (women)", "Comfortable sandals and walking shoes", "Unscented soap and toiletries", "Small bag for pebbles and a waist pouch", "Medicines and a first-aid kit", "Power bank and a charger", "Umbrella or sun hat (not in ihram for men: use an umbrella)", "Dua book and a pocket Qur'an", "Cash and a copy of important phone numbers"];

/** Plain guide to Umrah and Hajj with a checklist and a countdown. */
export default function Hajj() {
  const [tab, setTab] = useState<"umrah" | "hajj" | "pack">("umrah");
  const [done, setDone] = useLocal<string[]>("li_hajj_pack", []);
  const next = nextOccurrence(12, 8);
  const n = next ? daysUntil(next) : null;
  return (
    <Shell title="Hajj and Umrah guide">
      <Hero><p className="text-2xl font-bold">🕋 Step by step</p>{n !== null && <p className="text-sm text-white/70 mt-1">Hajj begins in about <b>{n} days</b> (8 Dhul Hijjah, {next!.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}).</p>}
        <p className="text-xs text-white/50 mt-2">A simple outline. Rulings differ a little between schools of thought, so follow your group's scholar and guide.</p></Hero>
      <div className="flex gap-2 mb-3">{([["umrah", "Umrah"], ["hajj", "Hajj"], ["pack", "Checklist"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full py-2 text-sm ${tab === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      {tab !== "pack" && (tab === "umrah" ? UMRAH : HAJJ).map(([t, d], i) => <Card key={t}><div className="flex gap-3"><span className="w-7 h-7 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center text-sm font-bold shrink-0">{i + 1}</span><div><p className="font-semibold">{t}</p><p className="text-sm text-white/75 mt-0.5">{d}</p></div></div></Card>)}
      {tab === "pack" && <Card>{PACK.map((p) => <button key={p} onClick={() => setDone(done.includes(p) ? done.filter((x) => x !== p) : [...done, p])} className="w-full flex items-center gap-3 py-2.5 border-b border-white/10 last:border-0 text-left"><span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${done.includes(p) ? "bg-emerald-400 text-black" : "bg-white/10"}`}>{done.includes(p) ? "✓" : ""}</span><span className={done.includes(p) ? "line-through text-white/45" : ""}>{p}</span></button>)}<p className="text-xs text-white/50 mt-2">{done.length} of {PACK.length} packed</p></Card>}
    </Shell>
  );
}
