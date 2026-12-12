import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoryLanguage } from '../types/story';

export type AmbientSoundMode = 'off' | 'rain' | 'crickets';

export interface CloudTtsProvider {
  synthesize: (text: string, language: StoryLanguage) => Promise<string>;
}

interface UseStoryAudioOptions {
  language: StoryLanguage;
  cloudTtsProvider?: CloudTtsProvider;
}

/**
 * Voice Read-Aloud + Nature Ambient Audio Hook (Zero Musical Instruments).
 * Uses browser SpeechSynthesis with natural voice picking and a clean
 * modular CloudTtsProvider interface for future Gemini/OpenAI TTS upgrades.
 */
export function useStoryAudio({ language, cloudTtsProvider }: UseStoryAudioOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState<number>(0.95);
  const [ambientMode, setAmbientMode] = useState<AmbientSoundMode>('off');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientNodesRef = useRef<{ stop: () => void } | null>(null);
  const cloudAudioRef = useRef<HTMLAudioElement | null>(null);

  const isSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSpeechSupported) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
        setSelectedVoiceUri((prev) => {
          if (prev && available.some((v) => v.voiceURI === prev)) return prev;
          const preferred =
            available.find((v) =>
              /natural|samantha|daniel|google uk english female|aria|jenny/i.test(v.name)
            ) ||
            available.find((v) => v.lang.startsWith('en')) ||
            available[0];
          return preferred?.voiceURI || '';
        });
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSpeechSupported]);

  const stopNarration = useCallback(() => {
    if (cloudAudioRef.current) {
      cloudAudioRef.current.pause();
      cloudAudioRef.current = null;
    }
    if (isSpeechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
  }, [isSpeechSupported]);

  const speak = useCallback(
    async (text: string) => {
      setAudioError(null);
      stopNarration();
      const cleanText = text.trim();
      if (!cleanText) return;

      if (cloudTtsProvider) {
        try {
          const audioUrl = await cloudTtsProvider.synthesize(cleanText, language);
          const audio = new Audio(audioUrl);
          audio.playbackRate = rate;
          cloudAudioRef.current = audio;
          setIsSpeaking(true);
          audio.onended = () => {
            setIsSpeaking(false);
            setIsPaused(false);
          };
          audio.onerror = () => {
            setAudioError('Could not play audio narration.');
            setIsSpeaking(false);
          };
          await audio.play();
          return;
        } catch {
          // Gracefully fall back to browser SpeechSynthesis
        }
      }

      if (!isSpeechSupported) {
        setAudioError('Voice read-aloud is not supported in this browser.');
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceUri);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.rate = rate;
      utterance.pitch = 1.02;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setIsPaused(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [cloudTtsProvider, isSpeechSupported, language, rate, selectedVoiceUri, stopNarration, voices]
  );

  const togglePauseResume = useCallback(() => {
    if (cloudAudioRef.current) {
      if (cloudAudioRef.current.paused) {
        cloudAudioRef.current.play();
        setIsPaused(false);
      } else {
        cloudAudioRef.current.pause();
        setIsPaused(true);
      }
      return;
    }

    if (!isSpeechSupported) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isSpeechSupported]);

  // Pure Web Audio API Nature Ambience (Soft Rain / Night Crickets — Zero Music)
  const stopAmbient = useCallback(() => {
    if (ambientNodesRef.current) {
      ambientNodesRef.current.stop();
      ambientNodesRef.current = null;
    }
  }, []);

  const startAmbient = useCallback(
    (mode: AmbientSoundMode) => {
      stopAmbient();
      if (mode === 'off' || typeof window === 'undefined') return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      if (mode === 'rain') {
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.03 * white) / 1.03;
          lastOut = data[i];
          data[i] *= 1.8;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 850;
        filter.Q.value = 0.45;

        const gain = ctx.createGain();
        gain.gain.value = 0.06;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();

        ambientNodesRef.current = {
          stop: () => {
            try {
              source.stop();
              source.disconnect();
            } catch {
              // ignore
            }
          },
        };
      } else if (mode === 'crickets') {
        let timerId: number | null = null;
        const masterGain = ctx.createGain();
        masterGain.gain.value = 0.03;
        masterGain.connect(ctx.destination);

        const chirp = () => {
          if (ctx.state === 'closed') return;
          const now = ctx.currentTime;
          for (let pulse = 0; pulse < 3; pulse++) {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 3950 + Math.random() * 140;
            const start = now + pulse * 0.055;
            env.gain.setValueAtTime(0.0001, start);
            env.gain.exponentialRampToValueAtTime(0.5, start + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, start + 0.042);
            osc.connect(env);
            env.connect(masterGain);
            osc.start(start);
            osc.stop(start + 0.045);
          }
        };

        chirp();
        timerId = window.setInterval(chirp, 1850);

        ambientNodesRef.current = {
          stop: () => {
            if (timerId !== null) window.clearInterval(timerId);
            try {
              masterGain.disconnect();
            } catch {
              // ignore
            }
          },
        };
      }
    },
    [stopAmbient]
  );

  const changeAmbientMode = useCallback(
    (mode: AmbientSoundMode) => {
      setAmbientMode(mode);
      if (mode === 'off') {
        stopAmbient();
      } else {
        startAmbient(mode);
      }
    },
    [startAmbient, stopAmbient]
  );

  useEffect(() => {
    return () => {
      stopNarration();
      stopAmbient();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, [stopAmbient, stopNarration]);

  return {
    isSpeaking,
    isPaused,
    rate,
    setRate,
    ambientMode,
    changeAmbientMode,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    isSpeechSupported,
    audioError,
    speak,
    stopNarration,
    togglePauseResume,
  };
}
