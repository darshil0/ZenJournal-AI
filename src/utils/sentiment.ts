import { stripHtmlAndDecode } from './journal';

const POSITIVE_WORDS = new Set([
  'grateful', 'gratitude', 'happy', 'joy', 'joyful', 'calm', 'peace', 'peaceful', 'relaxed',
  'hopeful', 'hope', 'proud', 'excited', 'love', 'loved', 'kind', 'kindness', 'energized',
  'clear', 'clarity', 'inspired', 'inspire', 'content', 'balanced', 'better', 'good', 'great',
  'wonderful', 'amazing', 'refreshed', 'rested', 'strong', 'confident', 'safe', 'warm',
  'creative', 'progress', 'win', 'achieved', 'present', 'mindful', 'thankful', 'smile', 'laugh',
]);

const HEAVY_WORDS = new Set([
  'anxious', 'anxiety', 'stress', 'stressed', 'overwhelmed', 'sad', 'lonely', 'tired',
  'exhausted', 'frustrated', 'angry', 'mad', 'worried', 'worry', 'fear', 'scared', 'doubt',
  'stuck', 'numb', 'heavy', 'hurt', 'lost', 'confused', 'drained', 'burnout', 'hard', 'difficult',
  'pain', 'grief', 'guilty', 'ashamed', 'tension', 'restless', 'sleepless', 'bad', 'worst',
  'failed', 'miss', 'missed', 'cry', 'crying', 'down', 'low',
]);

export interface SentimentResult {
  score: number; // -1 to +1
  label: 'Positive' | 'Balanced' | 'Heavy';
  positiveHits: number;
  heavyHits: number;
}

export function analyzeLocalSentiment(htmlOrText: string): SentimentResult {
  const plain = stripHtmlAndDecode(htmlOrText).toLowerCase();
  const words = plain.match(/[a-z']+/g) || [];
  let pos = 0;
  let neg = 0;
  for (const w of words) {
    if (POSITIVE_WORDS.has(w)) pos++;
    if (HEAVY_WORDS.has(w)) neg++;
  }
  const total = pos + neg;
  if (total === 0) {
    return { score: 0, label: 'Balanced', positiveHits: 0, heavyHits: 0 };
  }
  const score = Math.max(-1, Math.min(1, (pos - neg) / total));
  const label: SentimentResult['label'] =
    score >= 0.2 ? 'Positive' : score <= -0.2 ? 'Heavy' : 'Balanced';
  return { score, label, positiveHits: pos, heavyHits: neg };
}
