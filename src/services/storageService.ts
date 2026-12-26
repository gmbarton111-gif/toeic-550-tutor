import { createSeedVocab } from '../data/seedVocab';
import type { AppProgress, AppSettings, MistakeRecord, VocabCard } from '../types/toeic';
import { addDays, formatDateISO } from './srs';

const KEYS = {
  settings: 'toeic550_settings_v1',
  progress: 'toeic550_progress_v1',
  vocab: 'toeic550_vocab_v1',
  mistakes: 'toeic550_mistakes_v1',
};

export function createDefaultSettings(): AppSettings {
  return {
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    accent: 'en-US',
    speechRate: 0.9,
    phase: 1,
    targetExamDate: addDays(formatDateISO(new Date()), 365),
    dailyMinutes: 20,
  };
}

export function createDefaultProgress(): AppProgress {
  const today = formatDateISO(new Date());
  return {
    streakDays: 0,
    lastStudyDate: '',
    totalAnswered: 0,
    totalCorrect: 0,
    estimatedScore: 300,
    today: {
      date: today,
      vocabReviewed: 0,
      quizCompleted: 0,
      mistakesReviewed: 0,
    },
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): AppSettings {
  return { ...createDefaultSettings(), ...readJson<Partial<AppSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function loadProgress(): AppProgress {
  const loaded = { ...createDefaultProgress(), ...readJson<Partial<AppProgress>>(KEYS.progress, {}) };
  const today = formatDateISO(new Date());
  if (!loaded.today || loaded.today.date !== today) {
    loaded.today = {
      date: today,
      vocabReviewed: 0,
      quizCompleted: 0,
      mistakesReviewed: 0,
    };
  }
  return loaded;
}

export function saveProgress(progress: AppProgress): void {
  localStorage.setItem(KEYS.progress, JSON.stringify(progress));
}

export function loadVocab(): VocabCard[] {
  const list = readJson<VocabCard[]>(KEYS.vocab, []);
  if (!Array.isArray(list) || list.length === 0) {
    const seeded = createSeedVocab();
    saveVocab(seeded);
    return seeded;
  }
  return list;
}

export function saveVocab(vocab: VocabCard[]): void {
  localStorage.setItem(KEYS.vocab, JSON.stringify(vocab));
}

export function loadMistakes(): MistakeRecord[] {
  return readJson<MistakeRecord[]>(KEYS.mistakes, []);
}

export function saveMistakes(mistakes: MistakeRecord[]): void {
  localStorage.setItem(KEYS.mistakes, JSON.stringify(mistakes));
}

export function exportMistakesMarkdown(mistakes: MistakeRecord[], progress: AppProgress, settings: AppSettings): void {
  const today = formatDateISO(new Date());
  const lines: string[] = [
    `# TOEIC 550 錯題本與學習紀錄（${today}）`,
    '',
    `- **目前階段**：Phase ${settings.phase}`,
    `- **預估分數**：${progress.estimatedScore} / 990（目標 550）`,
    `- **連續學習**：${progress.streakDays} 天`,
    `- **累計作答**：${progress.totalAnswered} 題（答對率 ${progress.totalAnswered ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100) : 0}%）`,
    `- **收錄錯題**：${mistakes.length} 題`,
    '',
    '---',
    '',
  ];

  if (mistakes.length === 0) {
    lines.push('目前還沒有錯題紀錄，繼續保持！');
  } else {
    mistakes.forEach((m, i) => {
      const q = m.question;
      const picked = String.fromCharCode(65 + m.selectedIndex);
      const ans = String.fromCharCode(65 + q.answerIndex);
      lines.push(`## ${i + 1}. [${q.part.toUpperCase()}] ${q.grammarTag}`);
      if (q.passage) {
        lines.push('', `> ${q.passage.replace(/\n/g, '\n> ')}`);
      }
      if (q.audioText) {
        lines.push('', `**聽力稿**：${q.audioText}`);
      }
      lines.push('', `**題目**：${q.question}`, '');
      q.options.forEach((opt, idx) => {
        const label = String.fromCharCode(65 + idx);
        lines.push(`- ${label}. ${opt}`);
      });
      lines.push(
        '',
        `- **我的選擇**：${picked} ｜ **正確答案**：${ans} ｜ **狀態**：${m.reviewed ? '已複習' : '待複習'}`,
        `- **解析**：${q.explanationZh}`,
        `- **關鍵單字**：${q.keyVocab.join(', ')}`,
        '',
        '---',
        ''
      );
    });
  }

  downloadFile(`toeic-550-mistakes-${today}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
}

export function exportFullBackupJson(data: {
  settings: AppSettings;
  progress: AppProgress;
  vocab: VocabCard[];
  mistakes: MistakeRecord[];
}): void {
  const today = formatDateISO(new Date());
  // 匯出時移除 API Key，避免上傳到雲端資料夾時外洩
  const safePayload = {
    exportedAt: new Date().toISOString(),
    settings: { ...data.settings, geminiApiKey: '' },
    progress: data.progress,
    vocab: data.vocab,
    mistakes: data.mistakes,
  };
  downloadFile(`toeic-550-backup-${today}.json`, JSON.stringify(safePayload, null, 2), 'application/json;charset=utf-8');
}

function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
