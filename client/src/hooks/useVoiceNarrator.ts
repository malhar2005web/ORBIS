import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function pickBestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const preferred =
    voices.find((v) => /natural|online/i.test(v.name) && /^en/i.test(v.lang)) ??
    voices.find((v) => /google/i.test(v.name) && /^en/i.test(v.lang)) ??
    voices.find((v) => /en-IN|en-US|en-GB/i.test(v.lang)) ??
    voices[0];
  return preferred ?? null;
}

function splitIntoChunks(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [clean];
  const chunks: string[] = [];
  let buffer = '';
  for (const s of sentences) {
    if ((buffer + ' ' + s).length > 210 && buffer.length > 0) {
      chunks.push(buffer.trim());
      buffer = s;
    } else {
      buffer = buffer ? `${buffer} ${s}` : s;
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks;
}

export function useVoiceNarrator() {
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [listening, setListening] = useState(false);
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentText, setCurrentText] = useState('');
  const [rate, setRate] = useState(1.03);

  const sessionIdRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      sessionIdRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setPaused(false);
  }, []);

  const speak = useCallback(
    (text: string, title = 'EARTH//LIVE Voice') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const clean = text.trim();
      if (!clean) return;

      sessionIdRef.current += 1;
      const mySession = sessionIdRef.current;
      window.speechSynthesis.cancel();

      setCurrentTitle(title);
      setCurrentText(clean);
      setSpeaking(true);
      setPaused(false);

      const chunks = splitIntoChunks(clean);
      const voice = pickBestVoice();
      let idx = 0;

      const speakNext = () => {
        if (mySession !== sessionIdRef.current) return;
        if (idx >= chunks.length) {
          setSpeaking(false);
          setPaused(false);
          return;
        }
        const utt = new SpeechSynthesisUtterance(chunks[idx]);
        if (voice) utt.voice = voice;
        utt.rate = rate;
        utt.pitch = 1;
        utt.onend = () => {
          idx += 1;
          speakNext();
        };
        utt.onerror = () => {
          if (mySession === sessionIdRef.current) {
            setSpeaking(false);
            setPaused(false);
          }
        };
        window.speechSynthesis.speak(utt);
      };

      speakNext();
    },
    [rate]
  );

  const togglePause = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!speaking) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  }, [speaking, paused]);

  const startListening = useCallback((onTranscript: (text: string) => void) => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return false;

    recognitionRef.current?.stop();
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) onTranscript(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
    return true;
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  return {
    speaking,
    paused,
    listening,
    currentTitle,
    currentText,
    rate,
    setRate,
    speak,
    stop,
    togglePause,
    startListening,
    stopListening,
  };
}
