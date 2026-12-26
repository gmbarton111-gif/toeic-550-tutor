import type { VocabCard } from '../types/toeic';

export type ReviewRating = 'hard' | 'good' | 'easy';

export function formatDateISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return formatDateISO(base);
}

/**
 * 簡化版 SM-2 間隔重複演算法，適合多益 550 分長期單字記憶。
 */
export function reviewVocabCard(card: VocabCard, rating: ReviewRating, today = formatDateISO(new Date())): VocabCard {
  if (rating === 'hard') {
    const nextEase = Math.max(1.3, Number((card.ease - 0.15).toFixed(2)));
    return {
      ...card,
      ease: nextEase,
      repetitions: 0,
      intervalDays: 1,
      nextReviewAt: addDays(today, 1),
    };
  }

  if (rating === 'good') {
    const nextReps = card.repetitions + 1;
    let nextInterval = 1;
    if (nextReps === 1) nextInterval = 2;
    else if (nextReps === 2) nextInterval = 5;
    else nextInterval = Math.round(card.intervalDays * card.ease);

    return {
      ...card,
      repetitions: nextReps,
      intervalDays: Math.min(nextInterval, 90),
      nextReviewAt: addDays(today, Math.min(nextInterval, 90)),
    };
  }

  // rating === 'easy'
  const nextEase = Math.min(3.0, Number((card.ease + 0.15).toFixed(2)));
  const nextReps = card.repetitions + 1;
  let nextInterval = 4;
  if (nextReps >= 2) {
    nextInterval = Math.round(Math.max(card.intervalDays, 3) * nextEase * 1.2);
  }
  const capped = Math.min(nextInterval, 120);

  return {
    ...card,
    ease: nextEase,
    repetitions: nextReps,
    intervalDays: capped,
    nextReviewAt: addDays(today, capped),
  };
}

export function isDueForReview(card: VocabCard, today = formatDateISO(new Date())): boolean {
  return card.nextReviewAt <= today;
}

export function calculateStreak(lastStudyDate: string, currentStreak: number, today = formatDateISO(new Date())): number {
  if (!lastStudyDate) return 1;
  if (lastStudyDate === today) return Math.max(1, currentStreak);
  const yesterday = addDays(today, -1);
  if (lastStudyDate === yesterday) return currentStreak + 1;
  return 1;
}

export function estimateToeicScore(totalAnswered: number, totalCorrect: number): number {
  if (totalAnswered === 0) return 300;
  const accuracy = totalCorrect / totalAnswered;
  // 基礎 280 分起算，依答對率與累計題量線性漸進（最高預估 620）
  const practiceBonus = Math.min(totalAnswered * 0.45, 90);
  const raw = 280 + accuracy * 250 + practiceBonus;
  return Math.round(Math.min(620, Math.max(250, raw)) / 5) * 5;
}
