import { useState, useEffect, useCallback, useRef } from 'react';
import PageHero from "@/components/PageHero";
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Search } from 'lucide-react';
import { useSpeech } from '@/hooks/useSpeech';
import { AudioButton } from '@/components/AudioButton';
import { ExplainButton } from '@/components/Explain';
import { IslamicDivider } from '@/components/IslamicDivider';
import OfflineBar from '@/components/OfflineBar';
import { cachedJson } from '@/lib/offline';
import ShareCardSheet from '@/components/ShareCardSheet';
import type { CardInput } from '@/lib/shareCard';

const GOLD = '#D4AF37';

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

interface Verse {
  number: number;
  arabic: string;
  transliteration: string;
  english: string;
  tafsir: string;
}

interface Edition { identifier: string; language: string; name: string; englishName: string; format: string; type: string }
const API = 'https://api.alquran.cloud/v1';
const RTL_LANGS = ['ur', 'ar', 'fa', 'ps', 'sd', 'ku', 'ug', 'dv'];
const PREFERRED = ['en', 'hi', 'ur', 'bn', 'ta', 'ml', 'te', 'id', 'tr', 'fr', 'es', 'ru'];
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lset = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

const ARABIC_EDITION = 'quran-uthmani';
const TRANSLITERATION_EDITION = 'en.transliteration';
const TRANSLATION_EDITION = 'en.sahih';

export default function Surahs() {
  const { speak, stop, isSpeaking, volume, setVolume } = useSpeech();

  const [surahList, setSurahList] = useState<SurahMeta[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);

  const [selectedNumber, setSelectedNumber] = useState<number>(1);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [versesLoading, setVersesLoading] = useState(false);
  const [versesError, setVersesError] = useState(false);

  const [speaking, setSpeaking] = useState(false);
  const [search, setSearch] = useState('');

  // translation / tafsir / reciter choices (remembered on the phone)
  const [editions, setEditions] = useState<Edition[]>([]);
  const [trEd, setTrEd] = useState(ls('li_qtr', TRANSLATION_EDITION));
  const [tfEd, setTfEd] = useState(ls('li_qtf', ''));
  const [recEd, setRecEd] = useState(ls('li_qrec', 'ar.alafasy'));
  const [playIdx, setPlayIdx] = useState<number | null>(null);
  const [playBusy, setPlayBusy] = useState(false);
  const [playErr, setPlayErr] = useState('');
  const [card, setCard] = useState<CardInput | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlsRef = useRef<string[]>([]);
  const idxRef = useRef(0);
  useEffect(() => { cachedJson(`${API}/edition`).then(d => setEditions(d?.data || [])).catch(() => {}); }, []);
  const translations = editions.filter(e => e.type === 'translation' && e.format === 'text').sort((a, b) => { const ia = PREFERRED.indexOf(a.language), ib = PREFERRED.indexOf(b.language); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.englishName.localeCompare(b.englishName); });
  const tafsirs = editions.filter(e => e.type === 'tafsir');
  const reciters = editions.filter(e => e.format === 'audio' && e.type === 'versebyverse' && e.language === 'ar');
  const trLang = (editions.find(e => e.identifier === trEd)?.language) || trEd.split('.')[0];
  const tfLang = (editions.find(e => e.identifier === tfEd)?.language) || tfEd.split('.')[0];

  // Load the list of all 114 surahs once.
  useEffect(() => {
    cachedJson('https://api.alquran.cloud/v1/surah')
      .then(data => {
        if (data?.data) {
          setSurahList(data.data);
        } else {
          setListError(true);
        }
      })
      .catch(() => setListError(true))
      .finally(() => setListLoading(false));
  }, []);

  const loadSurah = useCallback((number: number) => {
    setVersesLoading(true);
    setVersesError(false);
    stop();
    setSpeaking(false);

    Promise.all([
      cachedJson(`https://api.alquran.cloud/v1/surah/${number}/${ARABIC_EDITION}`),
      cachedJson(`https://api.alquran.cloud/v1/surah/${number}/${TRANSLITERATION_EDITION}`),
      cachedJson(`https://api.alquran.cloud/v1/surah/${number}/${trEd}`),
      tfEd ? cachedJson(`https://api.alquran.cloud/v1/surah/${number}/${tfEd}`).catch(() => null) : Promise.resolve(null),
    ])
      .then(([arabicRes, translitRes, translationRes, tafsirRes]) => {
        const arabicAyahs = arabicRes?.data?.ayahs;
        const translitAyahs = translitRes?.data?.ayahs;
        const translationAyahs = translationRes?.data?.ayahs;

        if (!arabicAyahs || !translationAyahs) {
          setVersesError(true);
          return;
        }

        const combined: Verse[] = arabicAyahs.map((a: any, i: number) => ({
          number: a.numberInSurah,
          arabic: a.text,
          transliteration: translitAyahs?.[i]?.text ?? '',
          english: translationAyahs[i]?.text ?? '',
          tafsir: tafsirRes?.data?.ayahs?.[i]?.text ?? '',
        }));
        setVerses(combined);
      })
      .catch(() => setVersesError(true))
      .finally(() => setVersesLoading(false));
  }, [stop, trEd, tfEd]);

  useEffect(() => {
    loadSurah(selectedNumber);
  }, [selectedNumber, loadSurah]);

  // ---- verse by verse recitation with the current verse highlighted ----
  const stopAudio = useCallback(() => { const a = audioRef.current; if (a) { a.onended = null; a.pause(); } setPlayIdx(null); setPlayBusy(false); }, []);
  useEffect(() => () => stopAudio(), [stopAudio]);
  useEffect(() => { stopAudio(); urlsRef.current = []; }, [selectedNumber, recEd, stopAudio]);
  const playAt = (i: number) => {
    const urls = urlsRef.current; if (i >= urls.length) { stopAudio(); return; }
    idxRef.current = i; setPlayIdx(i);
    if (!audioRef.current) audioRef.current = new Audio();
    const a = audioRef.current; a.onended = () => playAt(i + 1); a.onerror = () => { setPlayErr('Could not play. Audio needs internet.'); stopAudio(); }; a.src = urls[i]; a.play().catch(() => { setPlayErr('Could not play. Audio needs internet.'); stopAudio(); });
    document.getElementById(`v-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const recite = async (from = 0) => {
    setPlayErr(''); stop(); setSpeaking(false);
    if (playIdx !== null && from === 0) { stopAudio(); return; }
    try { if (urlsRef.current.length === 0) { setPlayBusy(true); const d = await cachedJson(`${API}/surah/${selectedNumber}/${recEd}`); urlsRef.current = (d?.data?.ayahs || []).map((x: any) => x.audio).filter(Boolean); setPlayBusy(false); } if (urlsRef.current.length === 0) { setPlayErr('This reciter has no audio for this surah.'); return; } playAt(from); }
    catch { setPlayBusy(false); setPlayErr('Could not load the recitation. Check your internet.'); }
  };

  const selected = surahList.find(s => s.number === selectedNumber);

  const handleSpeak = () => {
    if (speaking && isSpeaking) {
      stop();
      setSpeaking(false);
      return;
    }
    stop();
    const text = verses.map(v => `${v.transliteration}. ${v.english}`).join(' ');
    speak(text, 'en');
    setSpeaking(true);
  };

  const filteredList = search.trim()
    ? surahList.filter(s =>
        s.englishName.toLowerCase().includes(search.toLowerCase()) ||
        s.englishNameTranslation.toLowerCase().includes(search.toLowerCase()) ||
        String(s.number).includes(search)
      )
    : surahList;

  // Bismillah is recited at the start of every surah except Al-Fatiha (1, already contains it) and At-Tawbah (9).
  const showBismillah = selectedNumber !== 1 && selectedNumber !== 9;

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <PageHero tone="emerald" title="The Holy Qur'an" arabic="القرآن الكريم" subtitle="All 114 surahs, with Arabic text, transliteration, and translation." />
      <OfflineBar />

      <IslamicDivider />

      <div className="mt-8 flex flex-col md:flex-row gap-6">
        {/* Sidebar list */}
        <aside className="md:w-64 shrink-0">
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search surah..."
              className="w-full bg-muted text-foreground text-sm rounded-lg pl-9 pr-3 py-2 border border-border font-sans"
            />
          </div>

          {listLoading && (
            <p className="text-sm text-muted-foreground font-sans px-1">Loading surah list…</p>
          )}
          {listError && (
            <p className="text-sm text-red-500 font-sans px-1">Couldn't load the surah list. Check your connection.</p>
          )}

          <div className="space-y-1 max-h-[60vh] md:max-h-[70vh] overflow-y-auto">
            {filteredList.map(s => (
              <button
                key={s.number}
                onClick={() => setSelectedNumber(s.number)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center gap-3 ${
                  selectedNumber === s.number
                    ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                    : 'text-foreground/70 hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="text-xs text-muted-foreground w-6 font-mono shrink-0">{s.number}</span>
                <div className="flex-1 min-w-0">
                  <span className="block text-sm font-sans leading-tight truncate">{s.englishName}</span>
                  <span className="block text-xs text-muted-foreground truncate">
                    {s.englishNameTranslation} · {s.numberOfAyahs} verse{s.numberOfAyahs !== 1 ? 's' : ''}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedNumber}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.25 }}
            className="flex-1 min-w-0"
          >
            {selected && (
              <div className="bg-card border border-border rounded-2xl p-6 mb-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full font-sans ${
                        selected.revelationType === 'Meccan'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                      }`}>{selected.revelationType === 'Meccan' ? 'Makki' : 'Madani'}</span>
                      <span className="text-xs text-muted-foreground font-sans">
                        {selected.numberOfAyahs} verse{selected.numberOfAyahs !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold font-serif text-primary">{selected.englishName}</h2>
                    <p className="text-muted-foreground font-sans text-sm mt-1 leading-relaxed">
                      {selected.englishNameTranslation}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-3">
                    <p className="text-2xl font-serif text-right" dir="rtl" style={{ fontFamily: "'Amiri', serif", color: GOLD }}>
                      {selected.name}
                    </p>
                    {verses.length > 0 && (
                      <div onClick={e => e.stopPropagation()}>
                        <AudioButton
                          onClick={handleSpeak}
                          onStop={() => { stop(); setSpeaking(false); }}
                          isSpeaking={speaking && isSpeaking}
                          volume={volume}
                          onVolumeChange={setVolume}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {selected && (
              <div className="bg-card border border-border rounded-2xl p-4 mb-6 space-y-3">
                <div className="flex items-center gap-2">
                  <button onClick={() => recite(0)} disabled={playBusy || verses.length === 0} className="rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold disabled:opacity-50">
                    {playBusy ? 'Loading…' : playIdx !== null ? '■ Stop recitation' : '🎧 Listen to the surah'}
                  </button>
                  {playIdx !== null && <span className="text-xs text-muted-foreground">Verse {playIdx + 1} of {verses.length}</span>}
                </div>
                {playErr && <p className="text-xs text-red-500">{playErr}</p>}
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <label className="block"><span className="text-xs text-muted-foreground">Reciter</span>
                    <select value={recEd} onChange={e => { setRecEd(e.target.value); lset('li_qrec', e.target.value); }} className="w-full bg-muted rounded-lg px-3 py-2 border border-border">
                      {!reciters.some(r => r.identifier === recEd) && <option value={recEd}>{recEd}</option>}
                      {reciters.map(r => <option key={r.identifier} value={r.identifier}>{r.englishName}</option>)}
                    </select></label>
                  <label className="block"><span className="text-xs text-muted-foreground">Translation language</span>
                    <select value={trEd} onChange={e => { setTrEd(e.target.value); lset('li_qtr', e.target.value); }} className="w-full bg-muted rounded-lg px-3 py-2 border border-border">
                      {!translations.some(t => t.identifier === trEd) && <option value={trEd}>{trEd}</option>}
                      {translations.map(t => <option key={t.identifier} value={t.identifier}>{t.language.toUpperCase()} · {t.englishName}</option>)}
                    </select></label>
                  <label className="block"><span className="text-xs text-muted-foreground">Tafsir (explanation)</span>
                    <select value={tfEd} onChange={e => { setTfEd(e.target.value); lset('li_qtf', e.target.value); }} className="w-full bg-muted rounded-lg px-3 py-2 border border-border">
                      <option value="">Off</option>
                      {tafsirs.map(t => <option key={t.identifier} value={t.identifier}>{t.language.toUpperCase()} · {t.englishName}</option>)}
                    </select></label>
                </div>
              </div>
            )}

            {showBismillah && !versesLoading && verses.length > 0 && (
              <div className="text-center mb-4">
                <p className="text-xl font-serif text-primary/80" dir="rtl" style={{ fontFamily: "'Amiri', serif" }}>
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <p className="text-xs text-muted-foreground font-sans mt-0.5 italic">Bismillahir rahmanir raheem</p>
              </div>
            )}

            {versesLoading && (
              <div className="text-center py-16">
                <p className="text-muted-foreground font-sans">Loading verses…</p>
              </div>
            )}

            {versesError && (
              <div className="text-center py-16">
                <p className="text-red-500 font-sans mb-3">Couldn't load this surah.</p>
                <button
                  onClick={() => loadSurah(selectedNumber)}
                  className="text-sm text-primary underline font-sans"
                >
                  Tap to retry
                </button>
              </div>
            )}

            {!versesLoading && !versesError && (
              <div className="space-y-4">
                {verses.map((verse, vi) => (
                  <div
                    key={verse.number}
                    id={`v-${vi}`}
                    className={`bg-card border rounded-xl overflow-hidden transition-colors ${playIdx === vi ? 'border-primary ring-2 ring-primary/40 bg-primary/5' : 'border-border'}`}
                  >
                    <div className="p-4 bg-muted/20">
                      <div className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary font-sans shrink-0 mt-1">
                          {verse.number}
                        </span>
                        <p
                          className="flex-1 text-xl md:text-2xl font-serif leading-loose text-right"
                          dir="rtl"
                          style={{ fontFamily: "'Amiri', serif", color: GOLD }}
                        >
                          {verse.arabic}
                        </p>
                      </div>
                    </div>

                    {verse.transliteration && (
                      <div className="px-4 py-2 border-t border-border/50">
                        <p className="text-sm font-sans text-foreground/70 italic leading-relaxed">{verse.transliteration}</p>
                      </div>
                    )}

                    <div className="px-4 pb-4 pt-1">
                      <p className="text-base font-sans text-foreground/90 leading-relaxed" dir={RTL_LANGS.includes(trLang) ? 'rtl' : 'ltr'}>{verse.english}</p>
                      {verse.tafsir && <p className="mt-2 text-sm font-sans text-foreground/70 leading-relaxed border-t border-border/50 pt-2" dir={RTL_LANGS.includes(tfLang) ? 'rtl' : 'ltr'}><span className="text-xs font-semibold text-primary">Tafsir · </span>{verse.tafsir}</p>}
                      <div className="flex gap-4 mt-2 text-xs text-primary">
                        <button onClick={() => recite(vi)}>▶ Play from here</button>
                        <button onClick={() => setCard({ arabic: verse.arabic, text: verse.english, source: `Qur'an ${selectedNumber}:${verse.number}` })}>🖼 Picture</button>
                        <ExplainButton mode="ayah" text={verse.english} refText={`Qur'an ${selectedNumber}:${verse.number}`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!versesLoading && !versesError && verses.length > 0 && (
              <div className="mt-6 bg-primary/5 border border-primary/20 rounded-2xl p-5 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary shrink-0" />
                <p className="text-sm font-sans text-foreground/70">
                  Text provided by the Al Quran Cloud API.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {card && <ShareCardSheet card={card} onClose={() => setCard(null)} />}
    </div>
  );
}
