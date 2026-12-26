export type ToeicPart = 'part2' | 'part5' | 'part7';

export type AccentCode = 'en-US' | 'en-GB' | 'en-AU' | 'en-CA';

export type StudyPhase = 1 | 2 | 3 | 4;

export interface VocabCard {
  id: string;
  word: string;
  pos: string;
  meaningZh: string;
  exampleEn: string;
  exampleZh: string;
  category: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: string; // YYYY-MM-DD
}

export interface QuizQuestion {
  id: string;
  part: ToeicPart;
  level: 'foundation' | 'core' | 'target550';
  audioText?: string;
  passage?: string;
  question: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanationZh: string;
  grammarTag: string;
  keyVocab: string[];
  source: 'seed' | 'ai';
}

export interface MistakeRecord {
  id: string;
  question: QuizQuestion;
  selectedIndex: number;
  wrongAt: string; // ISO string
  reviewed: boolean;
}

export interface DailyTaskStatus {
  date: string; // YYYY-MM-DD
  vocabReviewed: number;
  quizCompleted: number;
  mistakesReviewed: number;
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: 'gemini-3.5-flash-lite' | 'gemini-3.8-flash';
  accent: AccentCode;
  speechRate: number;
  phase: StudyPhase;
  targetExamDate: string; // YYYY-MM-DD
  dailyMinutes: number;
}

export interface AppProgress {
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD or ''
  totalAnswered: number;
  totalCorrect: number;
  estimatedScore: number;
  today: DailyTaskStatus;
}

export interface DictionaryInfo {
  word: string;
  phonetic?: string;
  audioUrl?: string;
  definitionEn?: string;
}

export interface StudyPhaseMeta {
  phase: StudyPhase;
  months: string;
  title: string;
  targetRange: string;
  focus: string;
  suggestedTopics: string[];
}

export const STUDY_PHASES: StudyPhaseMeta[] = [
  {
    phase: 1,
    months: '第 1–3 月',
    title: '打底期',
    targetRange: '350–400',
    focus: '基礎 600 高頻商業單字、基本五大句型與詞性判斷、慢速聽力抓關鍵字',
    suggestedTopics: ['詞性判斷（名詞/動詞/形容詞）', '現在簡單式與過去式', 'Wh- 問句 Who / Where / When', '辦公室常見問候與通知'],
  },
  {
    phase: 2,
    months: '第 4–6 月',
    title: '核心題型期',
    targetRange: '420–480',
    focus: '累積 1,200 單字、Part 2 問答直覺反射、介係詞與連接詞、短篇公告閱讀',
    suggestedTopics: ['時間與地點介係詞 in / on / at', '常用連接詞 because / although', 'Part 2 一般疑問句 Do / Can / Is', '短篇 Email 詢問與回覆'],
  },
  {
    phase: 3,
    months: '第 7–9 月',
    title: '速度與聽力強化',
    targetRange: '480–530',
    focus: '累積 1,800 單字、適應 1.0x 原速與英澳口音、掃讀時間與數字資訊',
    suggestedTopics: ['被動語態與現在完成式', '分詞構句與關係代名詞基礎', '會議改期與訂單確認通知', '英式/澳式口音聽力問答'],
  },
  {
    phase: 4,
    months: '第 10–12 月',
    title: '衝刺模擬期',
    targetRange: '550+',
    focus: '穩固 2,000 核心單字、掌握時間分配策略與個人錯題本弱點清空',
    suggestedTopics: ['多益高頻易混淆字彙辨析', '商用合約與促銷廣告閱讀', '間接回答型 Part 2 陷阱題', '綜合文法時態與語態'],
  },
];

export const PART_LABELS: Record<ToeicPart, { short: string; name: string; desc: string }> = {
  part2: { short: 'Part 2', name: '應答問題（聽力）', desc: '聽一句問句，選出最合理的回應' },
  part5: { short: 'Part 5', name: '句子填空（文法/單字）', desc: '從四個選項選出最正確的單字或文法' },
  part7: { short: 'Part 7', name: '單篇閱讀（Email/公告）', desc: '閱讀短篇商業訊息並回答關鍵問題' },
};
