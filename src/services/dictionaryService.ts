import type { DictionaryInfo } from '../types/toeic';

const cache = new Map<string, DictionaryInfo | null>();

export async function lookupWord(word: string): Promise<DictionaryInfo | null> {
  const clean = word.trim().toLowerCase().split(/[\s/;]+/)[0];
  if (!clean) return null;
  if (cache.has(clean)) return cache.get(clean) ?? null;

  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
    if (!res.ok) {
      cache.set(clean, null);
      return null;
    }
    const data = await res.json();
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) {
      cache.set(clean, null);
      return null;
    }

    const phonetic =
      entry.phonetic ||
      entry.phonetics?.find((p: { text?: string }) => p.text)?.text ||
      undefined;

    const audioUrl =
      entry.phonetics?.find((p: { audio?: string }) => p.audio && p.audio.length > 0)?.audio ||
      undefined;

    const definitionEn =
      entry.meanings?.[0]?.definitions?.[0]?.definition || undefined;

    const info: DictionaryInfo = {
      word: clean,
      phonetic,
      audioUrl,
      definitionEn,
    };
    cache.set(clean, info);
    return info;
  } catch {
    return null;
  }
}
