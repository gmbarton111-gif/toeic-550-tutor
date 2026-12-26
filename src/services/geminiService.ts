import { GoogleGenAI, Type } from '@google/genai';
import type { QuizQuestion, StudyPhase, ToeicPart } from '../types/toeic';

export interface GenerateQuestionParams {
  apiKey: string;
  model: 'gemini-3.5-flash-lite' | 'gemini-3.8-flash';
  part: ToeicPart;
  phase: StudyPhase;
  topic: string;
  weakTags: string[];
}

function getEffectiveKey(userKey: string): string {
  return (userKey || import.meta.env.VITE_GEMINI_API_KEY || '').trim();
}

export function hasConfiguredApiKey(userKey: string): boolean {
  const key = getEffectiveKey(userKey);
  return key.length > 10 && key !== 'your_gemini_api_key_here';
}

export async function generateToeicQuestion(params: GenerateQuestionParams): Promise<QuizQuestion> {
  const apiKey = getEffectiveKey(params.apiKey);
  if (!apiKey) {
    throw new Error('尚未設定 Gemini API Key，請先至「設定」頁面填入 Google AI Studio Auth Key。');
  }

  const ai = new GoogleGenAI({ apiKey });

  const partGuide: Record<ToeicPart, string> = {
    part2:
      'Part 2 聽力應答題：audioText 請包含 1 句自然商業英文問句與 (A)(B)(C) 三個簡短回答（例如 "Where is the meeting room? (A) On the second floor. (B) At 3 p.m. (C) Yes, I do."）。options 請提供 4 個項目，第 4 個寫 "(D) 不確定（正式考試為三選一）"，answerIndex 必須是 0、1 或 2。question 固定寫「請先點擊上方播放聽力，選出最合理的回應：」。',
    part5:
      'Part 5 單句填空題：英文句子中用 _____ 挖空 1 格，options 必須剛好 4 個英文單字或片語選項，audioText 與 passage 留空字串。',
    part7:
      'Part 7 短篇閱讀題：passage 請寫一段 45–85 字的職場 Email、公告或訊息，question 用簡明英文提問，options 必須剛好 4 個英文選項，audioText 留空字串。',
  };

  const weakContext =
    params.weakTags.length > 0
      ? `學習者近期常錯的文法/題型標籤：${params.weakTags.slice(0, 3).join('、')}。`
      : '';

  const prompt = `你是一位專精協助「零基礎／300 分衝刺到多益 550 分」的耐心英文家教。
請針對目前階段 Phase ${params.phase}（1=打底、2=核心、3=強化、4=衝刺），主題「${params.topic}」，出一題新的 TOEIC 練習題。
${weakContext}
${partGuide[params.part]}
要求：
1. 難度適合 300–550 分區間，用字貼近職場與日常商業情境。
2. explanationZh 必須使用繁體中文，語氣親切、先說解題線索再解釋為什麼其他選項不合適。
3. keyVocab 列出 2–4 個這題最重要的英文單字。`;

  const response = await ai.models.generateContent({
    model: params.model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          audioText: { type: Type.STRING },
          passage: { type: Type.STRING },
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          answerIndex: { type: Type.INTEGER },
          explanationZh: { type: Type.STRING },
          grammarTag: { type: Type.STRING },
          keyVocab: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['question', 'options', 'answerIndex', 'explanationZh', 'grammarTag', 'keyVocab'],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('AI 未回傳內容，請稍後再試。');
  }

  const parsed = JSON.parse(rawText);
  const rawOptions: string[] = Array.isArray(parsed.options) ? parsed.options.slice(0, 4) : [];
  while (rawOptions.length < 4) {
    rawOptions.push(`Option ${rawOptions.length + 1}`);
  }

  const answerIdx = Number(parsed.answerIndex);
  const safeAnswer = (answerIdx >= 0 && answerIdx <= 3 ? answerIdx : 0) as 0 | 1 | 2 | 3;

  return {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    part: params.part,
    level: params.phase <= 1 ? 'foundation' : params.phase <= 2 ? 'core' : 'target550',
    audioText: parsed.audioText?.trim() || undefined,
    passage: parsed.passage?.trim() || undefined,
    question: String(parsed.question || ''),
    options: [rawOptions[0], rawOptions[1], rawOptions[2], rawOptions[3]],
    answerIndex: safeAnswer,
    explanationZh: String(parsed.explanationZh || ''),
    grammarTag: String(parsed.grammarTag || params.topic),
    keyVocab: Array.isArray(parsed.keyVocab) ? parsed.keyVocab.map(String) : [],
    source: 'ai',
  };
}

export async function askTutorFollowUp(params: {
  apiKey: string;
  model: 'gemini-3.5-flash-lite' | 'gemini-3.8-flash';
  question: QuizQuestion;
  selectedIndex: number;
  userMessage: string;
}): Promise<string> {
  const apiKey = getEffectiveKey(params.apiKey);
  if (!apiKey) {
    return '尚未設定 Gemini API Key，請到「設定」填入免費的 Google AI Studio Auth Key 即可開啟即時追問家教功能。';
  }

  const ai = new GoogleGenAI({ apiKey });
  const optionsText = params.question.options
    .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`)
    .join('\n');

  const prompt = `你是溫柔、清楚的多益 550 分私人英文老師。請用繁體中文、120 字以內回答學生的追問，必要時附上 1 個簡單例句。

題目：${params.question.question}
${params.question.passage ? `短文：\n${params.question.passage}\n` : ''}
${params.question.audioText ? `聽力原文：${params.question.audioText}\n` : ''}
選項：
${optionsText}
正確答案：${String.fromCharCode(65 + params.question.answerIndex)}
學生選了：${String.fromCharCode(65 + params.selectedIndex)}
原本詳解：${params.question.explanationZh}

學生追問：${params.userMessage}`;

  const response = await ai.models.generateContent({
    model: params.model,
    contents: prompt,
  });

  return response.text?.trim() || '抱歉，我暫時無法產生說明，請再試一次。';
}
