import type { Bi, Quiz } from "./lessons";
const b = (en: string, hi: string): Bi => ({ en, hi });
const same = (s: string): Bi => ({ en: s, hi: s });
export type KidStory = { id: string; icon: string; title: Bi; paras: Bi[]; moral: Bi; src: string; quiz: Quiz[] };

/** Short stories for children, told simply and only from the Qur'an and authentic hadith. */
export const KID_STORIES: KidStory[] = [
  {
    id: "adam", icon: "🌍", title: b("Adam and the first forgiveness", "Adam (AS) aur pehli maafi"),
    paras: [
      b("Allah made the first human, Adam (peace be upon him), from clay.", "Allah ne pehle insaan Adam (AS) ko mitti se banaya."),
      b("Allah told the angels to bow to Adam. They obeyed. But Iblis refused because he felt proud.", "Allah ne farishton ko Adam ko sajda karne ko kaha. Unhone maana. Lekin Iblis ne ghamand ki wajah se inkaar kiya."),
      b("Adam and his wife lived in Jannah. Allah told them not to go near one tree.", "Adam (AS) aur unki biwi Jannat mein rahte the. Allah ne ek darakht ke paas jane se mana kiya."),
      b("Shaytan whispered to them, and they ate from the tree. They felt very sorry.", "Shaytan ne waswasa daala aur unhone us darakht se kha liya. Wo bahut sharminda hue."),
      b("They said: 'Our Lord, we have wronged ourselves. If You do not forgive us, we will be lost.'", "Unhone kaha: 'Ae hamare Rab, humne apni jaanon par zulm kiya. Agar tu maaf na kare to hum nuksan mein hongey.'"),
      b("Allah forgave them. He is always ready to forgive when we say sorry.", "Allah ne unhe maaf kar diya. Wo hamesha maaf karne ko tayyar hai jab hum sachche dil se maafi maangein."),
    ],
    moral: b("Everyone makes mistakes. Say sorry to Allah, and He forgives.", "Galti sab se hoti hai. Allah se maafi maango, wo maaf karta hai."),
    src: "Qur'an 2:30-37, 7:19-23",
    quiz: [
      { q: b("What was Adam made from?", "Adam (AS) kis se bane?"), o: [b("Clay", "Mitti"), b("Light", "Noor"), b("Fire", "Aag"), b("Water only", "Sirf paani")], a: 0 },
      { q: b("What did Adam and his wife do after eating from the tree?", "Darakht se khane ke baad unhone kya kiya?"), o: [b("Asked Allah to forgive them", "Allah se maafi maangi"), b("Hid and said nothing", "Chhup gaye"), b("Blamed others", "Doosron ko dosh diya")], a: 0 },
    ],
  },
  {
    id: "nuh", icon: "🚢", title: b("Nuh and the great ship", "Nuh (AS) aur badi kashti"),
    paras: [
      b("Prophet Nuh (AS) told his people to worship Allah alone. He was patient and kept calling them for a very long time.", "Nuh (AS) ne apni qaum ko sirf Allah ki ibadat ki dawat di. Wo bahut lambe arse tak sabr se bulate rahe."),
      b("Only a few people believed. Many laughed at him.", "Sirf thode log iman laye. Bahut se log un par hanste the."),
      b("Allah told Nuh to build a ship. People mocked him as he built it.", "Allah ne Nuh (AS) ko kashti banane ko kaha. Logon ne kashti banate hue un ka mazaq udaya."),
      b("Then a great flood came. Nuh took the believers and a pair of each kind of animal on the ship.", "Phir badi toofan aayi. Nuh (AS) ne momino aur har qism ke janwar ka jodi kashti mein bitha liya."),
      b("The believers were saved. Later the ship rested on a mountain.", "Iman walon ko bacha liya gaya. Baad mein kashti ek pahaad par thehri."),
    ],
    moral: b("Be patient and trust Allah, even if people laugh at you.", "Sabr karo aur Allah par bharosa rakho, chahe log hanse."),
    src: "Qur'an 11:25-48",
    quiz: [
      { q: b("What did Allah tell Nuh to build?", "Allah ne Nuh (AS) ko kya banane ko kaha?"), o: [b("A ship", "Kashti"), b("A house", "Ghar"), b("A wall", "Deewar")], a: 0 },
      { q: b("Who was saved?", "Kaun bachaye gaye?"), o: [b("The believers", "Iman wale"), b("Only the animals", "Sirf janwar"), b("Nobody", "Koi nahi")], a: 0 },
    ],
  },
  {
    id: "ibrahim", icon: "🔥", title: b("Ibrahim and the fire", "Ibrahim (AS) aur aag"),
    paras: [
      b("Ibrahim (AS) saw that his people prayed to statues that could not hear or speak.", "Ibrahim (AS) ne dekha ki unki qaum aise but pujti hai jo na sunte hain na bolte hain."),
      b("He asked them: 'Why do you worship what cannot help you?'", "Unhone poochha: 'Aise ki ibadat kyun karte ho jo tumhari madad nahi kar sakte?'"),
      b("They became angry and made a huge fire to throw him in.", "Wo naraaz hue aur bahut badi aag jalayi taaki unhe usme daal dein."),
      b("Ibrahim trusted Allah completely. Allah said: 'O fire, be cool and safe for Ibrahim.'", "Ibrahim (AS) ne Allah par poora bharosa kiya. Allah ne kaha: 'Ae aag, Ibrahim par thandi aur salamati ban ja.'"),
      b("The fire did not hurt him at all.", "Aag ne unhe bilkul nuksan nahi pahunchaya."),
    ],
    moral: b("Allah protects those who trust Him and stand for the truth.", "Jo Allah par bharosa kare aur sach ke saath khada rahe, Allah uski hifazat karta hai."),
    src: "Qur'an 21:51-70",
    quiz: [
      { q: b("What did Allah say to the fire?", "Allah ne aag se kya kaha?"), o: [b("Be cool and safe", "Thandi aur salamati ban ja"), b("Burn more", "Aur jal"), b("Go away", "Chali ja")], a: 0 },
      { q: b("Ibrahim trusted…", "Ibrahim (AS) ne bharosa kiya…"), o: [b("Allah", "Allah par"), b("The statues", "Buton par"), b("The king", "Badshah par")], a: 0 },
    ],
  },
  {
    id: "yunus", icon: "🐋", title: b("Yunus and the whale", "Yunus (AS) aur machhli"),
    paras: [
      b("Prophet Yunus (AS) called his people to Allah, but they did not listen. He left the town feeling upset.", "Yunus (AS) ne apni qaum ko Allah ki taraf bulaya, lekin unhone nahi suna. Wo dukhi hokar shehar se chale gaye."),
      b("He boarded a ship. In the sea, he was thrown into the water and a big fish swallowed him.", "Wo kashti mein sawar hue. Samundar mein unhe paani mein daal diya gaya aur ek badi machhli ne nigal liya."),
      b("In the darkness, Yunus called out to Allah: 'There is no god but You. Glory to You. I was among the wrongdoers.'", "Andhere mein Yunus (AS) ne Allah ko pukara: 'Tere siwa koi ilah nahi. Tu paak hai. Beshak main zalimon mein se tha.'"),
      b("Allah heard his dua and saved him. His people later believed.", "Allah ne dua suni aur unhe bacha liya. Baad mein unki qaum iman le aayi."),
    ],
    moral: b("In any trouble, call on Allah. He hears us even in the deepest dark.", "Kisi bhi museebat mein Allah ko pukaro. Wo gehre andhere mein bhi sunta hai."),
    src: "Qur'an 21:87-88, 37:139-148",
    quiz: [
      { q: b("Where was Yunus when he made dua?", "Dua karte waqt Yunus (AS) kahan the?"), o: [b("Inside a big fish", "Badi machhli ke andar"), b("In a cave", "Ghaar mein"), b("On a mountain", "Pahaad par")], a: 0 },
      { q: b("Allah ___ his dua.", "Allah ne unki dua…"), o: [b("heard", "suni"), b("ignored", "nazarandaz ki")], a: 0 },
    ],
  },
  {
    id: "musa", icon: "👶", title: b("Baby Musa and the river", "Nanhe Musa (AS) aur nadi"),
    paras: [
      b("The ruler Firaun was unjust to the Bani Israel. Allah inspired Musa's mother to place her baby in a basket on the river.", "Firaun Bani Israel par zulm karta tha. Allah ne Musa (AS) ki ammi ke dil mein daala ki bachche ko tokri mein daal kar nadi mein chhod dein."),
      b("The river carried the basket to Firaun's palace. His wife loved the baby and kept him.", "Nadi tokri ko Firaun ke mahal tak le gayi. Uski biwi ko bachche se pyar ho gaya aur usne use rakh liya."),
      b("The baby would not drink from anyone. Musa's sister suggested a woman who could feed him: his own mother.", "Bachcha kisi ka doodh nahi peeta tha. Musa (AS) ki behen ne ek aurat batayi jo pila sake: unki apni ammi."),
      b("So Allah returned Musa to his mother, as He promised, so her eyes would be happy.", "Isi tarah Allah ne apna waada poora kiya aur Musa (AS) ko ammi ke paas lauta diya, taaki unki aankhein thandi hon."),
    ],
    moral: b("Allah's promise is true. He takes care of those who trust Him.", "Allah ka waada sacha hai. Wo apne bharosa karne walon ki hifazat karta hai."),
    src: "Qur'an 28:7-13",
    quiz: [
      { q: b("Where did Musa's mother put him?", "Musa (AS) ki ammi ne unhe kahan rakha?"), o: [b("In a basket on the river", "Nadi mein tokri mein"), b("On a mountain", "Pahaad par"), b("In a tent", "Khaime mein")], a: 0 },
      { q: b("Who did Allah return him to?", "Allah ne unhe kis ke paas lautaya?"), o: [b("His mother", "Ammi ke paas"), b("His uncle", "Chacha ke paas"), b("A king", "Badshah ke paas")], a: 0 },
    ],
  },
  {
    id: "yusuf", icon: "🌟", title: b("Yusuf forgives his brothers", "Yusuf (AS) ne bhaiyon ko maaf kiya"),
    paras: [
      b("Little Yusuf (AS) saw a dream of eleven stars, the sun and the moon bowing to him. His father Yaqub (AS) told him to keep it a secret.", "Nanhe Yusuf (AS) ne khwab dekha: gyarah sitare, suraj aur chaand unhe sajda kar rahe hain. Walid Yaqub (AS) ne use raaz rakhne ko kaha."),
      b("His older brothers were jealous and threw him into a well. A caravan found him.", "Bade bhaiyon ko jalan hui aur unhone unhe kunwein mein daal diya. Ek qafila unhe nikal le gaya."),
      b("Yusuf went through hard times but stayed honest and patient. Allah raised him to a high position in Egypt.", "Yusuf (AS) ne mushkilein jheli lekin imandar aur sabr wale rahe. Allah ne unhe Misr mein ooncha maqam diya."),
      b("Years later his brothers came to him for help. They did not recognise him.", "Saalon baad bhai madad maangne aaye. Unhone unhe pehchana nahi."),
      b("Yusuf said: 'There is no blame on you today. May Allah forgive you.' He forgave them.", "Yusuf (AS) ne kaha: 'Aaj tum par koi malamat nahi. Allah tumhe maaf kare.' Unhone maaf kar diya."),
    ],
    moral: b("Be patient and forgive. Forgiving is a sign of a strong heart.", "Sabr karo aur maaf kar do. Maaf karna mazboot dil ki nishani hai."),
    src: "Qur'an, Surah Yusuf (12)",
    quiz: [
      { q: b("What did Yusuf do when his brothers came?", "Bhai aaye to Yusuf (AS) ne kya kiya?"), o: [b("Forgave them", "Maaf kar diya"), b("Punished them", "Saza di"), b("Sent them away", "Wapas bhej diya")], a: 0 },
      { q: b("Where did Allah raise Yusuf to a high position?", "Allah ne Yusuf (AS) ko kahan ooncha maqam diya?"), o: [b("Egypt", "Misr"), b("Makkah", "Makkah"), b("Syria", "Shaam")], a: 0 },
    ],
  },
  {
    id: "ant", icon: "🐜", title: b("Sulayman and the ant", "Sulayman (AS) aur cheenti"),
    paras: [
      b("Prophet Sulayman (AS) was a king. Allah gave him power over the wind, and he could understand animals and birds.", "Sulayman (AS) badshah the. Allah ne unhe hawa par ikhtiyar diya aur wo janwaron aur parindon ki baat samajhte the."),
      b("One day his army was marching by a valley of ants.", "Ek din unki fauj cheentiyon ki ek waadi se guzar rahi thi."),
      b("An ant said: 'O ants, go into your homes, so Sulayman and his soldiers do not crush you without noticing.'", "Ek cheenti ne kaha: 'Ae cheentiyo, apne ghar mein ghus jao, kahin Sulayman aur unki fauj tumhe bekhabari mein kuchal na de.'"),
      b("Sulayman smiled and said: 'My Lord, help me to be thankful for Your blessings.'", "Sulayman (AS) muskuraye aur kaha: 'Mere Rab, mujhe tofeeq de ki main teri nematon ka shukr ada karoon.'"),
    ],
    moral: b("Even the powerful should be kind and thankful. Even the smallest creature matters to Allah.", "Taqatwar ko bhi narm aur shukr guzar hona chahiye. Allah ke liye chhota jaandar bhi ahem hai."),
    src: "Qur'an 27:17-19",
    quiz: [
      { q: b("What did the ant warn the other ants about?", "Cheenti ne baaqi cheentiyon ko kis baat se khabardar kiya?"), o: [b("The army passing by", "Guzarti hui fauj"), b("Rain", "Baarish"), b("A bird", "Ek parinda")], a: 0 },
      { q: b("How did Sulayman respond?", "Sulayman (AS) ne kya kiya?"), o: [b("Smiled and thanked Allah", "Muskuraye aur shukr kiya"), b("Ignored it", "Nazarandaz kiya"), b("Got angry", "Gussa hue")], a: 0 },
    ],
  },
  {
    id: "dog", icon: "💧", title: b("The man and the thirsty dog", "Aadmi aur pyasa kutta"),
    paras: [
      b("The Prophet ﷺ told a true story from the past.", "Nabi ﷺ ne pichhle zamane ka ek sacha waqia sunaya."),
      b("A man was walking on a hot road and became very thirsty. He found a well and drank water.", "Ek aadmi garm raaste par chalte hue bahut pyasa hua. Use kunwan mila aur usne paani piya."),
      b("Then he saw a dog panting and licking the wet earth because of thirst.", "Phir usne ek kutte ko dekha jo pyaas se haanp raha tha aur geeli mitti chaat raha tha."),
      b("The man felt pity. He went down the well, filled his shoe with water, held it in his mouth, climbed up and gave the dog a drink.", "Use tars aaya. Wo kunwein mein utra, apna joota paani se bhara, munh mein pakda, upar chadha aur kutte ko paani pilaya."),
      b("Allah was pleased with him and forgave his sins. The Companions asked: 'Is there reward in kindness to animals?' The Prophet ﷺ said: 'Yes, in every living thing there is a reward.'", "Allah us se raazi hua aur uske gunah maaf kar diye. Sahaba ne poochha: 'Kya janwaron ke saath bhalai mein bhi sawab hai?' Nabi ﷺ ne farmaya: 'Haan, har jaandar mein sawab hai.'"),
    ],
    moral: b("Be kind to every creature. A small kindness can be a big reward.", "Har jaandar ke saath narmi karo. Chhoti bhalai ka bada ajr ho sakta hai."),
    src: "Sahih al-Bukhari 2363, Sahih Muslim 2244",
    quiz: [
      { q: b("What did the man use to carry water?", "Aadmi ne paani laane ke liye kya istemal kiya?"), o: [b("His shoe", "Apna joota"), b("A bucket", "Baalti"), b("His hands", "Haath")], a: 0 },
      { q: b("What did the Prophet ﷺ say about kindness to animals?", "Nabi ﷺ ne janwaron ke saath bhalai ke baare mein kya farmaya?"), o: [b("There is reward in it", "Isme sawab hai"), b("It is not important", "Ye ahem nahi"), b("Only for pets", "Sirf paltu janwar ke liye")], a: 0 },
    ],
  },
];
void same;
