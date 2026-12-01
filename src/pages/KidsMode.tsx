import { useState } from "react";
import { Link } from "wouter";
import Shell, { Btn, Card, Hero, inputCls } from "@/components/Shell";
import { useLocal } from "@/lib/local";

export type KidsState = { on: boolean; pin: string; stars: number };

/** A safe corner for children. While it is on, only child-friendly pages open until a parent enters the PIN. */
export default function KidsMode() {
  const [k, setK] = useLocal<KidsState>("li_kids", { on: false, pin: "", stars: 0 });
  const [pin, setPin] = useState(""), [msg, setMsg] = useState("");
  const start = () => { if (!/^\d{4}$/.test(pin)) return setMsg("Choose a 4 digit PIN for parents."); setK({ ...k, on: true, pin }); setPin(""); setMsg(""); };
  const exit = () => { if (pin === k.pin) { setK({ ...k, on: false }); setPin(""); setMsg(""); } else setMsg("Wrong PIN."); };
  const tiles = [["/arabic", "🔤", "Arabic letters"], ["/kids", "🧸", "Kids Zone"], ["/duas", "🤲", "Duas"], ["/prophets", "📖", "Prophet stories"], ["/daily-quiz", "⭐", "Daily quiz"], ["/tasbih", "📿", "Tasbih"]];
  return (
    <Shell title="Kids mode">
      {!k.on ? <>
        <Hero><p className="text-2xl font-bold">A safe space for your child</p><p className="text-sm text-white/70 mt-1">When it is on, the app shows only stories, duas, letters and quizzes. Chats, reels and everything else stay locked until you enter your PIN.</p></Hero>
        <Card><p className="font-semibold mb-2">Parent PIN</p><input inputMode="numeric" maxLength={4} type="password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="4 digits" className={inputCls} />
          <Btn onClick={start} className="w-full mt-3">Turn on Kids mode</Btn>{msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}<p className="text-xs text-white/50 mt-2">Remember the PIN. If you forget it, clear the app's data to reset.</p></Card>
      </> : <>
        <Hero><p className="text-2xl font-bold">Assalamu alaikum! 👋</p><p className="text-sm text-white/70 mt-1">You have ⭐ {k.stars} stars. Learn something new to earn more.</p></Hero>
        <div className="grid grid-cols-2 gap-3 mb-4">{tiles.map(([h, e, l]) => <Link key={h} href={h} onClick={() => setK({ ...k, stars: k.stars + 1 })} className="rounded-3xl bg-white/[0.08] border border-white/10 py-6 text-center"><p className="text-5xl">{e}</p><p className="font-semibold mt-2">{l}</p></Link>)}</div>
        <Card><p className="font-semibold mb-2">Parents</p><input inputMode="numeric" maxLength={4} type="password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="PIN to turn off" className={inputCls} /><button onClick={exit} className="w-full mt-2 rounded-2xl bg-white/10 py-3">Turn off Kids mode</button>{msg && <p className="text-sm text-amber-300 mt-2">{msg}</p>}</Card>
      </>}
    </Shell>
  );
}
