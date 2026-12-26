import { ArrowRight, BookOpen, CheckCircle2, Flame, Headphones, RotateCcw } from 'lucide-react';
import type { AppProgress, AppSettings, StudyPhase, VocabCard } from '../types/toeic';
import { STUDY_PHASES } from '../types/toeic';
import { isDueForReview } from '../services/srs';

interface TodayViewProps {
  settings: AppSettings;
  progress: AppProgress;
  vocab: VocabCard[];
  unreviewedMistakes: number;
  onSelectPhase: (phase: StudyPhase) => void;
  onNavigate: (tab: 'today' | 'practice' | 'vocab' | 'review') => void;
}

export default function TodayView({
  settings,
  progress,
  vocab,
  unreviewedMistakes,
  onSelectPhase,
  onNavigate,
}: TodayViewProps) {
  const dueCount = vocab.filter((v) => isDueForReview(v)).length;
  const accuracy =
    progress.totalAnswered > 0 ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100) : 0;

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(`${settings.targetExamDate}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const scorePercent = Math.min(100, Math.max(0, Math.round(((progress.estimatedScore - 250) / (550 - 250)) * 100)));
  const activePhase = STUDY_PHASES.find((p) => p.phase === settings.phase) ?? STUDY_PHASES[0];

  const tasks = [
    {
      id: 'task-vocab',
      title: '5 分鐘高頻單字複習',
      desc:
        dueCount > 0
          ? `今天有 ${dueCount} 個單字待複習（已完成 ${progress.today.vocabReviewed} 個）`
          : `今日單字進度已完成！（累計複習 ${progress.today.vocabReviewed} 個）`,
      done: progress.today.vocabReviewed >= 5,
      icon: BookOpen,
      target: 'vocab' as const,
      cta: '開始單字卡',
    },
    {
      id: 'task-practice',
      title: '10 分鐘 AI 互動聽力 / 文法練習',
      desc: `目標完成 5 題 Part 2 / 5 / 7（今日已完成 ${progress.today.quizCompleted} 題）`,
      done: progress.today.quizCompleted >= 5,
      icon: Headphones,
      target: 'practice' as const,
      cta: '進入練習室',
    },
    {
      id: 'task-review',
      title: '5 分鐘錯題複習與跟讀',
      desc:
        unreviewedMistakes > 0
          ? `尚有 ${unreviewedMistakes} 題待複習錯題`
          : '目前錯題都清空了，表現很棒！',
      done: unreviewedMistakes === 0 || progress.today.mistakesReviewed >= 1,
      icon: RotateCcw,
      target: 'review' as const,
      cta: '查看錯題本',
    },
  ];

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">今日 20 分鐘衝刺任務</h1>
          <p className="page-subtitle">
            目前階段：Phase {activePhase.phase} {activePhase.title}（{activePhase.months}，目標 {activePhase.targetRange} 分）
          </p>
        </div>
        <button id="btn-quick-start" className="btn btn-primary" onClick={() => onNavigate('practice')}>
          直接開始練習 <ArrowRight size={16} />
        </button>
      </header>

      <section className="metrics-row" aria-label="學習數據摘要">
        <div className="metric-card">
          <div className="metric-label">連續學習天數</div>
          <div className="metric-value inline-row" style={{ gap: 6 }}>
            <Flame size={20} color="#b86f1c" /> {progress.streakDays} 天
          </div>
          <div className="metric-note">每天 15–30 分鐘勝過臨時抱佛腳</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">一年倒數</div>
          <div className="metric-value">{daysLeft} 天</div>
          <div className="metric-note">目標日期 {settings.targetExamDate}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">累計答對率</div>
          <div className="metric-value">{accuracy}%</div>
          <div className="metric-note">已作答 {progress.totalAnswered} 題</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">待複習單字</div>
          <div className="metric-value">{dueCount}</div>
          <div className="metric-note">共收錄 {vocab.length} 個商業高頻字</div>
        </div>
      </section>

      <section className="card score-card">
        <div className="score-header">
          <div>
            <div className="hint-text">目前預估分數區間（依練習答對率估算）</div>
            <div className="score-big">
              {progress.estimatedScore} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ 目標 550 分</span>
            </div>
          </div>
          <span className="tag tag-primary">距離目標 {Math.max(0, 550 - progress.estimatedScore)} 分</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={scorePercent} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${scorePercent}%` }} />
        </div>
        <div className="progress-labels">
          <span>250 起步</span>
          <span>400 打底</span>
          <span>480 核心</span>
          <span>550 達標</span>
        </div>
      </section>

      <section className="card stack-md">
        <div>
          <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>今日三步驟清單</h2>
          <p className="hint-text">不需要一次做很多，完成這三件小事就達標。</p>
        </div>
        <div className="task-list">
          {tasks.map((task) => {
            const Icon = task.icon;
            return (
              <div key={task.id} className={`task-item ${task.done ? 'done' : ''}`}>
                <div className="task-icon">
                  {task.done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
                </div>
                <div className="task-body">
                  <div className="task-title">{task.title}</div>
                  <div className="task-desc">{task.desc}</div>
                </div>
                <button
                  id={`btn-${task.id}`}
                  className={`btn btn-sm ${task.done ? '' : 'btn-primary'}`}
                  onClick={() => onNavigate(task.target)}
                >
                  {task.done ? '再練一次' : task.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card stack-md">
        <div>
          <h2 style={{ fontSize: '1.12rem', fontWeight: 700 }}>12 個月衝刺路線圖（點選切換目前階段）</h2>
          <p className="hint-text">AI 教師會依據您選擇的階段調整出題難度與推薦主題。</p>
        </div>
        <div className="phase-grid">
          {STUDY_PHASES.map((item) => (
            <button
              key={item.phase}
              id={`btn-phase-${item.phase}`}
              className={`phase-tile ${settings.phase === item.phase ? 'active' : ''}`}
              onClick={() => onSelectPhase(item.phase)}
            >
              <span className="phase-tag">Phase {item.phase} · {item.months}</span>
              <span className="phase-name">{item.title}</span>
              <span className="phase-target">目標 {item.targetRange}</span>
            </button>
          ))}
        </div>
        <div className="card-subtle">
          <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>
            Phase {activePhase.phase} 訓練重點
          </div>
          <p className="hint-text" style={{ marginBottom: 8 }}>{activePhase.focus}</p>
          <div className="inline-row" style={{ gap: 6 }}>
            {activePhase.suggestedTopics.map((topic) => (
              <span key={topic} className="tag">{topic}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
