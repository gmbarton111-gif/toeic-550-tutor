import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, calculateStreak, estimateToeicScore, reviewVocabCard } from './srs.ts';
import type { VocabCard } from '../types/toeic.ts';

const baseCard: VocabCard = {
  id: 'v1',
  word: 'invoice',
  pos: 'n.',
  meaningZh: '發票',
  exampleEn: 'Send the invoice today.',
  exampleZh: '今天寄出發票。',
  category: '財務',
  ease: 2.5,
  intervalDays: 0,
  repetitions: 0,
  nextReviewAt: '2026-12-25',
};

test('reviewVocabCard schedules hard rating for tomorrow and resets repetitions', () => {
  const updated = reviewVocabCard({ ...baseCard, repetitions: 3, intervalDays: 10 }, 'hard', '2026-12-25');
  assert.equal(updated.repetitions, 0);
  assert.equal(updated.intervalDays, 1);
  assert.equal(updated.nextReviewAt, '2026-12-26');
  assert.ok(updated.ease < 2.5);
});

test('reviewVocabCard increases interval progressively on good/easy', () => {
  const step1 = reviewVocabCard(baseCard, 'good', '2026-12-25');
  assert.equal(step1.intervalDays, 2);
  assert.equal(step1.nextReviewAt, '2026-12-27');

  const step2 = reviewVocabCard(step1, 'easy', '2026-12-27');
  assert.ok(step2.intervalDays > step1.intervalDays);
  assert.equal(step2.nextReviewAt, addDays('2026-12-27', step2.intervalDays));
});

test('calculateStreak handles same day, consecutive day, and missed gap', () => {
  assert.equal(calculateStreak('', 0, '2026-12-25'), 1);
  assert.equal(calculateStreak('2026-12-25', 5, '2026-12-25'), 5);
  assert.equal(calculateStreak('2026-12-24', 5, '2026-12-25'), 6);
  assert.equal(calculateStreak('2026-12-20', 5, '2026-12-25'), 1);
});

test('estimateToeicScore scales reasonably between 250 and 620', () => {
  assert.equal(estimateToeicScore(0, 0), 300);
  const low = estimateToeicScore(20, 4);
  const high = estimateToeicScore(100, 85);
  assert.ok(low >= 250 && low < 400);
  assert.ok(high >= 500 && high <= 620);
});
