import { useEffect, useMemo, useState } from 'react';
import { BookMarked, Plus, Volume2 } from 'lucide-react';
import type { AccentCode, DictionaryInfo, VocabCard } from '../types/toeic';
import { lookupWord } from '../services/dictionaryService';
import { formatDateISO, isDueForReview, type ReviewRating } from '../services/srs';
import { playAudioUrl, speakText } from '../services/ttsService';

interface VocabViewProps {
  vocab: VocabCard[];
  accent: AccentCode;
  speechRate: number;
  onRateCard: (cardId: string, rating: ReviewRating) => void;
  onAddCard: (card: VocabCard) => void;
}

export default function VocabView({ vocab, accent, speechRate, onRateCard, onAddCard }: VocabViewProps) {
  const [revealed, setRevealed] = useState(false);
  const [dictInfo, setDictInfo] = useState<DictionaryInfo | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [practiceAll, setPracticeAll] = useState(false);

  const [newWord, setNewWord] = useState('');
  const [newPos, setNewPos] = useState('n.');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExampleEn, setNewExampleEn] = useState('');
  const [newExampleZh, setNewExampleZh] = useState('');

  const dueCards = useMemo(() => vocab.filter((c) => isDueForReview(c)), [vocab]);
  const pool = practiceAll ? vocab : dueCards;
  const [cursor, setCursor] = useState(0);

  const currentCard = pool.length > 0 ? pool[cursor % pool.length] : null;

  useEffect(() => {
    setRevealed(false);
    setDictInfo(null);
    if (!currentCard) return;

    let cancelled = false;
    lookupWord(currentCard.word).then((info) => {
      if (!cancelled) setDictInfo(info);
    });
    return () => {
      cancelled = true;
    };
  }, [currentCard?.id]);

  const handleListen = async (text: string, preferDictAudio = false) => {
    if (preferDictAudio && dictInfo?.audioUrl) {
      const ok = await playAudioUrl(dictInfo.audioUrl);
      if (ok) return;
    }
    speakText(text, accent, speechRate);
  };

  const handleRate = (rating: ReviewRating) => {
    if (!currentCard) return;
    onRateCard(currentCard.id, rating);
    setRevealed(false);
    if (practiceAll) {
      setCursor((c) => c + 1);
    }
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) return;
    const card: VocabCard = {
      id: `custom-${Date.now()}`,
      word: newWord.trim(),
      pos: newPos.trim() || 'n.',
      meaningZh: newMeaning.trim(),
      exampleEn: newExampleEn.trim() || `We discussed the ${newWord.trim()} at the meeting.`,
      exampleZh: newExampleZh.trim() || '我們在會議上討論了這個項目。',
      category: '自訂單字',
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewAt: formatDateISO(new Date()),
    };
    onAddCard(card);
    setNewWord('');
    setNewMeaning('');
    setNewExampleEn('');
    setNewExampleZh('');
    setShowAddForm(false);
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">高頻單字卡（SRS 間隔重複）</h1>
          <p className="page-subtitle">
            今日待複習 <strong>{dueCards.length}</strong> 字 ／ 總詞庫 <strong>{vocab.length}</strong> 字（整合 Free Dictionary API 音標與真人發音）
          </p>
        </div>
        <div className="inline-row">
          <button className="btn" onClick={() => setPracticeAll((v) => !v)}>
            {practiceAll ? '只看今日待複習' : '自由瀏覽全部'}
          </button>
          <button id="btn-toggle-add-vocab" className="btn btn-primary" onClick={() => setShowAddForm((v) => !v)}>
            <Plus size={15} /> 新增單字
          </button>
        </div>
      </header>

      {showAddForm && (
        <form className="card stack-md" onSubmit={handleSubmitNew}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>新增個人生字</h2>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">英文單字 *</span>
              <input className="input" required value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="例如：shipment" />
            </label>
            <label className="field">
              <span className="field-label">詞性</span>
              <select className="select" value={newPos} onChange={(e) => setNewPos(e.target.value)}>
                <option value="n.">n. 名詞</option>
                <option value="v.">v. 動詞</option>
                <option value="adj.">adj. 形容詞</option>
                <option value="adv.">adv. 副詞</option>
                <option value="phr.">phr. 片語</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">中文釋義 *</span>
              <input className="input" required value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} placeholder="例如：出貨；貨運" />
            </label>
            <label className="field">
              <span className="field-label">英文例句（選填）</span>
              <input className="input" value={newExampleEn} onChange={(e) => setNewExampleEn(e.target.value)} placeholder="The shipment arrived early." />
            </label>
          </div>
          <label className="field">
            <span className="field-label">例句翻譯（選填）</span>
            <input className="input" value={newExampleZh} onChange={(e) => setNewExampleZh(e.target.value)} placeholder="這批貨提前抵達了。" />
          </label>
          <div className="inline-row">
            <button type="submit" className="btn btn-primary">加入單字庫</button>
            <button type="button" className="btn" onClick={() => setShowAddForm(false)}>取消</button>
          </div>
        </form>
      )}

      {!currentCard ? (
        <section className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <BookMarked size={36} color="#1c6b58" style={{ marginBottom: 12 }} />
          <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>太棒了！今天的待複習單字都完成了</h2>
          <p className="hint-text" style={{ marginBottom: 18 }}>
            系統已根據你的熟悉度安排好下次複習日期，明天再回來只需 5 分鐘。
          </p>
          <button className="btn btn-primary" onClick={() => setPracticeAll(true)}>
            瀏覽全部單字
          </button>
        </section>
      ) : (
        <section className="stack-md">
          <div
            id="vocab-flashcard"
            className="flashcard"
            role="button"
            tabIndex={0}
            onClick={() => setRevealed((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setRevealed((v) => !v);
              }
            }}
          >
            <div className="inline-row" style={{ gap: 8 }}>
              <span className="tag tag-primary">{currentCard.category}</span>
              <span className="tag">{currentCard.pos}</span>
              {currentCard.intervalDays > 0 && (
                <span className="tag">上次間隔 {currentCard.intervalDays} 天</span>
              )}
            </div>

            <div className="flashcard-word">{currentCard.word}</div>

            {dictInfo?.phonetic && (
              <div className="flashcard-pos">{dictInfo.phonetic}</div>
            )}

            <button
              type="button"
              className="btn btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleListen(currentCard.word, true);
              }}
            >
              <Volume2 size={15} /> 聽發音
            </button>

            {revealed ? (
              <>
                <div className="flashcard-meaning">{currentCard.meaningZh}</div>
                {dictInfo?.definitionEn && (
                  <p className="hint-text" style={{ maxWidth: 480 }}>
                    {dictInfo.definitionEn}
                  </p>
                )}
                <div
                  className="flashcard-example"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{currentCard.exampleEn}</div>
                  <div className="hint-text" style={{ marginBottom: 8 }}>{currentCard.exampleZh}</div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleListen(currentCard.exampleEn)}
                  >
                    <Volume2 size={13} /> 朗讀例句
                  </button>
                </div>
              </>
            ) : (
              <p className="hint-text">點擊卡片翻面看中文釋義與商業例句</p>
            )}
          </div>

          {revealed ? (
            <div className="srs-actions">
              <button id="btn-rate-hard" className="btn btn-danger" onClick={() => handleRate('hard')}>
                陌生（明天複習）
              </button>
              <button id="btn-rate-good" className="btn btn-amber" onClick={() => handleRate('good')}>
                模糊（{currentCard.repetitions === 0 ? '2' : '5+'} 天後）
              </button>
              <button id="btn-rate-easy" className="btn btn-primary" onClick={() => handleRate('easy')}>
                熟悉（拉長間隔）
              </button>
            </div>
          ) : (
            <button id="btn-reveal-card" className="btn btn-primary" onClick={() => setRevealed(true)}>
              顯示答案
            </button>
          )}
        </section>
      )}
    </div>
  );
}
