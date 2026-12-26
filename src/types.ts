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

export interface AppSettings {
  fontSize: string;
  theme: string;
  autosave: boolean;
  aiTone: string;
  weeklyBackupReminder: boolean;
  lastEncryptedExportAt: string | null;
  backupReminderDismissedAt: string | null;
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

