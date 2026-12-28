import { useEffect, useMemo, useRef, useState } from 'react';
import PageHero from "@/components/PageHero";
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNarrator, splitSentences } from '@/hooks/useNarrator';
import { GoldenText } from '@/components/GoldenText';
import { IslamicDivider } from '@/components/IslamicDivider';
import { sahabah } from '@/data/sahabah';

function renderHighlighted(text: string, highlights: string[]) {
  if (!highlights.length) return <span>{text}</span>;
  const escaped = highlights.map(h => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        highlights.includes(part) ? <GoldenText key={i}>{part}</GoldenText> : <span key={i}>{part}</span>
      )}
    </>
  );
}

export default function Sahabah() {
  const { language } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>(sahabah[0].id);
  const [filter, setFilter] = useState<'all' | 'male' | 'female'>('all');

  const filtered = sahabah.filter(s => filter === 'all' || s.gender === filter);
  const selected = sahabah.find(s => s.id === selectedId) ?? sahabah[0];

  const getStory = (s: typeof sahabah[0]) =>
    language === 'roman-hindi' ? s.storyRomanHindi
    : language === 'roman-telugu' ? s.storyRomanTelugu
    : s.storyEn;

  const nlang = language === 'roman-hindi' ? 'hi' : language === 'roman-telugu' ? 'te' : 'en';
  const parts = useMemo(() => splitSentences(getStory(selected)), [selected.id, language]);
  const nar = useNarrator(parts.map(p => p.t), nlang);
  const curRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => { if (nar.playing) curRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [nar.idx, nar.playing]);

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <PageHero tone="indigo" title="Companions of the Prophet" arabic="الصَّحَابَةُ الْكِرَام" subtitle={'The Prophet (SAW) said: "My companions are like stars — whichever of them you follow, you will be rightly guided."'} />

      <IslamicDivider />

      {/* Gender filter */}
      <div className="mt-8 flex gap-2 mb-6">
        {(['all', 'male', 'female'] as const).map(f => (
          <button
            key={f}
            data-testid={`filter-${f}`}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors capitalize ${
              filter === f ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:border-primary/50'
            }`}
          >
            {f === 'all' ? 'All Companions' : f === 'male' ? 'Male Sahabah' : 'Female Sahabiyyat'}
          </button>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <aside className="md:w-56 shrink-0">
          <div className="space-y-1">
            {filtered.map(s => (
              <button
                key={s.id}
                data-testid={`sahabi-${s.id}`}
                onClick={() => setSelectedId(s.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                  selectedId === s.id
                    ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                    : 'text-foreground/70 hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="block text-sm font-sans leading-tight">{s.nameEn.replace(' (RA)', '')}</span>
                <span className="block text-xs text-muted-foreground leading-tight mt-0.5 truncate">{s.titleEn.split(' — ')[0]}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedId}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.25 }}
            className="flex-1 min-w-0"
          >
            {/* Header card */}
            <div className="bg-card border border-border rounded-2xl p-6 mb-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold font-serif text-primary">{selected.nameEn}</h2>
                  <p className="text-muted-foreground font-sans text-sm mt-0.5">{selected.titleEn}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="text-2xl font-serif text-right" dir="rtl" style={{ fontFamily: "'Amiri', serif", color: '#D4AF37' }}>
                    {selected.nameAr}
                  </p>
                </div>
              </div>
            </div>

            {/* Story */}
            <div className="bg-card border border-border rounded-2xl p-6 mb-6">
              <div className="sticky top-14 z-10 -mx-2 mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-card/95 backdrop-blur border border-border px-3 py-2">
                <button onClick={nar.toggle} className="flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-sm font-semibold" aria-label={nar.playing ? 'Pause' : 'Listen'}>
                  {nar.playing ? <Pause size={15} /> : <Play size={15} />}{nar.playing ? 'Pause' : 'Listen'}
                </button>
                <button onClick={() => nar.jump(nar.idx - 1)} className="p-1.5 rounded-full border border-border" aria-label="Previous"><SkipBack size={15} /></button>
                <button onClick={() => nar.jump(nar.idx + 1)} className="p-1.5 rounded-full border border-border" aria-label="Next"><SkipForward size={15} /></button>
                <div className="ml-auto flex gap-1">
                  {[0.8, 0.95, 1.15].map(r => (
                    <button key={r} onClick={() => nar.setRate(r)} className={`px-2 py-1 rounded-full text-xs border ${Math.abs(nar.rate - r) < 0.01 ? 'bg-primary/10 border-primary text-primary font-semibold' : 'border-border text-muted-foreground'}`}>{r === 0.8 ? 'Slow' : r === 0.95 ? 'Normal' : 'Fast'}</button>
                  ))}
                </div>
                <div className="basis-full h-1 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${((nar.idx + (nar.playing ? 1 : 0)) / Math.max(1, parts.length)) * 100}%` }} /></div>
              </div>
              <div className="prose prose-sm max-w-none">
                {Array.from(new Set(parts.map(p => p.para))).map(pi => (
                  <p key={pi} className="text-base font-sans text-foreground/90 leading-relaxed mb-4 last:mb-0">
                    {parts.map((p, k) => p.para !== pi ? null : (
                      <span
                        key={k}
                        ref={k === nar.idx ? curRef : undefined}
                        onClick={() => nar.play(k)}
                        className={`rounded px-0.5 transition-colors cursor-pointer ${nar.playing && k === nar.idx ? 'bg-yellow-300/40 dark:bg-yellow-400/25' : ''}`}
                      >
                        {language === 'en' ? renderHighlighted(p.t, selected.highlights) : p.t}{' '}
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            </div>

            {/* Key lesson */}
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-primary font-sans uppercase tracking-wider">Key Lesson</span>
              </div>
              <p className="text-base font-sans text-foreground/90 leading-relaxed">{selected.keyLesson}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
