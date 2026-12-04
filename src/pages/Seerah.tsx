import { useState } from "react";
import { Link } from "wouter";
import Shell, { Hero } from "@/components/Shell";
import { useLanguage } from "@/contexts/LanguageContext";
import { pick } from "@/lib/learn";
import { SEERAH } from "@/data/seerah";

/** The life of the Prophet ﷺ as a timeline. */
export default function Seerah() {
  const { language } = useLanguage();
  const [era, setEra] = useState<"all" | "makkah" | "madinah">("all");
  const list = SEERAH.filter((e) => era === "all" || e.era === era);
  return (
    <Shell title="Seerah timeline">
      <Hero><p className="text-2xl font-bold">The life of the Prophet ﷺ</p><p className="text-sm text-white/70 mt-1">From birth in Makkah to the passing in Madinah. Dates are CE; "about" means historians give an approximate year.</p></Hero>
      <div className="flex gap-1.5 mb-4">{([["all", "All"], ["makkah", "🕋 Makkah (570–622)"], ["madinah", "🌴 Madinah (622–632)"]] as const).map(([k, l]) => <button key={k} onClick={() => setEra(k)} className={`rounded-full px-3 py-1.5 text-sm ${era === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      <div className="relative pl-7">
        <div className="absolute left-3 top-1 bottom-1 w-0.5 bg-white/15" />
        {list.map((e, i) => (
          <div key={i} className="relative mb-4">
            <span className={`absolute -left-[26px] top-1 w-6 h-6 rounded-full flex items-center justify-center text-sm ${e.era === "makkah" ? "bg-amber-400/90" : "bg-emerald-400/90"}`}>{e.icon}</span>
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
              <p className="text-xs text-emerald-300 font-semibold">{e.approx ? "about " : ""}{e.y} CE{e.ah ? ` · ${e.ah}` : ""}</p>
              <p className="font-bold mt-0.5">{pick(e.title, language)}</p>
              <p className="text-sm text-white/75 mt-1">{pick(e.text, language)}</p>
              {e.place && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}`} target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs rounded-full bg-white/10 px-3 py-1">📍 {e.place}</a>}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-white/45 text-center">Read more in the lessons <Link href="/learn/seerah1" className="underline">Makkah</Link> and <Link href="/learn/seerah2" className="underline">Madinah</Link>. Details come from classical seerah books (Ibn Ishaq / Ibn Hisham) and the hadith collections.</p>
    </Shell>
  );
}
