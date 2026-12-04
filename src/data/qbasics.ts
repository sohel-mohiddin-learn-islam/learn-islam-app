import type { Bi } from "./lessons";
const b = (en: string, hi: string): Bi => ({ en, hi });

/** The marks written on Arabic letters (harakat). The letter ب is used so only the mark changes. */
export const HARAKAT: { mark: string; ex: string; name: string; sound: Bi }[] = [
  { mark: "◌َ", ex: "بَ", name: "Fathah", sound: b("short 'a' (ba)", "chhota 'a' (ba)") },
  { mark: "◌ِ", ex: "بِ", name: "Kasrah", sound: b("short 'i' (bi)", "chhota 'i' (bi)") },
  { mark: "◌ُ", ex: "بُ", name: "Dammah", sound: b("short 'u' (bu)", "chhota 'u' (bu)") },
  { mark: "◌ْ", ex: "بْ", name: "Sukoon", sound: b("no vowel: the letter stops (b)", "koi harkat nahi: harf ruk jata hai (b)") },
  { mark: "◌ّ", ex: "بَّ", name: "Shaddah", sound: b("doubles the letter (bba)", "harf do baar padhna (bba)") },
  { mark: "◌ً", ex: "بً", name: "Tanween Fathah", sound: b("'an' sound at the end (ban)", "aakhir mein 'an' ki awaaz (ban)") },
  { mark: "◌ٍ", ex: "بٍ", name: "Tanween Kasrah", sound: b("'in' sound at the end (bin)", "aakhir mein 'in' ki awaaz (bin)") },
  { mark: "◌ٌ", ex: "بٌ", name: "Tanween Dammah", sound: b("'un' sound at the end (bun)", "aakhir mein 'un' ki awaaz (bun)") },
];

export const LONG_VOWELS: { ex: string; rule: Bi }[] = [
  { ex: "بَا", rule: b("Fathah + alif: long 'aa' (baa)", "Fathah + alif: lamba 'aa' (baa)") },
  { ex: "بِي", rule: b("Kasrah + ya: long 'ee' (bee)", "Kasrah + ya: lamba 'ee' (bee)") },
  { ex: "بُو", rule: b("Dammah + waw: long 'oo' (boo)", "Dammah + waw: lamba 'oo' (boo)") },
];

export type Rule = { id: string; title: Bi; what: Bi; letters?: string; examples: { ar: string; note: Bi }[] };
/** Basic tajweed rules that every teacher agrees on. Counts for madd can differ by recitation style, so a teacher should confirm them. */
export const TAJWEED: Rule[] = [
  { id: "izhar", title: b("Izhar: say it clearly", "Izhar: saaf padhna"), what: b("When noon sakinah (نْ) or tanween comes before one of the six throat letters, read the noon clearly, without nasal sound.", "Noon saakin (نْ) ya tanween ke baad gale ke 6 huroof mein se koi aaye to noon saaf padhein, bina naak ki awaaz ke."), letters: "ء  هـ  ع  ح  غ  خ", examples: [{ ar: "أَنْعَمْتَ", note: b("noon before ع", "noon ke baad ع") }] },
  { id: "idgham", title: b("Idgham: merge", "Idgham: milakar padhna"), what: b("Before one of the letters ي ر م ل و ن (remember 'yarmaloon'), the noon merges into the next letter. With ي ن م و there is a nasal sound (ghunnah); with ل and ر there is none.", "ي ر م ل و ن ('yarmaloon') mein se koi aaye to noon agle harf mein mil jata hai. ي ن م و mein naak ki awaaz (ghunnah) hoti hai; ل aur ر mein nahi."), letters: "ي  ر  م  ل  و  ن", examples: [{ ar: "مَن يَقُولُ", note: b("noon merges into ي with ghunnah", "noon ي mein mil jata hai, ghunnah ke saath") }] },
  { id: "iqlab", title: b("Iqlab: change", "Iqlab: badal jana"), what: b("Before the letter ب, the noon sound changes into a soft meem with ghunnah.", "ب se pehle noon ki awaaz halke meem mein badal jati hai, ghunnah ke saath."), letters: "ب", examples: [{ ar: "مِن بَعْدِ", note: b("read like 'mim ba'di'", "'mim ba'di' ki tarah") }] },
  { id: "ikhfa", title: b("Ikhfa: hide", "Ikhfa: halka karke chhupana"), what: b("Before the other 15 letters, the noon is hidden: said lightly through the nose with ghunnah.", "Baaqi 15 huroof se pehle noon chhupa kar, naak se halki awaaz (ghunnah) ke saath padhte hain."), letters: "ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", examples: [{ ar: "مِن قَبْلُ", note: b("noon hidden before ق", "ق se pehle noon chhupa") }] },
  { id: "ghunnah", title: b("Ghunnah: the nasal sound", "Ghunnah: naak ki awaaz"), what: b("A noon or meem with a shaddah is read with a nasal sound for about two counts.", "Shaddah wale noon ya meem ko naak ki awaaz ke saath, lagbhag do matra tak padhte hain."), examples: [{ ar: "إِنَّ", note: b("noon with shaddah", "noon shaddah ke saath") }, { ar: "ثُمَّ", note: b("meem with shaddah", "meem shaddah ke saath") }] },
  { id: "qalqalah", title: b("Qalqalah: the echo", "Qalqalah: halki goonj"), what: b("When these five letters have sukoon (or you stop on them), give a light bounce or echo.", "In paanch huroof par sukoon ho (ya aap un par ruk jayein) to halki goonj ke saath padhein."), letters: "ق  ط  ب  ج  د", examples: [{ ar: "أَحَدْ", note: b("stopping on د", "د par rukna") }] },
  { id: "madd1", title: b("Madd: natural stretch", "Madd: qudrati kheench"), what: b("A long vowel (alif after fathah, ya after kasrah, waw after dammah) is stretched for two counts.", "Lamba vowel (fathah ke baad alif, kasrah ke baad ya, dammah ke baad waw) do matra khincha jata hai."), examples: [{ ar: "قَالَ", note: b("alif", "alif") }, { ar: "قِيلَ", note: b("ya", "ya") }, { ar: "يَقُولُ", note: b("waw", "waw") }] },
  { id: "madd2", title: b("Madd: longer stretches", "Madd: lambi kheench"), what: b("When a hamza or a sukoon/shaddah follows a madd letter, it is stretched longer (about 4 to 6 counts). The exact count depends on the recitation style, so learn it from a teacher.", "Madd ke baad hamza ya sukoon/shaddah aaye to kheench lambi hoti hai (lagbhag 4 se 6 matra). Sahi matra qirat ke andaaz par hai, ustaad se seekhein."), examples: [{ ar: "جَاءَ", note: b("hamza in the same word", "hamza usi lafz mein") }, { ar: "إِنَّا أَعْطَيْنَاكَ", note: b("hamza in the next word", "hamza agle lafz mein") }, { ar: "الضَّالِّينَ", note: b("shaddah after the madd", "madd ke baad shaddah") }] },
  { id: "heavy", title: b("Heavy and light letters", "Moti aur patli awaaz ke huroof"), what: b("Seven letters are read with a full, heavy mouth: خ ص ض غ ط ق ظ. All others are light. Ra and lam in 'Allah' have special rules, so practise those with a teacher.", "7 huroof bhari awaaz se padhe jate hain: خ ص ض غ ط ق ظ. Baaqi patle hain. 'Allah' ke lam aur ra ke khaas usool hain, ustaad ke saath mashq karein."), letters: "خ ص ض غ ط ق ظ", examples: [{ ar: "صِرَاطَ", note: b("heavy ص and ط", "bhari ص aur ط") }] },
];
