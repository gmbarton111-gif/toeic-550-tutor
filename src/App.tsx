import { useEffect, useState } from 'react';
import { BookOpen, CalendarCheck2, Headphones, Settings2 } from 'lucide-react';
import TodayView from './components/TodayView';
import PracticeView from './components/PracticeView';
import VocabView from './components/VocabView';
import ReviewSettingsView from './components/ReviewSettingsView';
import type { AccentCode, AppProgress, AppSettings, MistakeRecord, QuizQuestion, StudyPhase, VocabCard } from './types/toeic';
import { calculateStreak, estimateToeicScore, formatDateISO, reviewVocabCard, type ReviewRating } from './services/srs';
import {
  loadMistakes,
  loadProgress,
  loadSettings,
  loadVocab,
  saveMistakes,
  saveProgress,
  saveSettings,
  saveVocab,
} from './services/storageService';

type NavTab = 'today' | 'practice' | 'vocab' | 'review';

export default function App() {
  const [tab, setTab] = useState<NavTab>('today');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [progress, setProgress] = useState<AppProgress>(() => loadProgress());
  const [vocab, setVocab] = useState<VocabCard[]>(() => loadVocab());
  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() => loadMistakes());

  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => saveVocab(vocab), [vocab]);
  useEffect(() => saveMistakes(mistakes), [mistakes]);

  const unreviewedMistakes = mistakes.filter((m) => !m.reviewed).length;
  const scorePercent = Math.min(100, Math.max(0, Math.round(((progress.estimatedScore - 250) / (550 - 250)) * 100)));

  const bumpStreak = (prev: AppProgress): AppProgress => {
    const today = formatDateISO(new Date());
    const nextStreak = calculateStreak(prev.lastStudyDate, prev.streakDays, today);
    const todayState =
      prev.today.date === today
        ? prev.today
        : { date: today, vocabReviewed: 0, quizCompleted: 0, mistakesReviewed: 0 };
    return {
      ...prev,
      lastStudyDate: today,
      streakDays: nextStreak,
      today: todayState,
    };
  };

  const handleAnswer = (question: QuizQuestion, selectedIndex: number, isCorrect: boolean) => {
    setProgress((prev) => {
      const base = bumpStreak(prev);
      const totalAnswered = base.totalAnswered + 1;
      const totalCorrect = base.totalCorrect + (isCorrect ? 1 : 0);
      return {
        ...base,
        totalAnswered,
        totalCorrect,
        estimatedScore: estimateToeicScore(totalAnswered, totalCorrect),
        today: {
          ...base.today,
          quizCompleted: base.today.quizCompleted + 1,
        },
      };
    });

    if (!isCorrect) {
      setMistakes((prev) => {
        if (prev.some((m) => m.question.id === question.id && !m.reviewed)) {
          return prev;
        }
        return [
          {
            id: `mistake-${Date.now()}`,
            question,
            selectedIndex,
            wrongAt: new Date().toISOString(),
            reviewed: false,
          },
          ...prev,
        ];
      });
    }
  };

  const handleRateCard = (cardId: string, rating: ReviewRating) => {
    setVocab((prev) => prev.map((c) => (c.id === cardId ? reviewVocabCard(c, rating) : c)));
    setProgress((prev) => {
      const base = bumpStreak(prev);
      return {
        ...base,
        today: {
          ...base.today,
          vocabReviewed: base.today.vocabReviewed + 1,
        },
      };
    });
  };

  const handleAddCard = (card: VocabCard) => {
    setVocab((prev) => [card, ...prev]);
  };

  const handleToggleMistakeReviewed = (id: string) => {
    setMistakes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, reviewed: !m.reviewed } : m))
    );
    setProgress((prev) => {
      const base = bumpStreak(prev);
      return {
        ...base,
        today: {
          ...base.today,
          mistakesReviewed: base.today.mistakesReviewed + 1,
        },
      };
    });
  };

  const handleDeleteMistake = (id: string) => {
    setMistakes((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSelectPhase = (phase: StudyPhase) => {
    setSettings((prev) => ({ ...prev, phase }));
  };

  const handleUpdateAccentRate = (accent: AccentCode, speechRate: number) => {
    setSettings((prev) => ({ ...prev, accent, speechRate }));
  };

  const navItems: { id: NavTab; label: string; icon: typeof CalendarCheck2; badge?: number }[] = [
    { id: 'today', label: '今日任務', icon: CalendarCheck2 },
    { id: 'practice', label: 'AI 練習室', icon: Headphones },
    { id: 'vocab', label: '單字卡', icon: BookOpen },
    { id: 'review', label: '錯題與設定', icon: Settings2, badge: unreviewedMistakes || undefined },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="主導覽列">
        <div className="brand">
          <div className="brand-mark">550</div>
          <div>
            <div className="brand-title">TOEIC 私人教師</div>
            <div className="brand-sub">一年衝刺計畫</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-label">
            <span>預估分數</span>
            <span className="sidebar-footer-value">{progress.estimatedScore} / 550</span>
          </div>
          <div className="mini-progress">
            <div className="mini-progress-fill" style={{ width: `${scorePercent}%` }} />
          </div>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header className="mobile-header">
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark" style={{ width: 32, height: 32, fontSize: '0.82rem' }}>550</div>
            <div className="brand-title" style={{ fontSize: '0.95rem' }}>TOEIC 私人教師</div>
          </div>
          <span className="tag tag-primary">{progress.estimatedScore} / 550</span>
        </header>

        <main className="main-area">
          {tab === 'today' && (
            <TodayView
              settings={settings}
              progress={progress}
              vocab={vocab}
              unreviewedMistakes={unreviewedMistakes}
              onSelectPhase={handleSelectPhase}
              onNavigate={setTab}
            />
          )}
          {tab === 'practice' && (
            <PracticeView
              settings={settings}
              mistakes={mistakes}
              onAnswer={handleAnswer}
              onUpdateAccentRate={handleUpdateAccentRate}
              onGoSettings={() => setTab('review')}
            />
          )}
          {tab === 'vocab' && (
            <VocabView
              vocab={vocab}
              accent={settings.accent}
              speechRate={settings.speechRate}
              onRateCard={handleRateCard}
              onAddCard={handleAddCard}
            />
          )}
          {tab === 'review' && (
            <ReviewSettingsView
              settings={settings}
              progress={progress}
              vocab={vocab}
              mistakes={mistakes}
              onUpdateSettings={setSettings}
              onToggleMistakeReviewed={handleToggleMistakeReviewed}
              onDeleteMistake={handleDeleteMistake}
            />
          )}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="手機版導覽列">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`bottom-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.badge ? <span className="bottom-dot" /> : null}
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
