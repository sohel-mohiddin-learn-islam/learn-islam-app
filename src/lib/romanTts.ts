// Roman Hindi / Roman Telugu -> Devanagari / Telugu script, only for the phone's voice.
// The voice engines read Latin letters with English sounds ("ne ko aur" sounds wrong). In their own script
// the same engines sound natural. The text on screen is never changed.

type Lang = "hi" | "te";

const HI_WORDS: Record<string, string> = {
  allah: "अल्लाह", nabi: "नबी", nabiyon: "नबियों", rasool: "रसूल", rasul: "रसूल", quran: "क़ुरान", islam: "इस्लाम", muslim: "मुस्लिम", muhammad: "मुहम्मद",
  ibrahim: "इब्राहीम", musa: "मूसा", isa: "ईसा", yusuf: "यूसुफ़", yaqub: "याक़ूब", ismail: "इस्माईल", ishaq: "इसहाक़", nuh: "नूह", adam: "आदम", idris: "इदरीस",
  hud: "हूद", saleh: "सालेह", lut: "लूत", shuaib: "शुऐब", ayyub: "अय्यूब", yunus: "यूनुस", zakariya: "ज़करिया", yahya: "यहया", harun: "हारून", ilyas: "इल्यास",
  dawood: "दाऊद", daud: "दाऊद", sulaiman: "सुलैमान", alyasa: "अल-यसा", zulkifl: "ज़ुल-किफ़्ल", makkah: "मक्का", madina: "मदीना", kaaba: "काबा", firawn: "फ़िरऔन",
  pharaoh: "फ़िरऔन", israel: "इसराईल", jibreel: "जिब्रील", farishta: "फ़रिश्ता", farishte: "फ़रिश्ते", jannat: "जन्नत", jahannam: "जहन्नम", dua: "दुआ", namaz: "नमाज़",
  sabr: "सब्र", iman: "ईमान", masjid: "मस्जिद", insan: "इंसान", insaan: "इंसान", mitti: "मिट्टी", ibadat: "इबादत", dawat: "दावत", hukum: "हुक्म", qaum: "क़ौम",
  mojze: "मोजिज़े", mojza: "मोजिज़ा", maaf: "माफ़", tabah: "तबाह", zameen: "ज़मीन", duniya: "दुनिया", zindagi: "ज़िंदगी", kitab: "किताब", kitaab: "किताब",
  ne: "ने", ko: "को", aur: "और", ke: "के", se: "से", mein: "में", main: "मैं", ki: "की", par: "पर", the: "थे", tha: "था", thi: "थी", hai: "है", hain: "हैं", ho: "हो",
  ka: "का", ek: "एक", yeh: "ये", ye: "ये", woh: "वो", wo: "वो", kya: "क्या", nahi: "नहीं", nahin: "नहीं", bhi: "भी", to: "तो", hi: "ही", jo: "जो", is: "इस", us: "उस",
  kiya: "किया", gaya: "गया", diya: "दिया", liye: "लिए", hue: "हुए", di: "दी", do: "दो", bheja: "भेजा", logon: "लोगों", log: "लोग", unhe: "उन्हें", unhone: "उन्होंने",
  tak: "तक", saal: "साल", barson: "बरसों", pehle: "पहले", pehla: "पहला", pehli: "पहली", taraf: "तरफ़", taur: "तौर", wala: "वाला", bete: "बेटे", beta: "बेटा",
  tu: "तू", koi: "कोई", e: "ए", kar: "कर", karte: "करते", rahe: "रहे", bane: "बने", mana: "माना", farmaya: "फ़रमाया", buzurg: "बुज़ुर्ग", paida: "पैदा", banaya: "बनाया",
  inshallah: "इंशाअल्लाह", mashallah: "माशाअल्लाह", alhamdulillah: "अलहम्दुलिल्लाह", subhanallah: "सुब्हानअल्लाह", salam: "सलाम", assalamualaikum: "अस्सलामु अलैकुम",
  saw: "सल्लल्लाहु अलैहि वसल्लम", pbuh: "सल्लल्लाहु अलैहि वसल्लम", as: "अलैहिस्सलाम",
};

const TE_WORDS: Record<string, string> = {
  allah: "అల్లాహ్", nabi: "నబీ", rasool: "రసూల్", quran: "ఖురాన్", islam: "ఇస్లాం", muhammad: "ముహమ్మద్", ibrahim: "ఇబ్రాహీం", musa: "మూసా", isa: "ఈసా", yusuf: "యూసుఫ్",
  yaqub: "యాఖూబ్", ismail: "ఇస్మాయీల్", nuh: "నూహ్", adam: "ఆదం", idris: "ఇద్రీస్", hud: "హూద్", saleh: "సాలిహ్", lut: "లూత్", yahya: "యహ్యా", makkah: "మక్కా",
  kaaba: "కాబా", pharaoh: "ఫిరౌన్", firawn: "ఫిరౌన్", aad: "ఆద్", dawood: "దావూద్", sulaiman: "సులైమాన్", ayyub: "అయ్యూబ్", yunus: "యూనుస్", harun: "హారూన్",
  jannat: "జన్నత్", dua: "దుఆ", namaz: "నమాజ్", masjid: "మస్జిద్", sabr: "సబ్ర్", iman: "ఈమాన్", mariyu: "మరియు", ni: "ని", ki: "కి", lo: "లో", tho: "తో", ga: "గా", ka: "క",
  oka: "ఒక", nee: "నీ", naanu: "నేను", kaani: "కానీ", aayana: "ఆయన", roju: "రోజు", nundi: "నుండి", jarigindi: "జరిగింది",
};

const HI_CONS: [string, string][] = [["chh", "छ"], ["ksh", "क्ष"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"], ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"], ["sh", "श"], ["k", "क"], ["g", "ग"], ["c", "क"], ["j", "ज"], ["t", "त"], ["d", "द"], ["p", "प"], ["b", "ब"], ["n", "न"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["v", "व"], ["w", "व"], ["s", "स"], ["h", "ह"], ["f", "फ़"], ["z", "ज़"], ["q", "क़"], ["x", "क्स"]];
const TE_CONS: [string, string][] = [["chh", "ఛ"], ["ksh", "క్ష"], ["kh", "ఖ"], ["gh", "ఘ"], ["ch", "చ"], ["jh", "ఝ"], ["th", "థ"], ["dh", "ధ"], ["ph", "ఫ"], ["bh", "భ"], ["sh", "శ"], ["k", "క"], ["g", "గ"], ["c", "క"], ["j", "జ"], ["t", "త"], ["d", "ద"], ["p", "ప"], ["b", "బ"], ["n", "న"], ["m", "మ"], ["y", "య"], ["r", "ర"], ["l", "ల"], ["v", "వ"], ["w", "వ"], ["s", "స"], ["h", "హ"], ["f", "ఫ"], ["z", "జ"], ["q", "ఖ"], ["x", "క్స"]];

// vowel: [independent, matra]
const HI_V: Record<string, [string, string]> = {
  aa: ["आ", "ा"], ai: ["ऐ", "ै"], au: ["औ", "ौ"], ee: ["ई", "ी"], ii: ["ई", "ी"], oo: ["ऊ", "ू"], uu: ["ऊ", "ू"],
  a: ["अ", ""], i: ["इ", "ि"], u: ["उ", "ु"], e: ["ए", "े"], o: ["ओ", "ो"],
};
const TE_V: Record<string, [string, string]> = {
  aa: ["ఆ", "ా"], ai: ["ఐ", "ై"], au: ["ఔ", "ౌ"], ee: ["ఈ", "ీ"], ii: ["ఈ", "ీ"], oo: ["ఊ", "ూ"], uu: ["ఊ", "ూ"],
  a: ["అ", ""], i: ["ఇ", "ి"], u: ["ఉ", "ు"], e: ["ఎ", "ె"], o: ["ఒ", "ొ"],
};
const VOWEL_KEYS = ["aa", "ai", "au", "ee", "ii", "oo", "uu", "a", "i", "u", "e", "o"];

type Tok = { c?: string; v?: string };

function tokenize(w: string, cons: [string, string][]): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < w.length) {
    const v = VOWEL_KEYS.find((k) => w.startsWith(k, i));
    if (v) { out.push({ v }); i += v.length; continue; }
    const c = cons.find(([k]) => w.startsWith(k, i));
    if (c) { out.push({ c: c[1] }); i += c[0].length; continue; }
    i++; // unknown letter: skip
  }
  return out;
}

function convertWord(w: string, lang: Lang): string {
  const dict = lang === "hi" ? HI_WORDS : TE_WORDS;
  if (dict[w]) return dict[w];
  const V = lang === "hi" ? HI_V : TE_V;
  const virama = lang === "hi" ? "्" : "్";
  const anus = lang === "hi" ? "ं" : "ం";
  const toks = tokenize(w, lang === "hi" ? HI_CONS : TE_CONS);
  if (lang === "te") {
    // Telugu writes retroflex and dental t/d the same way in Roman letters; in the middle of a word the retroflex one is far more common
    const R: Record<string, string> = { "త": "ట", "ద": "డ" };
    for (let i = 1; i < toks.length - 1; i++) {
      const c = toks[i].c;
      if (c && R[c] && toks[i - 1].v !== undefined && toks[i + 1].v !== undefined) toks[i] = { c: R[c] };
      if (c && R[c] && toks[i + 1].c === c && i > 0) { toks[i] = { c: R[c] }; toks[i + 1] = { c: R[c] }; }
    }
  }
  let out = "";
  let prevVowelIdx = -1;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.v) {
      let key = t.v;
      const last = i === toks.length - 1;
      const afterCons = i > 0 && toks[i - 1].c !== undefined;
      if (lang === "hi" && afterCons) {
        if (last) {
          // Hinglish writes the long sound at the end of a word: banaya -> बनाया, kahani -> कहानी
          if (key === "a") key = "aa"; else if (key === "i") key = "ee"; else if (key === "u") key = "oo";
        } else if (key === "a" && prevVowelIdx >= 0 && i - prevVowelIdx === 2 && toks[i + 1]?.c !== undefined && toks[i + 2]?.v !== undefined) {
          key = "aa"; // open syllable before, one consonant and a vowel after: banaya
        }
      }
      if (lang === "te" && afterCons && i === toks.length - 1 && key === "e") key = "ee";
      if (lang === "te" && afterCons && i === toks.length - 1 && key === "o") key = "oo";
      out += afterCons ? V[key][1] : V[key][0];
      prevVowelIdx = i;
      continue;
    }
    // consonant
    out += t.c;
    const n = toks[i + 1];
    if (n?.c !== undefined) {
      const same = n.c === t.c;
      const nasal = t.c === (lang === "hi" ? "न" : "న") || t.c === (lang === "hi" ? "म" : "మ");
      if (same) { out += virama; }
      else if (nasal && i > 0 && toks[i - 1].v !== undefined) {
        // n/m before another consonant after a vowel is a nasal sound: insaan -> इंसान, nundi -> నుండి
        out = out.slice(0, -t.c!.length) + anus;
        if (lang === "te" && n.c === "ద") toks[i + 1] = { c: "డ" };
        if (lang === "te" && n.c === "త") toks[i + 1] = { c: "ట" };
      } else if (i === 0 || lang === "te") {
        out += virama; // word-start clusters: srusthinchi, pra
      }
    } else if (lang === "te" && n === undefined && t.c === "మ" && i > 0 && toks[i - 1].v === "a") {
      out = out.slice(0, -1) + anus; // ...am at the end of a word: cheyyadam -> చెయ్యడం
    }
  }
  return out;
}

/** Converts Roman Hindi / Roman Telugu words to native script. Anything that is not a Latin word is kept. */
export function romanToScript(text: string, lang: Lang): string {
  return String(text).replace(/[A-Za-z']+/g, (word) => {
    const w = word.toLowerCase().replace(/'/g, "");
    const r = convertWord(w, lang);
    return r || word;
  });
}
