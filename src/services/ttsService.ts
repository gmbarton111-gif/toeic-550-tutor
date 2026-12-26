import type { AccentCode } from '../types/toeic';

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  accent: AccentCode = 'en-US',
  rate = 0.9,
  onEnd?: () => void
): boolean {
  if (!isTtsSupported() || !text.trim()) return false;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.rate = Math.min(1.4, Math.max(0.6, rate));

  const voices = window.speechSynthesis.getVoices();
  const exactVoice = voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase());
  const prefixVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (exactVoice) utterance.voice = exactVoice;
  else if (prefixVoice) utterance.voice = prefixVoice;

  if (onEnd) {
    utterance.onend = () => onEnd();
    utterance.onerror = () => onEnd();
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function playAudioUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const audio = new Audio(url);
      audio.onended = () => resolve(true);
      audio.onerror = () => resolve(false);
      audio.play().catch(() => resolve(false));
    } catch {
      resolve(false);
    }
  });
}
