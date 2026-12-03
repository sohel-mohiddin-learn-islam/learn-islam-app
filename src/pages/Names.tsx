import { useMemo, useState } from "react";
import Shell, { Card, Hero, inputCls } from "@/components/Shell";
import { NAMES } from "@/data/names";
import { useLocal } from "@/lib/local";
import { shareContent } from "@/lib/share";

/** Muslim names with meanings: filter by boy or girl, first letter, or search the meaning. */
export default function Names() {
  const [g, setG] = useState<"all" | "boy" | "girl" | "fav">("all");
  const [q, setQ] = useState(""), [letter, setLetter] = useState("");
  const [fav, setFav] = useLocal<string[]>("li_names_fav", []);
  const key = (n: { n: string; g: string }) => n.g + ":" + n.n;
  const list = useMemo(() => NAMES.filter((x) => (g === "all" || (g === "fav" ? fav.includes(key(x)) : x.g === g)) && (!letter || x.n.toUpperCase().startsWith(letter)) && (!q.trim() || (x.n + " " + x.m + " " + x.t).toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => a.n.localeCompare(b.n)), [g, q, letter, fav]);
  const letters = Array.from(new Set(NAMES.map((n) => n.n[0].toUpperCase()))).sort();
  return (
    <Shell title="Islamic names">
      <Hero><p className="text-2xl font-bold">Find a beautiful name</p><p className="text-sm text-white/70 mt-1">The Prophet ﷺ said the best names are Abdullah and Abd ar-Rahman. Tap ♥ to keep names you like.</p></Hero>
      <div className="flex gap-2 mb-3 flex-wrap">{([["all", "All"], ["boy", "Boys"], ["girl", "Girls"], ["fav", `♥ Saved (${fav.length})`]] as const).map(([k, l]) => <button key={k} onClick={() => setG(k)} className={`rounded-full px-4 py-1.5 text-sm ${g === k ? "bg-white text-black font-semibold" : "bg-white/10"}`}>{l}</button>)}</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name or meaning (e.g. light, mercy)" className={inputCls + " mb-3"} />
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">{["", ...letters].map((l) => <button key={l || "all"} onClick={() => setLetter(l)} className={`shrink-0 min-w-8 h-8 rounded-full text-sm px-2 ${letter === l ? "bg-emerald-400 text-black font-semibold" : "bg-white/10"}`}>{l || "A–Z"}</button>)}</div>
      {list.length === 0 && <p className="text-white/60 text-center py-8">No names found.</p>}
      {list.map((x) => (
        <Card key={key(x)}><div className="flex items-start gap-3"><div className="flex-1 min-w-0"><p className="font-bold text-lg">{x.n} <span className="text-xs font-normal text-white/45">{x.g === "boy" ? "boy" : "girl"}</span></p><p className="text-sm text-white/80">{x.m}</p>{x.t && <p className="text-xs text-emerald-300 mt-0.5">{x.t}</p>}</div>
          <button onClick={() => shareContent({ text: `${x.n}: ${x.m}\n\nLearn Islam app` })} className="text-white/50 text-sm px-1" aria-label="Share">↗</button>
          <button onClick={() => setFav(fav.includes(key(x)) ? fav.filter((f) => f !== key(x)) : [...fav, key(x)])} className={`text-2xl px-1 ${fav.includes(key(x)) ? "text-rose-400" : "text-white/30"}`} aria-label="Save">♥</button></div></Card>))}
    </Shell>
  );
}
