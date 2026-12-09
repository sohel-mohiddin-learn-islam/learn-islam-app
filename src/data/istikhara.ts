import type { Bi } from "./lessons";
const b = (en: string, hi: string): Bi => ({ en, hi });

/** The Istikhara dua in three parts. Source: Sahih al-Bukhari 1162 and 6382 (narrated by Jabir ibn Abdullah, may Allah be pleased with him). */
export const ISTIKHARA_DUA: { part: Bi; ar: string; rt: string; rh: string; en: string }[] = [
  {
    part: b("Part 1: Asking Allah for guidance", "Hissa 1: Allah se rehnumai maangna"),
    ar: "اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ",
    rt: "Allahumma inni astakheeruka bi'ilmika, wa astaqdiruka bi qudratika, wa as'aluka min fadlikal-'azeem. Fa innaka taqdiru wa la aqdir, wa ta'lamu wa la a'lam, wa Anta 'allamul-ghuyoob.",
    rh: "Ae Allah! Main tere ilm ke wasile se tujhse bhalai ka intekhab maangta hoon, teri qudrat ke wasile se tujhse taqat maangta hoon, aur tere bade fazl mein se tujhse maangta hoon. Kyunki tu qudrat rakhta hai aur main qudrat nahi rakhta, tu jaanta hai aur main nahi jaanta, aur tu ghaib ki baaton ko khoob jaanne wala hai.",
    en: "O Allah, I seek the best from You by Your knowledge, and I seek strength from You by Your power, and I ask You from Your great bounty. You have power and I have none; You know and I do not know; and You are the Knower of the unseen.",
  },
  {
    part: b("Part 2: If it is good for me", "Hissa 2: Agar ye mere liye behtar ho"),
    ar: "اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، (أَوْ قَالَ: عَاجِلِ أَمْرِي وَآجِلِهِ) فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ",
    rt: "Allahumma in kunta ta'lamu anna hadhal-amra khayrun li fee deeni wa ma'ashee wa 'aqibati amri (aw qala: 'ajili amri wa ajilih), faqdurhu li wa yassirhu li thumma barik li feeh.",
    rh: "Ae Allah! Agar tu jaanta hai ki ye kaam (yahan apne kaam ka naam lein) mere liye mere deen, meri rozi-roti aur mere anjaam ke lihaaz se behtar hai (ya farmaya: mere abhi ke aur baad ke maamle mein behtar hai), to use mere liye muqaddar kar de, use mere liye aasaan kar de, phir usme mere liye barkat rakh de.",
    en: "O Allah, if You know that this matter is good for me in my religion, my livelihood and the outcome of my affairs (or he said: in my present and future), then decree it for me, make it easy for me, and then bless me in it.",
  },
  {
    part: b("Part 3: If it is not good for me", "Hissa 3: Agar ye mere liye behtar na ho"),
    ar: "وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، (أَوْ قَالَ: فِي عَاجِلِ أَمْرِي وَآجِلِهِ) فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ، ثُمَّ أَرْضِنِي بِهِ",
    rt: "Wa in kunta ta'lamu anna hadhal-amra sharrun li fee deeni wa ma'ashee wa 'aqibati amri (aw qala: fee 'ajili amri wa ajilih), fasrifhu 'anni wasrifni 'anhu, waqdur liyal-khayra haythu kana, thumma ardini bih.",
    rh: "Aur agar tu jaanta hai ki ye kaam mere liye mere deen, meri rozi-roti aur mere anjaam ke lihaaz se bura hai (ya farmaya: mere abhi ke aur baad ke maamle mein), to use mujhse phair de aur mujhe us se phair de, aur mere liye bhalai muqaddar kar de jahan bhi ho, phir mujhe us se raazi kar de.",
    en: "And if You know that this matter is bad for me in my religion, my livelihood and the outcome of my affairs (or he said: in my present and future), then turn it away from me and turn me away from it, and decree for me the good wherever it may be, and then make me pleased with it.",
  },
];

export const ISTIKHARA_INTRO: Bi = b(
  "Istikhara means asking Allah for the best choice. The Prophet ﷺ taught his Companions Istikhara for every matter, just as he taught them a surah of the Qur'an (Sahih al-Bukhari 1162).",
  "Istikhara ka matlab hai Allah se behtareen faisle ki dua maangna. Nabi ﷺ apne sahaba ko har kaam mein istikhara sikhate the, bilkul waise jaise Qur'an ki surah sikhate the (Sahih Bukhari 1162).",
);

export const ISTIKHARA_WHEN: Bi[] = [
  b("Use it when you must choose between permissible options: marriage, job, study, travel, buying a house, starting a business.", "Jaayez cheezon mein se ek chunna ho to karein: nikah, naukri, padhai, safar, ghar kharidna, karobar shuru karna."),
  b("Do not do it for obligatory things (like prayer) or forbidden things. Those are already decided by Allah.", "Farz kaamon (jaise namaz) ya haraam kaamon ke liye istikhara nahi hota. Unka faisla Allah pehle hi kar chuka hai."),
  b("You can do it for small things too, because the Prophet ﷺ taught it for 'every matter'.", "Chhote kaamon ke liye bhi kar sakte hain, kyunki Nabi ﷺ ne 'har kaam' ke liye sikhaya."),
];

export const ISTIKHARA_STEPS: { t: Bi; d: Bi }[] = [
  { t: b("Think and ask for advice first", "Pehle soch-vichar aur mashwara"), d: b("Study the matter, make your own effort, and consult people who are wise and honest (Qur'an 3:159). Istikhara does not replace thinking and advice.", "Maamle ko samjhein, apni koshish karein aur samajhdar aur imandar logon se mashwara lein (Qur'an 3:159). Istikhara soch aur mashwaray ki jagah nahi leta.") },
  { t: b("Make wudu and choose a good time", "Wudu karein aur munasib waqt chunein"), d: b("Any time is fine except the times when prayer is not allowed (at sunrise, at noon when the sun is exactly overhead, and at sunset). The last part of the night is a very good time to make dua.", "Wo waqt chhod kar jisme namaz mana hai (suraj nikalte, theek dopahar ke zawal par, aur suraj dubte waqt) koi bhi waqt theek hai. Raat ka aakhri hissa dua ke liye bahut achha hai.") },
  { t: b("Pray two rak'ah of voluntary (nafl) prayer", "Do rak'at nafl namaz padhein"), d: b("Make the intention for Istikhara and pray two rak'ahs like any normal prayer. After Al-Fatihah you may read any surah. Some scholars suggest Al-Kafirun in the first and Al-Ikhlas in the second, but this is not required.", "Istikhara ki niyyat se do rak'at namaz aam namaz ki tarah padhein. Al-Fatihah ke baad koi bhi surah padh sakte hain. Kuch ulama pehli rak'at mein Al-Kafirun aur dusri mein Al-Ikhlas kehte hain, lekin ye zaroori nahi.") },
  { t: b("Recite the dua", "Dua padhein"), d: b("After finishing the prayer, praise Allah and send salawat on the Prophet ﷺ, then recite the dua below. Some scholars say you may also read it before the final salaam. When you reach 'hadhal-amr' (this matter), name your matter in your heart or aloud.", "Namaz ke baad Allah ki hamd aur Nabi ﷺ par durood padhein, phir neeche di hui dua padhein. Kuch ulama kehte hain ke aakhri salaam se pehle bhi padh sakte hain. 'Hadhal-amr' (ye kaam) par pahunchein to apne kaam ka naam dil mein ya zubaan se lein.") },
  { t: b("Say it in a language you understand", "Apni zabaan mein bhi kahein"), d: b("It is best to learn the Arabic. If you cannot yet, you may also say the meaning in your own language so that your heart is present.", "Behtar hai Arabic yaad karein. Abhi na kar sakein to matlab apni zabaan mein bhi kah sakte hain taaki dil haazir rahe.") },
  { t: b("Trust Allah and move ahead", "Allah par bharosa karke aage badhein"), d: b("Go ahead with the option that becomes easy for you and gives your heart peace. If it becomes blocked or hard, take it as Allah turning it away. Accept the result with a good heart. You may repeat Istikhara on other days if you are still unsure.", "Jo raasta aasaan ho jaye aur dil ko sukoon de, usme aage badhein. Agar rukawat aaye ya mushkil ho to samjhein Allah ne use phair diya. Nateeje ko khushi se qabool karein. Abhi bhi shak ho to doosre dinon mein dobara istikhara kar sakte hain.") },
];

export const ISTIKHARA_MYTHS: Bi[] = [
  b("A dream is not required. The hadith does not say you must see a dream, a colour or a sign.", "Khwab dekhna zaroori nahi. Hadith mein khwab, rang ya koi nishani dekhne ka zikr nahi."),
  b("You do not need to pay someone to do it for you. You can do it yourself, and you may ask a trusted person for advice.", "Kisi se paise dekar karwana zaroori nahi. Aap khud kar sakte hain, aur kisi bharose mand se mashwara bhi le sakte hain."),
  b("There is no authentic fixed number of days or repetitions in the hadith.", "Hadith mein din ya baar ki koi mustanad tay ginti nahi."),
];
