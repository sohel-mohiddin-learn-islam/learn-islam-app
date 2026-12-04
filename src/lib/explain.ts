import { authedPost } from "./ads";
import { lread, lwrite } from "./local";

export type Level = "kid" | "student" | "detail";
export const LEVEL_LABEL: Record<Level, string> = { kid: "👶 Like a child", student: "🎓 Student", detail: "📚 In detail" };
export type ExplainLang = "en" | "hi" | "te";
export const toExplainLang = (l: string): ExplainLang => (l === "roman-hindi" ? "hi" : l === "roman-telugu" ? "te" : "en");
const CK = "li_ex_cache";

/** Asks the server for a simple explanation. Answers for verses and hadith are remembered on the phone to save data. */
export async function explain(o: { mode: "ayah" | "hadith" | "ask"; text: string; ref?: string; level: Level; lang: ExplainLang }): Promise<string> {
  const key = `${o.mode}|${o.level}|${o.lang}|${o.ref || ""}|${o.text.slice(0, 120)}`;
  const cache = lread<Record<string, string>>(CK, {});
  if (o.mode !== "ask" && cache[key]) return cache[key];
  const j = await authedPost("/explain", o);
  if (!j?.answer) throw new Error("OLDWORKER");
  if (o.mode !== "ask") {
    const keys = Object.keys(cache); if (keys.length > 60) delete cache[keys[0]];
    cache[key] = j.answer; lwrite(CK, cache);
  }
  return j.answer as string;
}
export const explainError = (e: any) => String(e?.message) === "OLDWORKER" ? "The server does not have the explain feature yet. Ask the app owner to update the Worker." : /sign in/i.test(String(e?.message)) ? "Please sign in to use this." : /Too many/i.test(String(e?.message)) ? e.message : "Could not get an explanation. Check your internet and try again.";
