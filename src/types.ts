export interface EntryHistory {
  timestamp: string;
  content: string;
  title: string;
}

export interface JournalEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  journaledAt: string;
  content: string;
  title: string;
  insight?: string;
  mood?: string;
  tags: string[];
  history?: EntryHistory[];
}

export interface AIInsight {
  date: string;
  mood_score: number;
  mood_label: string;
  key_themes: string[];
  entry_summary: string;
  insight_of_the_day: string;
  reflection: string;
  follow_up_prompt: string;
  word_count: number;
  session_duration_mins: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mood?: string;
}

export interface WeeklySummary {
  avgMood: number;
  sessionCount: number;
  topMood: string;
  trend: string;
  moodDistribution: Record<string, number>;
  recurringThemes: string[];
}

export type AccentTheme = 'sage' | 'ocean' | 'lavender' | 'terracotta' | 'amber' | 'slate';

export type FontPairing = 'modern' | 'editorial' | 'literary' | 'mono';

export interface AppSettings {
  fontSize: string;
  theme: string;
  autosave: boolean;
  aiTone: string;
  accentTheme: AccentTheme;
  fontPairing: FontPairing;
  weeklyBackupReminder: boolean;
  lastEncryptedExportAt: string | null;
  backupReminderDismissedAt: string | null;
  aiConsentGranted: boolean;
}

export interface EncryptedVaultPayload {
  version: 1;
  format: 'zenjournal-encrypted-vault';
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  description?: string;
  color: string;
  targetPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD local dates
  createdAt: string;
}

export interface MeditationStats {
  totalSessions: number;
  totalMinutes: number;
  lastSessionAt: string | null;
}

export type PromptTheme =
  | 'Gratitude'
  | 'Clarity'
  | 'Growth'
  | 'Stress Relief'
  | 'Relationships'
  | 'Creativity'
  | 'Evening'
  | '2027 Vision';

export interface PromptLibraryItem {
  id: string;
  theme: PromptTheme;
  title: string;
  prompt: string;
  suggestedMood?: string;
  tags: string[];
}

export type VisionCardType = 'image' | 'goal' | 'affirmation' | 'ritual';

export type VisionCategory =
  | 'Health'
  | 'Career'
  | 'Travel'
  | 'Home'
  | 'Growth'
  | 'Mindset'
  | 'Relationships';

export interface VisionMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface VisionCard {
  id: string;
  type: VisionCardType;
  category: VisionCategory;
  title: string;
  body: string;
  imageUrl?: string;
  targetQuarter?: string;
  featured?: boolean;
  tone?: 'neutral' | 'sage' | 'sand' | 'slate';
  milestones?: VisionMilestone[];
  createdAt: string;
}

export interface VisionBoard {
  id: string;
  year: number;
  title: string;
  wordOfTheYear: string;
  intention: string;
  palette: string[];
  cards: VisionCard[];
  createdAt: string;
  updatedAt: string;
}

