import { useMemo, useState } from 'react';
import { Check, Download, ExternalLink, FileText, KeyRound, Trash2, Volume2 } from 'lucide-react';
import type { AccentCode, AppProgress, AppSettings, MistakeRecord, StudyPhase, VocabCard } from '../types/toeic';
import { PART_LABELS } from '../types/toeic';
import { exportFullBackupJson, exportMistakesMarkdown } from '../services/storageService';
import { speakText } from '../services/ttsService';

interface ReviewSettingsViewProps {
  settings: AppSettings;
  progress: AppProgress;
  vocab: VocabCard[];
  mistakes: MistakeRecord[];
  onUpdateSettings: (next: AppSettings) => void;
  onToggleMistakeReviewed: (id: string) => void;
  onDeleteMistake: (id: string) => void;
}

export default function ReviewSettingsView({
  settings,
  progress,
  vocab,
  mistakes,
  onUpdateSettings,
  onToggleMistakeReviewed,
  onDeleteMistake,
}: ReviewSettingsViewProps) {
  const [savedNotice, setSavedNotice] = useState(false);

  const weakStats = useMemo(() => {
    const map = new Map<string, number>();
    mistakes.forEach((m) => {
      map.set(m.question.grammarTag, (map.get(m.question.grammarTag) ?? 0) + 1);
    });
    const list = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const max = list[0]?.[1] || 1;
    return list.map(([tag, count]) => ({ tag, count, pct: Math.round((count / max) * 100) }));
  }, [mistakes]);

  const patchSettings = (partial: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">錯題本與系統設定</h1>
          <p className="page-subtitle">追蹤常錯文法弱點、管理免費 Gemini API Key，並一鍵匯出筆記備份到 Google Drive。</p>
        </div>
        <div className="inline-row">
          <button
            id="btn-export-md"
            className="btn btn-primary"
            onClick={() => exportMistakesMarkdown(mistakes, progress, settings)}
          >
            <FileText size={15} /> 匯出錯題本 (MD)
          </button>
          <button
            id="btn-export-json"
            className="btn"
            onClick={() => exportFullBackupJson({ settings, progress, vocab, mistakes })}
          >
            <Download size={15} /> 備份紀錄 (JSON)
          </button>
        </div>
      </header>

      <section className="card stack-md">
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>AI API 與學習偏好設定</h2>
          {savedNotice && <span className="tag tag-primary"><Check size={12} /> 已自動儲存</span>}
        </div>

        <div className="form-grid">
          <label className="field">
            <span className="field-label inline-row" style={{ gap: 6 }}>
              <KeyRound size={14} /> Gemini API Key（選填）
            </span>
            <input
              id="input-api-key"
              type="password"
              className="input"
              placeholder="貼上 Google AI Studio Auth Key"
              value={settings.geminiApiKey}
              onChange={(e) => patchSettings({ geminiApiKey: e.target.value })}
            />
            <span className="hint-text">
              僅儲存於您的瀏覽器本機，匯出備份時會自動移除。
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--primary)', marginLeft: 4, display: 'inline-flex', alignItems: 'center', gap: 2 }}
              >
                前往申請免費 Key <ExternalLink size={11} />
              </a>
            </span>
          </label>

          <label className="field">
            <span className="field-label">AI 模型</span>
            <select
              className="select"
              value={settings.geminiModel}
              onChange={(e) => patchSettings({ geminiModel: e.target.value as AppSettings['geminiModel'] })}
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（免費額度最高・推薦）</option>
              <option value="gemini-3.8-flash">gemini-3.8-flash（講解更細膩）</option>
            </select>
            <span className="hint-text">註：2026 新專案建議使用 3.5 Flash-Lite，穩定且回應快。</span>
          </label>

          <label className="field">
            <span className="field-label">預設聽力口音</span>
            <select
              className="select"
              value={settings.accent}
              onChange={(e) => patchSettings({ accent: e.target.value as AccentCode })}
            >
              <option value="en-US">美式英語 (en-US) — 第一季建議</option>
              <option value="en-GB">英式英語 (en-GB)</option>
              <option value="en-AU">澳式英語 (en-AU)</option>
              <option value="en-CA">加式英語 (en-CA)</option>
            </select>
          </label>

          <label className="field">
            <span className="field-label">預設聽力語速</span>
            <select
              className="select"
              value={settings.speechRate}
              onChange={(e) => patchSettings({ speechRate: Number(e.target.value) })}
            >
              <option value={0.75}>0.75x 慢速打底</option>
              <option value={0.9}>0.9x 舒適練習</option>
              <option value={1.0}>1.0x 考試原速</option>
            </select>
          </label>

          <label className="field">
            <span className="field-label">目前學習階段</span>
            <select
              className="select"
              value={settings.phase}
              onChange={(e) => patchSettings({ phase: Number(e.target.value) as StudyPhase })}
            >
              <option value={1}>Phase 1 打底期（第 1–3 月）</option>
              <option value={2}>Phase 2 核心題型期（第 4–6 月）</option>
              <option value={3}>Phase 3 速度與聽力強化（第 7–9 月）</option>
              <option value={4}>Phase 4 衝刺模擬期（第 10–12 月）</option>
            </select>
          </label>

          <label className="field">
            <span className="field-label">目標考試日期</span>
            <input
              type="date"
              className="input"
              value={settings.targetExamDate}
              onChange={(e) => patchSettings({ targetExamDate: e.target.value })}
            />
          </label>
        </div>
      </section>

      <section className="card stack-md">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>常錯弱點統計</h2>
        {weakStats.length === 0 ? (
          <p className="hint-text">目前還沒有錯題紀錄。去練習室答題後，答錯的文法標籤會自動統計在這裡。</p>
        ) : (
          <div className="stack-md">
            {weakStats.map((item) => (
              <div key={item.tag} className="weak-bar-row">
                <div className="weak-bar-head">
                  <span style={{ fontWeight: 600 }}>{item.tag}</span>
                  <span className="hint-text">錯 {item.count} 次</span>
                </div>
                <div className="mini-progress">
                  <div className="mini-progress-fill" style={{ width: `${item.pct}%`, background: 'var(--accent)' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card stack-md">
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>錯題清單（共 {mistakes.length} 題）</h2>
          <a
            href="https://drive.google.com/drive/folders/1lNOVSywVtbOKBCtigmxiAZ_ELOzghANt"
            target="_blank"
            rel="noreferrer"
            className="hint-text inline-row"
            style={{ gap: 4, color: 'var(--primary)', fontWeight: 600 }}
          >
            開啟我的 Google Drive 多益/ 資料夾 <ExternalLink size={12} />
          </a>
        </div>

        {mistakes.length === 0 ? (
          <p className="hint-text">目前錯題本是空的，繼續練習吧！</p>
        ) : (
          <div className="stack-md">
            {mistakes.map((m) => {
              const q = m.question;
              return (
                <article key={m.id} className={`mistake-card ${m.reviewed ? 'reviewed' : ''}`}>
                  <div className="inline-row" style={{ justifyContent: 'space-between' }}>
                    <div className="inline-row" style={{ gap: 6 }}>
                      <span className="tag tag-primary">{PART_LABELS[q.part].short}</span>
                      <span className="tag">{q.grammarTag}</span>
                      {m.reviewed && <span className="tag tag-info">已複習</span>}
                    </div>
                    <div className="inline-row" style={{ gap: 6 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() => speakText(q.audioText || q.passage || q.question, settings.accent, settings.speechRate)}
                        title="聽題目"
                      >
                        <Volume2 size={13} />
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => onToggleMistakeReviewed(m.id)}
                      >
                        <Check size={13} /> {m.reviewed ? '標記待複習' : '標記已掌握'}
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => onDeleteMistake(m.id)}
                        aria-label="刪除錯題"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontWeight: 600 }}>{q.question}</div>
                  {q.audioText && (
                    <div className="hint-text"><strong>聽力原文：</strong>{q.audioText}</div>
                  )}
                  <div className="hint-text">
                    你選了 <strong>({String.fromCharCode(65 + m.selectedIndex)})</strong>，正確答案是{' '}
                    <strong style={{ color: 'var(--primary)' }}>({String.fromCharCode(65 + q.answerIndex)}) {q.options[q.answerIndex]}</strong>
                  </div>
                  <p style={{ fontSize: '0.9rem' }}>{q.explanationZh}</p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
