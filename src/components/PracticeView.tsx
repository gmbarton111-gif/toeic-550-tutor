import { useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, Play, Send, Sparkles, Square, Volume2 } from 'lucide-react';
import { SEED_QUESTIONS } from '../data/seedQuestions';
import type { AccentCode, AppSettings, MistakeRecord, QuizQuestion, ToeicPart } from '../types/toeic';
import { PART_LABELS, STUDY_PHASES } from '../types/toeic';
import { askTutorFollowUp, generateToeicQuestion, hasConfiguredApiKey } from '../services/geminiService';
import { speakText, stopSpeaking } from '../services/ttsService';

interface PracticeViewProps {
  settings: AppSettings;
  mistakes: MistakeRecord[];
  onAnswer: (question: QuizQuestion, selectedIndex: number, isCorrect: boolean) => void;
  onUpdateAccentRate: (accent: AccentCode, rate: number) => void;
  onGoSettings: () => void;
}

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
}

export default function PracticeView({
  settings,
  mistakes,
  onAnswer,
  onUpdateAccentRate,
  onGoSettings,
}: PracticeViewProps) {
  const [part, setPart] = useState<ToeicPart>('part5');
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion>(() => SEED_QUESTIONS[0]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [topicInput, setTopicInput] = useState('');

  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  const apiReady = hasConfiguredApiKey(settings.geminiApiKey);
  const activePhase = STUDY_PHASES.find((p) => p.phase === settings.phase) ?? STUDY_PHASES[0];

  const weakTags = useMemo(() => {
    const counts = new Map<string, number>();
    mistakes.forEach((m) => {
      counts.set(m.question.grammarTag, (counts.get(m.question.grammarTag) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
  }, [mistakes]);

  const resetForQuestion = (q: QuizQuestion) => {
    stopSpeaking();
    setIsSpeaking(false);
    setCurrentQuestion(q);
    setSelectedIndex(null);
    setShowTranscript(false);
    setChatHistory([]);
    setChatInput('');
    setErrorMsg('');
  };

  const pickSeedQuestion = (targetPart: ToeicPart) => {
    const pool = SEED_QUESTIONS.filter((q) => q.part === targetPart);
    if (pool.length === 0) return;
    const currentIdx = pool.findIndex((q) => q.id === currentQuestion.id);
    const next = pool[(currentIdx + 1) % pool.length];
    resetForQuestion(next);
  };

  const handleSwitchPart = (nextPart: ToeicPart) => {
    setPart(nextPart);
    pickSeedQuestion(nextPart);
  };

  const handleGenerateAI = async () => {
    setErrorMsg('');
    if (!apiReady) {
      setErrorMsg('尚未填入 Gemini API Key。您仍可先用下方離線示範題練習，或前往「設定」填入免費 Auth Key。');
      return;
    }

    setIsGenerating(true);
    try {
      const topic =
        topicInput.trim() ||
        activePhase.suggestedTopics[Math.floor(Math.random() * activePhase.suggestedTopics.length)];
      const generated = await generateToeicQuestion({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        part,
        phase: settings.phase,
        topic,
        weakTags,
      });
      resetForQuestion(generated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 出題失敗，請確認 API Key 或網路狀態。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChooseOption = (idx: number) => {
    if (selectedIndex !== null) return;
    setSelectedIndex(idx);
    const isCorrect = idx === currentQuestion.answerIndex;
    onAnswer(currentQuestion, idx, isCorrect);
    if (currentQuestion.part === 'part2') {
      setShowTranscript(true);
    }
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakText(text, settings.accent, settings.speechRate, () => setIsSpeaking(false));
    if (ok) setIsSpeaking(true);
  };

  const handleAskTutor = async () => {
    if (!chatInput.trim() || selectedIndex === null || isAsking) return;
    const questionText = chatInput.trim();
    setChatInput('');
    setChatHistory((prev) => [...prev, { role: 'user', text: questionText }]);
    setIsAsking(true);
    try {
      const reply = await askTutorFollowUp({
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        question: currentQuestion,
        selectedIndex,
        userMessage: questionText,
      });
      setChatHistory((prev) => [...prev, { role: 'ai', text: reply }]);
    } finally {
      setIsAsking(false);
    }
  };

  const isAnswered = selectedIndex !== null;
  const isCorrect = isAnswered && selectedIndex === currentQuestion.answerIndex;

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">AI 互動練習室</h1>
          <p className="page-subtitle">
            {PART_LABELS[part].name} — {PART_LABELS[part].desc}
          </p>
        </div>
        <div className="inline-row">
          <button
            id="btn-next-seed"
            className="btn"
            onClick={() => pickSeedQuestion(part)}
          >
            換一題示範題 <ArrowRight size={15} />
          </button>
          <button
            id="btn-generate-ai"
            className="btn btn-primary"
            onClick={handleGenerateAI}
            disabled={isGenerating}
          >
            {isGenerating ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
            {isGenerating ? '出題中...' : 'AI 出新題'}
          </button>
        </div>
      </header>

      <div className="inline-row" style={{ justifyContent: 'space-between' }}>
        <div className="segmented" role="tablist" aria-label="多益題型選擇">
          {(['part2', 'part5', 'part7'] as ToeicPart[]).map((p) => (
            <button
              key={p}
              id={`tab-${p}`}
              className={`chip-btn ${part === p ? 'active' : ''}`}
              onClick={() => handleSwitchPart(p)}
            >
              {PART_LABELS[p].short} {p === 'part2' ? '聽力' : p === 'part5' ? '文法' : '閱讀'}
            </button>
          ))}
        </div>

        <input
          id="input-ai-topic"
          className="input"
          style={{ maxWidth: 260 }}
          placeholder="自訂 AI 出題主題（選填）"
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
        />
      </div>

      {!apiReady && (
        <div className="alert-banner inline-row" style={{ justifyContent: 'space-between' }}>
          <span>目前使用<strong>離線示範題庫</strong>。填入免費 Gemini API Key 後即可無限出題與追問家教。</span>
          <button className="btn btn-sm btn-amber" onClick={onGoSettings}>
            前往設定
          </button>
        </div>
      )}

      {errorMsg && <div className="alert-banner error">{errorMsg}</div>}

      <section className="card stack-md">
        <div className="inline-row" style={{ justifyContent: 'space-between' }}>
          <div className="inline-row" style={{ gap: 8 }}>
            <span className="tag tag-primary">{PART_LABELS[currentQuestion.part].short}</span>
            <span className="tag">{currentQuestion.grammarTag}</span>
            <span className={`tag ${currentQuestion.source === 'ai' ? 'tag-info' : ''}`}>
              {currentQuestion.source === 'ai' ? 'AI 即時出題' : '離線示範題'}
            </span>
          </div>
          {currentQuestion.part !== 'part2' && (
            <button
              className="btn btn-sm"
              onClick={() => handleSpeak(currentQuestion.passage || currentQuestion.question)}
            >
              <Volume2 size={14} /> 朗讀句子
            </button>
          )}
        </div>

        {currentQuestion.part === 'part2' && currentQuestion.audioText && (
          <div className="audio-bar">
            <button
              id="btn-play-audio"
              className="btn btn-primary btn-sm"
              onClick={() => handleSpeak(currentQuestion.audioText!)}
            >
              {isSpeaking ? <Square size={14} /> : <Play size={14} />}
              {isSpeaking ? '停止播放' : '播放聽力題目'}
            </button>

            <select
              aria-label="選擇聽力口音"
              className="select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '0.84rem' }}
              value={settings.accent}
              onChange={(e) => onUpdateAccentRate(e.target.value as AccentCode, settings.speechRate)}
            >
              <option value="en-US">美式 en-US</option>
              <option value="en-GB">英式 en-GB</option>
              <option value="en-AU">澳式 en-AU</option>
              <option value="en-CA">加式 en-CA</option>
            </select>

            <select
              aria-label="選擇語速"
              className="select"
              style={{ width: 'auto', padding: '5px 10px', fontSize: '0.84rem' }}
              value={settings.speechRate}
              onChange={(e) => onUpdateAccentRate(settings.accent, Number(e.target.value))}
            >
              <option value={0.75}>0.75x 慢速</option>
              <option value={0.9}>0.9x 舒適</option>
              <option value={1.0}>1.0x 原速</option>
            </select>

            <button
              className="btn btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => setShowTranscript((v) => !v)}
            >
              {showTranscript ? <EyeOff size={14} /> : <Eye size={14} />}
              {showTranscript ? '隱藏原文' : '顯示原文'}
            </button>

            {showTranscript && (
              <div style={{ width: '100%', fontSize: '0.9rem', color: 'var(--text)', paddingTop: 6 }}>
                <strong>原文：</strong>{currentQuestion.audioText}
              </div>
            )}
          </div>
        )}

        {currentQuestion.passage && (
          <div className="passage-box">{currentQuestion.passage}</div>
        )}

        <p className="quiz-question-text">{currentQuestion.question}</p>

        <div className="option-list">
          {currentQuestion.options.map((option, idx) => {
            const letter = String.fromCharCode(65 + idx);
            let cls = 'option-btn';
            if (isAnswered) {
              if (idx === currentQuestion.answerIndex) cls += ' correct';
              else if (idx === selectedIndex) cls += ' wrong';
            }
            return (
              <button
                key={idx}
                id={`option-${letter}`}
                className={cls}
                disabled={isAnswered}
                onClick={() => handleChooseOption(idx)}
              >
                <span className="option-letter">{letter}</span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className={`explanation-box ${isCorrect ? '' : 'is-wrong'}`}>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>
              {isCorrect ? '答對了！繼續保持' : `這題答案是 (${String.fromCharCode(65 + currentQuestion.answerIndex)})，已自動加入錯題本`}
            </div>
            <p style={{ fontSize: '0.94rem' }}>{currentQuestion.explanationZh}</p>
            {currentQuestion.keyVocab.length > 0 && (
              <div className="inline-row" style={{ gap: 6 }}>
                <span className="hint-text" style={{ fontWeight: 600 }}>重點單字：</span>
                {currentQuestion.keyVocab.map((w) => (
                  <button
                    key={w}
                    className="tag"
                    style={{ border: 'none', cursor: 'pointer' }}
                    onClick={() => handleSpeak(w)}
                    title="點擊聽發音"
                  >
                    <Volume2 size={11} /> {w}
                  </button>
                ))}
              </div>
            )}

            <div className="tutor-chat">
              <div className="hint-text" style={{ fontWeight: 600 }}>還有不懂的地方嗎？直接問 AI 私人老師：</div>
              {chatHistory.map((msg, i) => (
                <div key={i} className={`chat-bubble ${msg.role}`}>
                  {msg.text}
                </div>
              ))}
              <div className="inline-row" style={{ flexWrap: 'nowrap' }}>
                <input
                  id="input-tutor-chat"
                  className="input"
                  placeholder="例如：為什麼不能選 B？可以再給我一個例句嗎？"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAskTutor();
                  }}
                />
                <button
                  id="btn-send-tutor"
                  className="btn btn-primary"
                  disabled={isAsking || !chatInput.trim()}
                  onClick={handleAskTutor}
                >
                  <Send size={15} /> {isAsking ? '回覆中' : '提問'}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
