/** The Learn Islam path: short lessons in plain language (English and Roman Hindi), each with a 3-question check.
 *  Only widely agreed basics are taught here. Where scholars differ the lesson says so and points to the scholar. */
export type Bi = { en: string; hi: string };
export type Quiz = { q: Bi; o: Bi[]; a: number };
export type Lesson = { id: string; level: 1 | 2 | 3; icon: string; title: Bi; intro: Bi; points: Bi[]; terms: { t: string; m: Bi }[]; src: string; quiz: Quiz[] };
const b = (en: string, hi: string): Bi => ({ en, hi });
const same = (s: string): Bi => ({ en: s, hi: s });

export const LEVELS: { n: 1 | 2 | 3; icon: string; name: Bi; blurb: Bi }[] = [
  { n: 1, icon: "🌱", name: b("Level 1: The Basics", "Level 1: Buniyadi baatein"), blurb: b("Faith, the five pillars, wudu and prayer.", "Iman, paanch arkan, wudu aur namaz.") },
  { n: 2, icon: "🌿", name: b("Level 2: Growing", "Level 2: Aage badhein"), blurb: b("Fasting, zakat, the Prophet's life, hadith.", "Roza, zakat, Nabi ﷺ ki zindagi, hadith.") },
  { n: 3, icon: "🌳", name: b("Level 3: Deeper understanding", "Level 3: Gehri samajh"), blurb: b("Differences between scholars, destiny, purpose, repentance.", "Ulama ke ikhtilaf, taqdeer, maqsad-e-hayat, tauba.") },
];

export const LESSONS: Lesson[] = [
  {
    id: "iman", level: 1, icon: "🕋", title: b("The six pillars of faith (Iman)", "Iman ke 6 arkan"),
    intro: b("Iman is what a Muslim believes in the heart. There are six parts.", "Iman wo hai jo ek Muslim dil se maanta hai. Iska 6 hisse hain."),
    points: [
      b("1. Belief in Allah: He is One, He created everything and He alone deserves worship.", "1. Allah par iman: wo ek hai, usne sab kuch banaya aur sirf wahi ibadat ke laayak hai."),
      b("2. Belief in the angels: they are made of light and obey Allah fully. Jibreel (Gabriel) brought the revelation.", "2. Farishton par iman: wo noor se bane hain aur Allah ka hukm poori tarah maante hain. Jibreel (AS) wahi laate the."),
      b("3. Belief in the books: Tawrah, Zabur, Injil and the Qur'an. The Qur'an is the last and is kept safe.", "3. Kitabon par iman: Tawrah, Zabur, Injil aur Qur'an. Qur'an aakhri kitab hai aur mehfooz hai."),
      b("4. Belief in the messengers: from Adam to Muhammad ﷺ, the last Prophet.", "4. Rasoolon par iman: Adam (AS) se lekar Muhammad ﷺ tak, jo aakhri Nabi hain."),
      b("5. Belief in the Last Day: everyone will be raised and asked about their deeds.", "5. Aakhirat ke din par iman: sab dobara uthaye jayenge aur amal ka hisaab hoga."),
      b("6. Belief in Qadar (destiny): Allah knows and has power over everything; we still choose and are responsible for our actions.", "6. Taqdeer par iman: Allah sab kuch jaanta hai aur uska ikhtiyar hai; phir bhi hum apne amal ke zimmedar hain."),
    ],
    terms: [{ t: "Iman", m: b("Faith", "Yaqeen / Iman") }, { t: "Qadar", m: b("Destiny", "Taqdeer") }, { t: "Malaika", m: b("Angels", "Farishte") }],
    src: "Hadith of Jibreel (Sahih Muslim, 8)",
    quiz: [
      { q: b("How many pillars of Iman are there?", "Iman ke kitne arkan hain?"), o: [same("4"), same("5"), same("6"), same("7")], a: 2 },
      { q: b("Who is the last Prophet?", "Aakhri Nabi kaun hain?"), o: [b("Musa", "Musa (AS)"), b("Isa", "Isa (AS)"), b("Muhammad ﷺ", "Muhammad ﷺ"), b("Ibrahim", "Ibrahim (AS)")], a: 2 },
      { q: b("The angels are made of…", "Farishte kis se bane hain?"), o: [b("Fire", "Aag"), b("Light", "Noor"), b("Clay", "Mitti"), b("Water", "Paani")], a: 1 },
    ],
  },
  {
    id: "arkan", level: 1, icon: "🧱", title: b("The five pillars of Islam", "Islam ke 5 arkan"),
    intro: b("Islam is built on five actions that every Muslim practises.", "Islam paanch amal par qaim hai jo har Muslim karta hai."),
    points: [
      b("1. Shahadah: to say and believe 'There is no god but Allah, and Muhammad is the Messenger of Allah'.", "1. Shahadah: 'Allah ke siwa koi ibadat ke laayak nahi aur Muhammad ﷺ Allah ke rasool hain' kehna aur maanna."),
      b("2. Salah: the five daily prayers.", "2. Salah: din ki paanch namazein."),
      b("3. Zakat: giving a fixed share of savings to those in need.", "3. Zakat: apni bachat ka tay hissa zaroorat mandon ko dena."),
      b("4. Sawm: fasting in the month of Ramadan.", "4. Sawm: Ramadan ke mahine mein roza rakhna."),
      b("5. Hajj: pilgrimage to Makkah once in life, for those who are able.", "5. Hajj: jo kar sake uske liye zindagi mein ek baar Makkah ka safar."),
    ],
    terms: [{ t: "Shahadah", m: b("Declaration of faith", "Kalima / gawahi")}, { t: "Salah", m: b("Prayer", "Namaz") }, { t: "Zakat", m: b("Obligatory charity", "Farz sadqa") }, { t: "Sawm", m: b("Fasting", "Roza") }, { t: "Hajj", m: b("Pilgrimage", "Hajj ka safar") }],
    src: "Sahih al-Bukhari 8 and Sahih Muslim 16",
    quiz: [
      { q: b("Which pillar is fasting?", "Roza kaunsa rukn hai?"), o: [same("Salah"), same("Sawm"), same("Zakat"), same("Hajj")], a: 1 },
      { q: b("How many pillars of Islam are there?", "Islam ke kitne arkan hain?"), o: [same("3"), same("5"), same("6"), same("10")], a: 1 },
      { q: b("Hajj is for those who are…", "Hajj kis par farz hai?"), o: [b("Able to go", "Jo ja sake"), b("Only old people", "Sirf buzurg"), b("Only rich people", "Sirf ameer"), b("Everyone every year", "Har saal sab par")], a: 0 },
    ],
  },
  {
    id: "tawheed", level: 1, icon: "☝️", title: b("Who is Allah? (Tawheed)", "Allah kaun hai? (Tawheed)"),
    intro: b("Tawheed means the oneness of Allah. It is the heart of Islam.", "Tawheed ka matlab Allah ka ek hona hai. Ye Islam ki jaan hai."),
    points: [
      b("Allah is One. He has no partner, no son and no parents.", "Allah ek hai. Uska koi sheek nahi, na beta, na waalidain."),
      b("Surah Al-Ikhlas (112) explains this in four short verses.", "Surah Al-Ikhlas (112) chaar chhoti aayaton mein yahi samjhati hai."),
      b("Nothing is like Him. We do not picture or compare Him to anything.", "Uske jaisa koi nahi. Hum uski koi tasveer ya misaal nahi banate."),
      b("He has beautiful names, like Ar-Rahman (the Most Merciful) and Al-Khaliq (the Creator).", "Uske khoobsurat naam hain, jaise Ar-Rahman (bahut mehrbaan) aur Al-Khaliq (paida karne wala)."),
      b("Because He is the only Creator, worship, dua and trust are for Him alone.", "Wahi akela paida karne wala hai, isliye ibadat, dua aur bharosa sirf usi par."),
    ],
    terms: [{ t: "Tawheed", m: b("Oneness of Allah", "Allah ka ek hona") }, { t: "Shirk", m: b("Giving Allah a partner", "Allah ke saath kisi ko sheek karna") }, { t: "Ar-Rahman", m: b("The Most Merciful", "Bahut Rahm karne wala") }],
    src: "Qur'an 112; Qur'an 42:11",
    quiz: [
      { q: b("Which surah describes the oneness of Allah in 4 verses?", "Kaunsi surah 4 aayaton mein Allah ka ek hona batati hai?"), o: [same("Al-Fatihah"), same("Al-Ikhlas"), same("Al-Falaq"), same("An-Nas")], a: 1 },
      { q: b("What is the opposite of Tawheed?", "Tawheed ka ulta kya hai?"), o: [same("Shirk"), same("Sabr"), same("Zakat"), same("Hajj")], a: 0 },
      { q: b("Does Allah have a son or partner?", "Kya Allah ka beta ya sheek hai?"), o: [b("Yes", "Haan"), b("No", "Nahi"), b("Sometimes", "Kabhi kabhi"), b("Only in stories", "Sirf kahaniyon mein")], a: 1 },
    ],
  },
  {
    id: "wudu", level: 1, icon: "💧", title: b("Wudu: how to wash for prayer", "Wudu: namaz ke liye paak hona"),
    intro: b("Wudu (ablution) is needed before prayer. It is simple to learn.", "Namaz se pehle wudu zaroori hai. Seekhna aasaan hai."),
    points: [
      b("Make the intention in your heart and say 'Bismillah'.", "Dil mein niyyat karein aur 'Bismillah' kahein."),
      b("Wash both hands up to the wrists, three times.", "Dono haath kalaiyon tak teen baar dhoyein."),
      b("Rinse the mouth, then the nose, three times each.", "Kulli karein aur naak mein paani daalein, teen teen baar."),
      b("Wash the face three times, then both arms up to the elbows three times (right first).", "Chehra teen baar dhoyein, phir dono haath kuhniyon tak teen baar (pehle daayan)."),
      b("Wipe the head once with wet hands, and the ears.", "Bheege haathon se sar ka masah karein aur kaan ka bhi."),
      b("Wash both feet up to the ankles three times (right first).", "Dono paon takhno tak teen baar dhoyein (pehle daayan)."),
      b("Small details (like what breaks wudu) differ a little between schools. Ask your scholar for your school.", "Chhoti tafseelein (jaise wudu kis cheez se toot'ta hai) maslak mein thodi alag hain. Apne maslak ke aalim se poochein."),
    ],
    terms: [{ t: "Wudu", m: b("Washing for prayer", "Namaz ke liye wuzu") }, { t: "Niyyah", m: b("Intention", "Iraada") }],
    src: "Qur'an 5:6; Sahih al-Bukhari 159",
    quiz: [
      { q: b("How many times are the hands washed first?", "Pehle haath kitni baar dhote hain?"), o: [same("1"), same("2"), same("3"), same("5")], a: 2 },
      { q: b("The arms are washed up to the…", "Haath kahan tak dhote hain?"), o: [b("Wrists", "Kalai"), b("Elbows", "Kuhni"), b("Shoulders", "Kandha"), b("Fingers", "Ungliyan")], a: 1 },
      { q: b("Wudu is needed before…", "Wudu kis se pehle zaroori hai?"), o: [b("Prayer", "Namaz"), b("Eating", "Khana"), b("Sleeping", "Sona"), b("Walking", "Chalna")], a: 0 },
    ],
  },
  {
    id: "salah", level: 1, icon: "🕌", title: b("The five daily prayers", "Din ki paanch namazein"),
    intro: b("Muslims pray five times a day. Each prayer has a fixed number of units (rak'ah).", "Muslim din mein paanch baar namaz padhte hain. Har namaz mein rak'at ki tay ginti hai."),
    points: [
      b("Fajr: 2 rak'ah, from dawn until sunrise.", "Fajr: 2 rak'at, subah sadiq se suraj nikalne tak."),
      b("Dhuhr: 4 rak'ah, after the sun passes its highest point.", "Zuhr: 4 rak'at, dopahar dhalne ke baad."),
      b("Asr: 4 rak'ah, in the afternoon.", "Asr: 4 rak'at, teesre pahar mein."),
      b("Maghrib: 3 rak'ah, right after sunset.", "Maghrib: 3 rak'at, suraj dubte hi."),
      b("Isha: 4 rak'ah, when the night has set in.", "Isha: 4 rak'at, raat gehri hone par."),
      b("These are the obligatory (fard) units. There are also sunnah prayers. Use the Prayer Times in the app for your city.", "Ye farz rak'atein hain. Sunnat namazein bhi hain. Apne shehar ke liye app ka Namaz ka waqt dekhein."),
    ],
    terms: [{ t: "Rak'ah", m: b("One unit of prayer", "Namaz ki ek rak'at") }, { t: "Fard", m: b("Obligatory", "Farz") }, { t: "Adhan", m: b("Call to prayer", "Azaan") }],
    src: "Qur'an 4:103; Sahih al-Bukhari 8",
    quiz: [
      { q: b("How many rak'ah is Maghrib?", "Maghrib kitni rak'at hai?"), o: [same("2"), same("3"), same("4"), same("5")], a: 1 },
      { q: b("How many daily prayers are there?", "Roz kitni namazein hain?"), o: [same("3"), same("4"), same("5"), same("6")], a: 2 },
      { q: b("Fajr has how many fard rak'ah?", "Fajr mein kitni farz rak'at hain?"), o: [same("2"), same("3"), same("4"), same("1")], a: 0 },
    ],
  },
  {
    id: "salah-steps", level: 1, icon: "🧎", title: b("How one rak'ah is prayed", "Ek rak'at kaise padhte hain"),
    intro: b("Every prayer is made of repeated rak'ahs. Here is the order of one.", "Har namaz rak'aton se bani hai. Ek rak'at ki tarteeb ye hai."),
    points: [
      b("Face the Qibla, make the intention and say 'Allahu Akbar' (takbir).", "Qibla ki taraf rukh karein, niyyat karein aur 'Allahu Akbar' kahein."),
      b("Stand (qiyam) and recite Surah Al-Fatihah, then another surah in the first two rak'ahs.", "Khade hokar (qiyam) Surah Al-Fatihah padhein, phir pehli do rak'aton mein koi aur surah."),
      b("Bow (ruku) saying 'Subhana Rabbiyal Azeem', then stand up straight.", "Ruku mein jayein 'Subhana Rabbiyal Azeem' kahein, phir seedhe khade ho jayein."),
      b("Go down into prostration (sujud) saying 'Subhana Rabbiyal A'la'. This is the closest we are to Allah.", "Sajde mein jayein 'Subhana Rabbiyal A'la' kahein. Banda Allah se sabse qareeb sajde mein hota hai."),
      b("Sit briefly, then do a second sujud. That finishes one rak'ah.", "Thodi der baithein, phir dusra sajda karein. Ek rak'at poori."),
      b("At the end, sit for tashahhud and finish with salaam to the right and left.", "Aakhir mein tashahhud ke liye baithein aur daayen baayen salaam pherein."),
      b("Small details (hand position, some words) vary by school. Learn with a teacher in person too.", "Chhoti baatein (haath kahan baandhein, kuch alfaaz) maslak ke mutabiq alag hain. Kisi ustaad se roobaroo bhi seekhein."),
    ],
    terms: [{ t: "Takbir", m: b("Saying Allahu Akbar", "Allahu Akbar kehna") }, { t: "Ruku", m: b("Bowing", "Jhukna") }, { t: "Sujud", m: b("Prostration", "Sajda") }, { t: "Qiyam", m: b("Standing", "Khade hona") }],
    src: "Sahih al-Bukhari 757 (hadith of the man who prayed badly) and common teaching",
    quiz: [
      { q: b("What do we recite in every rak'ah?", "Har rak'at mein kya padhte hain?"), o: [same("Surah Al-Fatihah"), same("Ayat al-Kursi"), same("Surah Yasin"), same("Nothing")], a: 0 },
      { q: b("Bowing is called…", "Jhukne ko kya kehte hain?"), o: [same("Sujud"), same("Ruku"), same("Qiyam"), same("Takbir")], a: 1 },
      { q: b("How do we end the prayer?", "Namaz kaise khatam karte hain?"), o: [b("Salaam to right and left", "Daayen baayen salaam"), b("Takbir", "Takbir"), b("Sujud", "Sajda"), b("Dua only", "Sirf dua")], a: 0 },
    ],
  },
  {
    id: "quran", level: 1, icon: "📖", title: b("What is the Qur'an?", "Qur'an kya hai?"),
    intro: b("The Qur'an is the word of Allah, sent as guidance for all people.", "Qur'an Allah ka kalaam hai, tamam logon ki hidayat ke liye."),
    points: [
      b("It was revealed to Prophet Muhammad ﷺ through angel Jibreel over about 23 years.", "Ye Nabi ﷺ par Jibreel (AS) ke zariye lagbhag 23 saal mein naazil hua."),
      b("The first words revealed were 'Iqra' (Read), in the cave of Hira (Surah Al-Alaq 96:1-5).", "Sabse pehle 'Iqra' (padho) naazil hua, Ghar-e-Hira mein (Surah Al-Alaq 96:1-5)."),
      b("It has 114 surahs (chapters) and 30 juz (parts).", "Isme 114 surahein aur 30 paare (juz) hain."),
      b("Makkan surahs came before the Hijrah, Madani surahs after it.", "Makki surahein hijrat se pehle, Madani hijrat ke baad naazil hui."),
      b("Allah promised to protect it, and it is memorised by millions of people.", "Allah ne iski hifazat ka waada kiya hai, aur karodon log ise yaad rakhte hain."),
      b("Read it with meaning in a language you understand. Use the Qur'an section in the app.", "Ise matlab ke saath apni zabaan mein padhein. App ke Qur'an section ka istemal karein."),
    ],
    terms: [{ t: "Surah", m: b("Chapter", "Baab / surah") }, { t: "Ayah", m: b("Verse", "Aayat") }, { t: "Juz", m: b("One of 30 parts", "30 paaron mein se ek") }],
    src: "Qur'an 96:1-5, 15:9",
    quiz: [
      { q: b("How many surahs are in the Qur'an?", "Qur'an mein kitni surahein hain?"), o: [same("100"), same("114"), same("30"), same("124")], a: 1 },
      { q: b("The first word revealed was…", "Sabse pehla lafz kya naazil hua?"), o: [same("Iqra"), same("Bismillah"), same("Alhamdulillah"), same("Qul")], a: 0 },
      { q: b("How many juz are there?", "Kitne paare (juz) hain?"), o: [same("20"), same("30"), same("40"), same("60")], a: 1 },
    ],
  },
  {
    id: "akhlaq", level: 1, icon: "🤝", title: b("Good character (Akhlaq)", "Achhe akhlaq"),
    intro: b("Islam is not only prayer. It is also how we treat people.", "Islam sirf namaz nahi, logon ke saath bartaav bhi hai."),
    points: [
      b("Be truthful. The Prophet ﷺ was known as 'Al-Amin', the trustworthy.", "Sach bolein. Nabi ﷺ 'Al-Amin' (amanatdaar) ke naam se mashhoor the."),
      b("Be kind to your parents. Allah says: do not even say 'uff' to them (Qur'an 17:23).", "Waalidain ke saath bhalai karein. Allah farmata hai: unhe 'uff' tak na kaho (Qur'an 17:23)."),
      b("Be good to neighbours, relatives, orphans and the poor.", "Padosiyon, rishtedaron, yateemon aur gareebon ke saath achha sulook karein."),
      b("Do not lie, backbite or mock others.", "Jhoot, gheebat aur kisi ka mazaq na udayein."),
      b("The Prophet ﷺ said: the believers with the most complete faith are those with the best character.", "Nabi ﷺ ne farmaya: kaamil iman wale wo hain jinke akhlaq sabse achhe hain."),
    ],
    terms: [{ t: "Akhlaq", m: b("Character, manners", "Akhlaq") }, { t: "Amanah", m: b("Trust", "Amanat") }, { t: "Ghibah", m: b("Backbiting", "Gheebat") }],
    src: "Qur'an 17:23; Sunan at-Tirmidhi 1162 (hasan)",
    quiz: [
      { q: b("What was the Prophet ﷺ called before prophethood?", "Nabuwwat se pehle Nabi ﷺ ko kya kehte the?"), o: [same("Al-Amin"), same("Al-Faruq"), same("As-Siddiq"), same("Al-Ghani")], a: 0 },
      { q: b("What should we never say to our parents?", "Waalidain se kya kabhi nahi kehna?"), o: [b("'Uff' (a sign of annoyance)", "'Uff' (bezaari ka lafz)"), same("Salaam"), same("Thank you"), same("Dua")], a: 0 },
      { q: b("Backbiting means…", "Gheebat ka matlab…"), o: [b("Speaking badly of someone behind their back", "Peeth peeche burai karna"), b("Praying", "Namaz padhna"), b("Giving charity", "Sadqa dena"), b("Fasting", "Roza rakhna")], a: 0 },
    ],
  },

  /* ---------------- Level 2 ---------------- */
  {
    id: "ramadan", level: 2, icon: "🌙", title: b("Fasting and Ramadan", "Roza aur Ramadan"),
    intro: b("Fasting teaches patience, thankfulness and care for the poor.", "Roza sabr, shukr aur gareebon ki fikr sikhata hai."),
    points: [
      b("Ramadan is the 9th month. The Qur'an began to be revealed in it (2:185).", "Ramadan 9wan mahina hai. Isi mein Qur'an utarna shuru hua (2:185)."),
      b("We fast from dawn (Fajr) until sunset (Maghrib): no food, drink or intimate relations.", "Fajr se Maghrib tak roza: khana, peena aur biwi se ta'alluq nahi."),
      b("Fasting is for adults who are healthy and not travelling.", "Roza un baaligh logon par hai jo sehatmand hon aur safar mein na hon."),
      b("The sick, travellers, menstruating women, and those pregnant or nursing may be excused. Some make up the fasts later, some give fidyah. Ask a scholar about your case.", "Beemar, musafir, haiz wali aurat, hamila ya doodh pilane wali ko ijazat hai. Baad mein qaza ya fidya. Apne maamle mein aalim se poochein."),
      b("Laylatul Qadr, the Night of Power, is better than a thousand months (Surah Al-Qadr). Seek it in the last ten nights.", "Laylatul Qadr hazaar mahine se behtar hai (Surah Al-Qadr). Aakhri das raaton mein talash karein."),
      b("Ramadan ends with Eid al-Fitr and Zakat al-Fitr for the poor.", "Ramadan Eid-ul-Fitr par khatam hota hai, saath Sadqa-e-Fitr gareebon ke liye."),
    ],
    terms: [{ t: "Suhoor", m: b("Pre-dawn meal", "Sehri") }, { t: "Iftar", m: b("Meal to break the fast", "Iftar") }, { t: "Fidyah", m: b("Feeding a poor person instead of fasting", "Roza ke badle miskeen ko khana") }],
    src: "Qur'an 2:183-187, 97",
    quiz: [
      { q: b("Ramadan is which month?", "Ramadan kaunsa mahina hai?"), o: [same("7th"), same("8th"), same("9th"), same("10th")], a: 2 },
      { q: b("The Night of Power is better than…", "Shab-e-Qadr kis se behtar hai?"), o: [b("1000 months", "Hazaar mahine"), b("100 days", "100 din"), b("10 years", "10 saal"), b("1 year", "1 saal")], a: 0 },
      { q: b("The fast begins at…", "Roza kab shuru hota hai?"), o: [same("Fajr"), same("Dhuhr"), same("Asr"), same("Isha")], a: 0 },
    ],
  },
  {
    id: "zakat", level: 2, icon: "💰", title: b("Zakat: purifying wealth", "Zakat: maal ki safai"),
    intro: b("Zakat is a right of the poor in the wealth of the rich.", "Zakat maaldaron ke maal mein gareebon ka haq hai."),
    points: [
      b("It is due on savings above a minimum amount (nisab) held for one lunar year.", "Jo bachat nisab se zyada ho aur ek chaand ka saal guzre, us par zakat hai."),
      b("The usual rate is 2.5% of the savings.", "Aam shara 2.5% hai."),
      b("Nisab is based on the value of gold or silver. Use the Zakat Calculator in the app and ask a scholar if unsure.", "Nisab sone ya chaandi ki keemat par hai. App ka Zakat Calculator istemal karein aur shak ho to aalim se poochein."),
      b("Qur'an 9:60 names eight groups who can receive it, including the poor, the needy and those in debt.", "Qur'an 9:60 mein 8 qism ke log hain jinhe zakat di ja sakti hai, jaise faqeer, miskeen aur qarzdar."),
      b("Zakat is different from sadaqah (voluntary charity), which can be given any time, in any amount.", "Zakat sadqe (nafil) se alag hai; sadqa kisi bhi waqt, kisi bhi miqdar mein de sakte hain."),
    ],
    terms: [{ t: "Nisab", m: b("Minimum wealth for zakat", "Zakat ka kam az kam maal") }, { t: "Sadaqah", m: b("Voluntary charity", "Nafil sadqa") }, { t: "Zakat", m: b("Obligatory charity", "Farz zakat") }],
    src: "Qur'an 9:60, 2:43",
    quiz: [
      { q: b("The usual zakat rate on savings is…", "Bachat par aam zakat kitni hai?"), o: [same("1%"), same("2.5%"), same("5%"), same("10%")], a: 1 },
      { q: b("Voluntary charity is called…", "Nafil sadqa ko kya kehte hain?"), o: [same("Sadaqah"), same("Nisab"), same("Hajj"), same("Sawm")], a: 0 },
      { q: b("Zakat is due after how long?", "Zakat kitne waqt baad wajib hoti hai?"), o: [b("One lunar year", "Ek chaand ka saal"), b("One day", "Ek din"), b("One week", "Ek hafta"), b("Ten years", "Das saal")], a: 0 },
    ],
  },
  {
    id: "seerah1", level: 2, icon: "🌄", title: b("The Prophet's life: Makkah", "Nabi ﷺ ki zindagi: Makkah"),
    intro: b("Prophet Muhammad ﷺ was born in Makkah about 570 CE.", "Nabi Muhammad ﷺ lagbhag 570 eesvi mein Makkah mein paida hue."),
    points: [
      b("He lost his father before birth and his mother at a young age. His grandfather Abdul Muttalib and then his uncle Abu Talib cared for him.", "Walid ka inteqaal paidaish se pehle aur walida ka bachpan mein. Dada Abdul Muttalib aur phir chacha Abu Talib ne parwarish ki."),
      b("He was known for honesty and was called 'Al-Amin'. He married Khadijah (RA) and worked as a trader.", "Wo imandari mein mashhoor the aur 'Al-Amin' kehlaye. Khadijah (RA) se nikah hua aur wo tijarat karte the."),
      b("At about 40, in the month of Ramadan, the first revelation came in the cave of Hira (610 CE).", "Lagbhag 40 saal ki umr mein, Ramadan mein, Ghar-e-Hira mein pehli wahi aayi (610 eesvi)."),
      b("He called people to worship Allah alone. Many early followers were poor or enslaved, and the Quraysh persecuted them.", "Unhone logon ko sirf Allah ki ibadat ki dawat di. Shuru ke kai maanne wale gareeb ya ghulam the aur Quraysh ne unhe sataya."),
      b("Some Muslims migrated to Abyssinia for safety. After years of hardship, the Prophet ﷺ migrated to Madinah in 622 CE (the Hijrah).", "Kuch Muslim hifazat ke liye Habsha gaye. Saalon ki takleef ke baad Nabi ﷺ ne 622 eesvi mein Madinah hijrat ki."),
    ],
    terms: [{ t: "Hijrah", m: b("Migration to Madinah", "Madinah ki taraf hijrat") }, { t: "Wahi", m: b("Revelation", "Wahi (ilham)") }, { t: "Quraysh", m: b("The leading tribe of Makkah", "Makkah ka bada qabila") }],
    src: "Ibn Hisham, Sahih al-Bukhari 3 (start of revelation)",
    quiz: [
      { q: b("In which cave did the first revelation come?", "Pehli wahi kaunsi ghaar mein aayi?"), o: [same("Hira"), same("Thawr"), same("Uhud"), same("Safa")], a: 0 },
      { q: b("The migration to Madinah is called…", "Madinah ki hijrat ko kya kehte hain?"), o: [same("Hijrah"), same("Isra"), same("Umrah"), same("Khutbah")], a: 0 },
      { q: b("The Prophet's first wife was…", "Nabi ﷺ ki pehli biwi kaun thin?"), o: [same("Khadijah"), same("Aisha"), same("Hafsah"), same("Zaynab")], a: 0 },
    ],
  },
  {
    id: "seerah2", level: 2, icon: "🌆", title: b("The Prophet's life: Madinah", "Nabi ﷺ ki zindagi: Madinah"),
    intro: b("In Madinah the Muslims became a community and a state.", "Madinah mein Muslim ek jama'at aur riyasat ban gaye."),
    points: [
      b("The Prophet ﷺ built the mosque (Masjid an-Nabawi) and made brotherhood between the Muhajirun (migrants) and the Ansar (helpers).", "Nabi ﷺ ne masjid (Masjid-e-Nabawi) banayi aur Muhajireen aur Ansar ke beech bhaichara qaim kiya."),
      b("The Battle of Badr (2 AH) was the first major battle. The Muslims were few but won.", "Jang-e-Badr (2 hijri) pehli badi jang thi. Muslim kam the lekin fatah paayi."),
      b("At Hudaybiyyah (6 AH) a peace treaty was made, which later opened the way for Islam to spread.", "Hudaybiyyah (6 hijri) mein sulah hui, jisne baad mein Islam ke phailne ka raasta khola."),
      b("In 8 AH Makkah was opened. The Prophet ﷺ forgave the people who had harmed him.", "8 hijri mein Makkah fatah hua. Nabi ﷺ ne un logon ko maaf kar diya jinhone unhe sataya tha."),
      b("In 10 AH he performed the Farewell Hajj and gave his last sermon. He passed away in 11 AH (632 CE).", "10 hijri mein Hajjatul Wida kiya aur aakhri khutba diya. 11 hijri (632 eesvi) mein wafat hui."),
    ],
    terms: [{ t: "Muhajirun", m: b("Migrants from Makkah", "Makkah se aane wale") }, { t: "Ansar", m: b("Helpers of Madinah", "Madinah ke madadgaar") }, { t: "AH", m: b("After Hijrah (Islamic year)", "Hijri saal") }],
    src: "Ibn Hisham; Sahih al-Bukhari (Maghazi)",
    quiz: [
      { q: b("The first major battle was…", "Pehli badi jang kaunsi thi?"), o: [same("Badr"), same("Uhud"), same("Khandaq"), same("Tabuk")], a: 0 },
      { q: b("The helpers of Madinah were called…", "Madinah ke madadgaar kehlate the…"), o: [same("Ansar"), same("Muhajirun"), same("Quraysh"), same("Khulafa")], a: 0 },
      { q: b("What did the Prophet ﷺ do when Makkah was opened?", "Makkah fatah hone par Nabi ﷺ ne kya kiya?"), o: [b("Forgave the people", "Logon ko maaf kar diya"), b("Punished everyone", "Sabko saza di"), b("Left Makkah", "Makkah chhod diya"), b("Closed the Kaaba", "Kaaba band kar diya")], a: 0 },
    ],
  },
  {
    id: "prophets", level: 2, icon: "📜", title: b("Prophets and the books", "Anbiya aur kitabein"),
    intro: b("Allah sent prophets to every people with the same core message: worship Allah alone.", "Allah ne har qaum mein nabi bheje, sab ka bunyadi paighaam ek: sirf Allah ki ibadat."),
    points: [
      b("The Qur'an names 25 prophets, including Adam, Nuh, Ibrahim, Musa, Isa and Muhammad (peace be upon them).", "Qur'an mein 25 anbiya ke naam hain, jaise Adam, Nuh, Ibrahim, Musa, Isa aur Muhammad (alaihimus salam)."),
      b("Books: the Tawrah to Musa, the Zabur to Dawud, the Injil to Isa, the Qur'an to Muhammad ﷺ.", "Kitabein: Tawrah Musa (AS) ko, Zabur Dawud (AS) ko, Injil Isa (AS) ko, Qur'an Muhammad ﷺ ko."),
      b("Muslims believe in all prophets and do not make a difference between them in belief.", "Muslim sab anbiya par iman rakhte hain aur iman mein farq nahi karte."),
      b("Muhammad ﷺ is the last Prophet (Qur'an 33:40).", "Muhammad ﷺ aakhri Nabi hain (Qur'an 33:40)."),
      b("Read their stories in the Prophet Stories section.", "Unki kahaniyan 'Prophet Stories' section mein padhein."),
    ],
    terms: [{ t: "Nabi", m: b("Prophet", "Paighambar") }, { t: "Rasul", m: b("Messenger", "Paighaam laane wale") }, { t: "Injil", m: b("The Gospel given to Isa", "Isa (AS) ko di gayi kitab") }],
    src: "Qur'an 2:285, 33:40",
    quiz: [
      { q: b("The Zabur was given to…", "Zabur kis ko di gayi?"), o: [same("Dawud"), same("Musa"), same("Isa"), same("Ibrahim")], a: 0 },
      { q: b("Who is the last Prophet?", "Aakhri Nabi kaun?"), o: [same("Muhammad ﷺ"), same("Isa"), same("Nuh"), same("Yusuf")], a: 0 },
      { q: b("The Injil was given to…", "Injil kis ko di gayi?"), o: [same("Isa"), same("Musa"), same("Dawud"), same("Yahya")], a: 0 },
    ],
  },
  {
    id: "hadith", level: 2, icon: "📚", title: b("What is Hadith?", "Hadith kya hai?"),
    intro: b("Hadith are the recorded words, actions and approvals of the Prophet ﷺ.", "Hadith Nabi ﷺ ke aqwal, afaal aur taqreer ka record hai."),
    points: [
      b("The Qur'an gives the rules; the Sunnah (way of the Prophet ﷺ) shows how to practise them.", "Qur'an usool deta hai; Sunnat (Nabi ﷺ ka tareeqa) batati hai ki amal kaise karein."),
      b("Scholars checked each chain of narrators. Hadith are graded as sahih (sound), hasan (good) or da'if (weak).", "Ulama ne har hadith ke ravi dekhe. Hadith sahih, hasan ya zaeef kehlati hain."),
      b("The six famous collections: Bukhari, Muslim, Abu Dawud, Tirmidhi, An-Nasa'i, Ibn Majah.", "6 mashhoor kitabein: Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah."),
      b("Be careful: do not share a hadith unless you know its source. The Prophet ﷺ warned against lying about him.", "Ehtiyat: source maloom na ho to hadith aage na bhejein. Nabi ﷺ ne unke naam par jhoot se khabardar kiya."),
      b("Famous first hadith: 'Actions are judged by intentions.'", "Mashhoor hadith: 'Amal ka daromadar niyyat par hai.'"),
    ],
    terms: [{ t: "Sunnah", m: b("The way of the Prophet ﷺ", "Nabi ﷺ ka tareeqa") }, { t: "Sahih", m: b("Authentic", "Mustanad / sahih") }, { t: "Isnad", m: b("Chain of narrators", "Ravi ka silsila") }],
    src: "Sahih al-Bukhari 1 and Sahih Muslim 1907",
    quiz: [
      { q: b("'Sahih' means…", "'Sahih' ka matlab…"), o: [b("Authentic", "Mustanad"), b("Weak", "Kamzor"), b("Made-up", "Banawati"), b("Long", "Lambi")], a: 0 },
      { q: b("Sunnah means…", "Sunnat ka matlab…"), o: [b("The way of the Prophet ﷺ", "Nabi ﷺ ka tareeqa"), b("A prayer time", "Namaz ka waqt"), b("A month", "Ek mahina"), b("A book", "Ek kitaab")], a: 0 },
      { q: b("Which of these is a hadith collection?", "In mein hadith ki kitaab kaunsi hai?"), o: [same("Sahih al-Bukhari"), same("Zabur"), same("Tawrah"), same("Injil")], a: 0 },
    ],
  },

  /* ---------------- Level 3 ---------------- */
  {
    id: "fiqh", level: 3, icon: "⚖️", title: b("Why scholars differ (Madhahib)", "Ulama mein ikhtilaf kyun (Madhahib)"),
    intro: b("You may see small differences in how Muslims pray. Here is why, and how to handle it.", "Muslim namaz mein chhote farq dekhte hain. Ye kyun hai aur kaise nibhayein."),
    points: [
      b("The main sources of Islamic law are the Qur'an and the Sunnah. Scholars also use consensus (ijma) and reasoning (qiyas).", "Islami qanoon ke bunyadi sarchashme Qur'an aur Sunnat hain. Ulama ijma aur qiyas bhi istemal karte hain."),
      b("Great scholars studied the texts and gave understandings that became schools (madhahib). Among Sunnis there are four: Hanafi, Maliki, Shafi'i, Hanbali. Shia Muslims follow the Ja'fari school.", "Bade ulama ne nusoos ko samjha aur unki samajh maslak (madhahib) bani. Sunniyon mein chaar hain: Hanafi, Maliki, Shafi'i, Hanbali. Shia Jafari maslak par chalte hain."),
      b("Differences are mostly in details, not in the basics of faith. All agree on the five pillars and the six pillars of Iman.", "Farq zyadatar tafseelon mein hai, iman ki buniyad mein nahi. Sab paanch arkan aur iman ke 6 arkan par muttafiq hain."),
      b("Ordinary people follow a qualified scholar of their school and ask when unsure.", "Aam log apne maslak ke qabil aalim ki pairwi karte hain aur shak par poochte hain."),
      b("Respect others even when they differ. Do not argue or call others names about these details.", "Ikhtilaf ke bawajood doosron ki izzat karein. In tafseelon par behes ya laqab daalna theek nahi."),
    ],
    terms: [{ t: "Madhhab", m: b("School of Islamic law", "Fiqhi maslak") }, { t: "Ijma", m: b("Scholarly consensus", "Ulama ka ittefaq") }, { t: "Fiqh", m: b("Islamic law and its details", "Islami qanoon ki tafseel") }],
    src: "General Islamic jurisprudence; ask a qualified scholar for rulings",
    quiz: [
      { q: b("How many Sunni schools are mentioned?", "Sunni maslak kitne bataye gaye?"), o: [same("2"), same("3"), same("4"), same("10")], a: 2 },
      { q: b("Where do differences between schools mostly lie?", "Maslak ka farq zyadatar kahan hai?"), o: [b("In details of practice", "Amal ki tafseel mein"), b("In the oneness of Allah", "Allah ke ek hone mein"), b("In the five pillars", "Paanch arkan mein"), b("In the Qur'an", "Qur'an mein")], a: 0 },
      { q: b("What should an ordinary person do when unsure?", "Aam aadmi shak mein kya kare?"), o: [b("Ask a qualified scholar", "Qabil aalim se poochhe"), b("Argue online", "Online behes kare"), b("Ignore it", "Nazar andaz kare"), b("Make a new rule", "Naya usool banaye")], a: 0 },
    ],
  },
  {
    id: "qadar", level: 3, icon: "🧭", title: b("Destiny, tests and patience", "Taqdeer, imtihan aur sabr"),
    intro: b("Why do hard things happen? Islam gives a calm and hopeful answer.", "Mushkilein kyun aati hain? Islam sukoon aur ummeed ka jawab deta hai."),
    points: [
      b("Allah knows everything, past and future. This does not take away our choice: we are asked about what we choose.", "Allah har cheez jaanta hai. Is se hamara ikhtiyar khatam nahi hota: hum se apne intekhab ka sawal hoga."),
      b("Life is a test. Allah says He will test us with fear, hunger and loss, and gives good news to the patient (Qur'an 2:155).", "Zindagi imtihan hai. Allah farmata hai wo darr, bhook aur nuksan se aazmayega aur sabr karne walon ko khushkhabri hai (Qur'an 2:155)."),
      b("Sabr (patience) is to stay firm and not complain against Allah, while still working to fix what you can.", "Sabr yaani Allah se shikwa kiye bina sabit rehna, aur jo ho sake uski koshish bhi karna."),
      b("Tawakkul is to do your best and then trust Allah with the result.", "Tawakkul yaani poori koshish karke natija Allah par chhodna."),
      b("In hard times say 'Inna lillahi wa inna ilayhi raji'un' and make dua.", "Mushkil mein 'Inna lillahi wa inna ilayhi raji'un' kahein aur dua karein."),
    ],
    terms: [{ t: "Sabr", m: b("Patience", "Sabr") }, { t: "Tawakkul", m: b("Trust in Allah", "Allah par bharosa") }, { t: "Qadar", m: b("Divine decree", "Taqdeer") }],
    src: "Qur'an 2:155-156",
    quiz: [
      { q: b("Tawakkul means…", "Tawakkul ka matlab…"), o: [b("Do your best, then trust Allah", "Koshish karke Allah par bharosa"), b("Do nothing", "Kuch na karna"), b("Give up", "Haar maan lena"), b("Complain", "Shikwa karna")], a: 0 },
      { q: b("Sabr means…", "Sabr ka matlab…"), o: [b("Patience and firmness", "Sabr aur sabit-qadmi"), same("Anger"), same("Pride"), same("Haste")], a: 0 },
      { q: b("What do we say at a loss?", "Nuksan par kya kehte hain?"), o: [same("Inna lillahi wa inna ilayhi raji'un"), same("Subhanallah"), same("Bismillah"), same("Allahu Akbar")], a: 0 },
    ],
  },
  {
    id: "purpose", level: 3, icon: "🎯", title: b("The purpose of life", "Zindagi ka maqsad"),
    intro: b("Why are we here? The Qur'an answers directly.", "Hum yahan kyun hain? Qur'an seedha jawab deta hai."),
    points: [
      b("'I did not create jinn and mankind except to worship Me' (Qur'an 51:56).", "'Maine jinn aur insaan ko sirf apni ibadat ke liye paida kiya' (Qur'an 51:56)."),
      b("Worship is wider than prayer: honest work, helping others and caring for family can be worship when done for Allah.", "Ibadat sirf namaz nahi: imandari ka kaam, doosron ki madad aur ghar walon ki khidmat bhi ibadat hai jab Allah ke liye ho."),
      b("Humans are given the earth as a trust (khalifah): we must be fair and not spread corruption.", "Insaan ko zameen amanat (khalifa) ke taur par mili: insaaf karna hai, fasaad nahi."),
      b("Learning is a duty. The first revelation began with 'Read'.", "Ilm hasil karna farz hai. Pehli wahi 'padho' se shuru hui."),
      b("Plan small daily habits: pray on time, read a little Qur'an, give a little charity, and be kind.", "Roz ki chhoti aadatein banayein: waqt par namaz, thoda Qur'an, thoda sadqa aur narmi."),
    ],
    terms: [{ t: "Ibadah", m: b("Worship", "Ibadat") }, { t: "Khalifah", m: b("Steward on earth", "Zameen par nigehbaan") }, { t: "Ilm", m: b("Knowledge", "Ilm") }],
    src: "Qur'an 51:56, 2:30, 96:1",
    quiz: [
      { q: b("Why did Allah create us (51:56)?", "Allah ne hume kyun banaya (51:56)?"), o: [b("To worship Him", "Apni ibadat ke liye"), b("To collect wealth", "Maal jama karne"), b("To be famous", "Mashhoor hone"), b("For no reason", "Bewajah")], a: 0 },
      { q: b("Honest work done for Allah can be…", "Allah ke liye imandari ka kaam ho sakta hai…"), o: [same("Worship"), same("Shirk"), same("Waste"), same("Forbidden")], a: 0 },
      { q: b("A khalifah is a…", "Khalifa kya hota hai?"), o: [b("Steward / trustee", "Nigehbaan / amanatdaar"), b("Angel", "Farishta"), b("Book", "Kitaab"), b("City", "Shehar")], a: 0 },
    ],
  },
  {
    id: "tawba", level: 3, icon: "🤲", title: b("Repentance (Tawbah) and dhikr", "Tauba aur zikr"),
    intro: b("Everyone makes mistakes. Allah loves those who return to Him.", "Har insaan se galti hoti hai. Allah ko wapas aane wale pasand hain."),
    points: [
      b("'Do not despair of the mercy of Allah. Allah forgives all sins' (Qur'an 39:53).", "'Allah ki rehmat se na-ummeed na ho. Allah tamam gunah maaf kar deta hai' (Qur'an 39:53)."),
      b("Conditions of tawbah: stop the sin, feel regret, decide not to return, and give back any right you took from a person.", "Tauba ki shartein: gunah chhodna, nadamat, dobara na karne ka azm, aur kisi ka haq liya ho to lauta dena."),
      b("Say 'Astaghfirullah' often. The Prophet ﷺ asked forgiveness many times each day.", "'Astaghfirullah' kasrat se kahein. Nabi ﷺ roz kai baar istighfar karte the."),
      b("Dhikr (remembering Allah) gives peace to the heart: 'Surely in the remembrance of Allah hearts find rest' (13:28).", "Zikr dil ko sukoon deta hai: 'Allah ke zikr se dil mutmain hote hain' (13:28)."),
      b("Simple dhikr: SubhanAllah, Alhamdulillah, Allahu Akbar. Use the Tasbih in the app.", "Aasaan zikr: SubhanAllah, Alhamdulillah, Allahu Akbar. App ka Tasbih istemal karein."),
    ],
    terms: [{ t: "Tawbah", m: b("Repentance", "Tauba") }, { t: "Istighfar", m: b("Asking forgiveness", "Maafi maangna") }, { t: "Dhikr", m: b("Remembering Allah", "Allah ko yaad karna") }],
    src: "Qur'an 39:53, 13:28",
    quiz: [
      { q: b("'Astaghfirullah' means…", "'Astaghfirullah' ka matlab…"), o: [b("I ask Allah's forgiveness", "Main Allah se maafi maangta hoon"), b("Thank you", "Shukriya"), b("Allah is great", "Allah bada hai"), b("Peace", "Salaam")], a: 0 },
      { q: b("Which is NOT a condition of tawbah?", "Tauba ki shart kaunsi NAHI hai?"), o: [b("Telling everyone", "Sabko batana"), b("Regret", "Nadamat"), b("Stopping the sin", "Gunah chhodna"), b("Deciding not to return", "Dobara na karne ka azm")], a: 0 },
      { q: b("Hearts find rest in…", "Dil kis se sukoon paate hain?"), o: [b("Remembrance of Allah", "Allah ke zikr se"), b("Money", "Paise se"), b("Fame", "Shohrat se"), b("Sleep only", "Sirf neend se")], a: 0 },
    ],
  },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
