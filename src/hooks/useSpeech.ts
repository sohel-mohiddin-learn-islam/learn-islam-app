import { useState, useCallback } from 'react';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { romanToScript } from '@/lib/romanTts';

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);

  const speak = useCallback(async (text: string, lang: 'en' | 'roman-hindi' | 'roman-telugu' | 'ar' | 'hi-script' | 'te-script' = 'en', vol?: number, rt?: number) => {
    let langCode = 'en-US';
    if (lang === 'roman-hindi') langCode = 'hi-IN';
    if (lang === 'roman-telugu' || lang === 'te-script') langCode = 'te-IN';
    if (lang === 'hi-script') langCode = 'hi-IN';
    if (lang === 'ar') langCode = 'ar-SA';

    // Roman letters are read with English sounds; in Devanagari / Telugu script the phone voice sounds natural
    if (lang === 'roman-hindi') text = romanToScript(text, 'hi');
    if (lang === 'roman-telugu') text = romanToScript(text, 'te');

    try {
      await TextToSpeech.stop();
    } catch {}

    setIsSpeaking(true);
    try {
      await TextToSpeech.speak({
        text,
        lang: langCode,
        rate: rt !== undefined ? rt : rate,
        volume: vol !== undefined ? vol : volume,
        pitch: 1.0,
        category: 'ambient',
      });
    } catch {
      // TTS not available or failed — fail silently
    } finally {
      setIsSpeaking(false);
    }
  }, [volume, rate]);

  const stop = useCallback(async () => {
    try {
      await TextToSpeech.stop();
    } catch {}
    setIsSpeaking(false);
  }, []);

  return { speak, stop, isSpeaking, volume, setVolume, rate, setRate };
}
