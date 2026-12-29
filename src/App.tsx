/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  BookOpen,
  Clock,
  Save,
  Sparkles,
  Loader2,
  ShieldCheck,
  X,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Image from '@tiptap/extension-image';
import {
  JournalEntry,
  AIInsight,
  ChatMessage,
  WeeklySummary,
  AppSettings,
  VisionBoard,
  VisionCard,
  Habit,
  MeditationStats,
  EncryptedVaultPayload,
  PromptLibraryItem,
} from './types';
import {
  generateJournalInsight,
  chatWithAI,
  generateWeeklySummary,
  generatePersonalizedPrompt,
} from './services/ai';
import { SEED_ENTRIES } from './data/seedEntries';
import { createDefault2027VisionBoard } from './data/visionDefaults';

// Components
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { EditorSection } from './components/EditorSection';
import { AIInsightView, WeeklySummaryOverlay } from './components/Insights';
import { ChatOverlay } from './components/ChatOverlay';
import { SettingsModal } from './components/SettingsModal';
import { EncryptedExportModal } from './components/EncryptedExportModal';
const VisionBoardView = React.lazy(() =>
  import('./components/VisionBoardView').then((m) => ({ default: m.VisionBoardView }))
);
const HabitsView = React.lazy(() =>
  import('./components/HabitsView').then((m) => ({ default: m.HabitsView }))
);
const MeditationTimerModal = React.lazy(() =>
  import('./components/MeditationTimerModal').then((m) => ({ default: m.MeditationTimerModal }))
);
const PromptLibraryModal = React.lazy(() =>
  import('./components/PromptLibraryModal').then((m) => ({ default: m.PromptLibraryModal }))
);
const AnalyticsModal = React.lazy(() =>
  import('./components/AnalyticsModal').then((m) => ({ default: m.AnalyticsModal }))
);
import { VaultLockScreen } from './components/VaultLockScreen';

// Utils
import { generateId } from './utils/helpers';
import {
  encryptVaultBackup,
  decryptVaultBackup,
  isEncryptedVaultPayload,
} from './utils/crypto';
import { parseZenJournalJson, parseMarkdownEntry } from './utils/importers';
import {
  computeStreak,
  convertChatToEntry,
  convertVisionCardToEntry,
  countWords,
  createHistorySnapshot,
  escapeHtml,
  isSafeUrl,
  loadArrayWithBackup,
  matchesDateRange,
  matchesSearchQuery,
} from './utils/journal';

const VISION_BOARDS_STORAGE_KEY = 'zenjournal_vision_boards';
const HABITS_STORAGE_KEY = 'zenjournal_habits';
const MEDITATION_STORAGE_KEY = 'zenjournal_meditation_stats';
const PROMPT_FAVS_STORAGE_KEY = 'zenjournal_prompt_favorites';
const CHAT_MESSAGES_STORAGE_KEY = 'zenjournal_chat_messages';
const ENCRYPTED_VAULT_STORAGE_KEY = 'zenjournal_encrypted_vault';
const ENTRIES_STORAGE_KEY = 'zenjournal_entries';
const SETTINGS_STORAGE_KEY = 'zenjournal_settings';

const BACKUP_REMINDER_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

const DEFAULT_SETTINGS: AppSettings = {
  fontSize: 'medium',
  theme: 'system',
  autosave: true,
  aiTone: 'warm',
  accentTheme: 'sage',
  fontPairing: 'modern',
  weeklyBackupReminder: true,
  lastEncryptedExportAt: null,
  backupReminderDismissedAt: null,
  aiConsentGranted: false,
};

function hasStoredVault(): boolean {
  try {
    const raw = localStorage.getItem(ENCRYPTED_VAULT_STORAGE_KEY);
    if (!raw) return false;
    return isEncryptedVaultPayload(JSON.parse(raw));
  } catch {
    return false;
  }
}

function loadSettingsFromStorage(): AppSettings {
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!saved) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(saved) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      autosave: typeof parsed.autosave === 'boolean' ? parsed.autosave : DEFAULT_SETTINGS.autosave,
      accentTheme: parsed.accentTheme || DEFAULT_SETTINGS.accentTheme,
      fontPairing: parsed.fontPairing || DEFAULT_SETTINGS.fontPairing,
      weeklyBackupReminder:
        typeof parsed.weeklyBackupReminder === 'boolean'
          ? parsed.weeklyBackupReminder
          : DEFAULT_SETTINGS.weeklyBackupReminder,
      lastEncryptedExportAt:
        typeof parsed.lastEncryptedExportAt === 'string' ? parsed.lastEncryptedExportAt : null,
      backupReminderDismissedAt:
        typeof parsed.backupReminderDismissedAt === 'string'
          ? parsed.backupReminderDismissedAt
          : null,
      aiConsentGranted:
        typeof parsed.aiConsentGranted === 'boolean' ? parsed.aiConsentGranted : false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type PendingAction = 'insight' | 'summary' | 'prompt' | null;

export default function App() {
  const initialCorruptWarningRef = useRef<string | null>(null);

  const [isVaultLocked, setIsVaultLocked] = useState<boolean>(() => hasStoredVault());
  const [vaultPassphrase, setVaultPassphrase] = useState<string | null>(null);
  const [pendingVaultImport, setPendingVaultImport] = useState<EncryptedVaultPayload | null>(null);
  const [importPassphrase, setImportPassphrase] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const [entries, setEntries] = useState<JournalEntry[]>(() => {
    if (hasStoredVault()) return [];
    const { items, corrupted } = loadArrayWithBackup<JournalEntry>(
      localStorage,
      ENTRIES_STORAGE_KEY
    );
    if (corrupted) {
      initialCorruptWarningRef.current =
        'Recovered from unreadable journal data. A raw backup was kept in browser storage.';
    }
    return items;
  });

  const [selectedId, setSelectedIdState] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'journal' | 'vision' | 'habits'>('journal');

  const [habits, setHabits] = useState<Habit[]>(() => {
    if (hasStoredVault()) return [];
    return loadArrayWithBackup<Habit>(localStorage, HABITS_STORAGE_KEY).items;
  });

  const [meditationStats, setMeditationStats] = useState<MeditationStats>(() => {
    if (hasStoredVault()) return { totalSessions: 0, totalMinutes: 0, lastSessionAt: null };
    try {
      const raw = localStorage.getItem(MEDITATION_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as MeditationStats;
    } catch {
      // ignore invalid JSON
    }
    return { totalSessions: 0, totalMinutes: 0, lastSessionAt: null };
  });

  const [favoritePromptIds, setFavoritePromptIds] = useState<string[]>(() => {
    if (hasStoredVault()) return [];
    const { items } = loadArrayWithBackup<string>(localStorage, PROMPT_FAVS_STORAGE_KEY);
    return items.filter((x): x is string => typeof x === 'string');
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    if (hasStoredVault()) return [];
    return loadArrayWithBackup<ChatMessage>(localStorage, CHAT_MESSAGES_STORAGE_KEY).items;
  });

  const [visionBoards, setVisionBoards] = useState<VisionBoard[]>(() => {
    if (hasStoredVault()) return [createDefault2027VisionBoard()];
    const { items, corrupted } = loadArrayWithBackup<VisionBoard>(
      localStorage,
      VISION_BOARDS_STORAGE_KEY
    );
    if (corrupted && !initialCorruptWarningRef.current) {
      initialCorruptWarningRef.current =
        'Recovered from unreadable vision board data. A raw backup was preserved.';
    }
    return items.length > 0 ? items : [createDefault2027VisionBoard()];
  });

  const [activeBoardId, setActiveBoardId] = useState<string>(
    () => visionBoards[0]?.id || 'vision-2027-starter'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [generatingEntryId, setGeneratingEntryId] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [urlDialog, setUrlDialog] = useState<{
    kind: 'image' | 'link';
    title: string;
    placeholder: string;
    initialValue: string;
    allowEmpty?: boolean;
  } | null>(null);
  const [urlDialogValue, setUrlDialogValue] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Copied to clipboard');
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEncryptedExport, setShowEncryptedExport] = useState(false);
  const [isPromptLibraryOpen, setIsPromptLibraryOpen] = useState(false);
  const [isTimerOpen, setIsTimerOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(loadSettingsFromStorage);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [includeEntryContext, setIncludeEntryContext] = useState(true);

  // Summary state
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Personalized prompt state (explicit opt-in only — never auto-sent on load)
  const [dailyPrompt, setDailyPrompt] = useState<string>('');
  const [isPromptLoading, setIsPromptLoading] = useState(false);

  // Consent prompt modal for one-click AI actions when not yet opted in
  const [pendingConsentAction, setPendingConsentAction] = useState<PendingAction>(null);

  const historyDropdownRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingEditRef = useRef<{ targetId: string; html: string } | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  const autosaveRef = useRef<boolean>(settings.autosave);
  const isRemoteSyncRef = useRef(false);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    autosaveRef.current = settings.autosave;
  }, [settings.autosave]);

  // Mark root mounted so fatal startup fallback doesn't fire after hydration
  useEffect(() => {
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.setAttribute('data-mounted', 'true');
  }, []);

  const triggerToast = useCallback((message: string) => {
    setToastMessage(message);
    setShowToast(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setShowToast(false);
    }, 2800);
  }, []);

  // Show corrupt-recovery warning once after mount
  useEffect(() => {
    if (initialCorruptWarningRef.current) {
      triggerToast(initialCorruptWarningRef.current);
      initialCorruptWarningRef.current = null;
    }
  }, [triggerToast]);

  // Click-outside handler for history dropdown
  useEffect(() => {
    if (!showHistory) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (historyDropdownRef.current && !historyDropdownRef.current.contains(e.target as Node)) {
        setShowHistory(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showHistory]);

  const flushPendingSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    const pending = pendingEditRef.current;
    if (!pending) return;
    pendingEditRef.current = null;

    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== pending.targetId) return e;
        if (e.content === pending.html) return e;
        const now = new Date().toISOString();
        const snapshotted = createHistorySnapshot(e, now, false);
        return { ...snapshotted, content: pending.html, updatedAt: now };
      })
    );
  }, []);

  const setSelectedId = useCallback(
    (nextId: string | null) => {
      if (nextId !== selectedIdRef.current) {
        flushPendingSave();
      }
      setSelectedIdState(nextId);
    },
    [flushPendingSave]
  );

  // Flush pending edits before page hide / unload so edits within 1s are never lost
  useEffect(() => {
    const handleBeforeUnload = () => flushPendingSave();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const selectedEntry = useMemo(() => {
    return entries.find((e) => e.id === selectedId);
  }, [entries, selectedId]);

  // Recreate editor per selectedId so undo/redo history is completely isolated per entry
  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          link: { openOnClick: false },
        }),
        Image.configure({
          allowBase64: true,
        }),
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        Placeholder.configure({
          placeholder: 'Start writing your thoughts...',
        }),
      ],
      content: selectedEntry?.content || '',
      onUpdate: ({ editor: ed }) => {
        const html = ed.getHTML();
        const targetId = selectedIdRef.current;
        if (!targetId) return;

        pendingEditRef.current = { targetId, html };
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

        if (autosaveRef.current) {
          saveTimeoutRef.current = setTimeout(() => {
            saveTimeoutRef.current = null;
            const pending = pendingEditRef.current;
            if (!pending) return;
            pendingEditRef.current = null;

            setEntries((prev) =>
              prev.map((e) => {
                if (e.id !== pending.targetId) return e;
                const now = new Date().toISOString();
                const snapshotted = createHistorySnapshot(e, now, false);
                return { ...snapshotted, content: pending.html, updatedAt: now };
              })
            );
          }, 800);
        }
      },
    },
    [selectedId]
  );

  // Sync external updates (e.g. version restore or cross-tab sync) for the active entry
  useEffect(() => {
    if (!editor || !selectedEntry) return;
    if (pendingEditRef.current?.targetId === selectedEntry.id) return;
    const currentHtml = editor.getHTML();
    if (currentHtml !== selectedEntry.content) {
      editor.commands.setContent(selectedEntry.content, { emitUpdate: false });
    }
  }, [editor, selectedEntry?.id, selectedEntry?.content]);

  // Persist encrypted vault or plaintext localStorage with quota error handling
  useEffect(() => {
    if (isVaultLocked) return;
    if (isRemoteSyncRef.current) {
      isRemoteSyncRef.current = false;
      return;
    }

    if (vaultPassphrase) {
      let cancelled = false;
      encryptVaultBackup(
        {
          entries,
          visionBoards,
          habits,
          meditationStats,
          favoritePromptIds,
          chatMessages,
          updatedAt: new Date().toISOString(),
        },
        vaultPassphrase
      )
        .then((payload) => {
          if (cancelled) return;
          try {
            localStorage.setItem(ENCRYPTED_VAULT_STORAGE_KEY, JSON.stringify(payload));
            localStorage.removeItem(ENTRIES_STORAGE_KEY);
            localStorage.removeItem(VISION_BOARDS_STORAGE_KEY);
            localStorage.removeItem(HABITS_STORAGE_KEY);
            localStorage.removeItem(MEDITATION_STORAGE_KEY);
            localStorage.removeItem(PROMPT_FAVS_STORAGE_KEY);
            localStorage.removeItem(CHAT_MESSAGES_STORAGE_KEY);
            setStorageWarning(null);
          } catch {
            setStorageWarning(
              'Browser storage is full. Remove large embedded images or export an encrypted backup.'
            );
          }
        })
        .catch((err) => console.error('Failed to persist encrypted vault', err));
      return () => {
        cancelled = true;
      };
    }

    try {
      localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
      localStorage.setItem(VISION_BOARDS_STORAGE_KEY, JSON.stringify(visionBoards));
      localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
      localStorage.setItem(MEDITATION_STORAGE_KEY, JSON.stringify(meditationStats));
      localStorage.setItem(PROMPT_FAVS_STORAGE_KEY, JSON.stringify(favoritePromptIds));
      localStorage.setItem(CHAT_MESSAGES_STORAGE_KEY, JSON.stringify(chatMessages));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Browser storage is full — recent changes may not save. Remove large images or export a backup.'
      );
    }
  }, [
    entries,
    visionBoards,
    habits,
    meditationStats,
    favoritePromptIds,
    chatMessages,
    isVaultLocked,
    vaultPassphrase,
  ]);

  // Cross-tab sync so two open tabs don't silently clobber each other
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (isVaultLocked || vaultPassphrase) return;
      if (!event.key || !event.newValue) return;
      try {
        if (event.key === ENTRIES_STORAGE_KEY) {
          const next = JSON.parse(event.newValue);
          if (Array.isArray(next)) {
            isRemoteSyncRef.current = true;
            setEntries(next);
          }
        } else if (event.key === VISION_BOARDS_STORAGE_KEY) {
          const next = JSON.parse(event.newValue);
          if (Array.isArray(next) && next.length > 0) {
            isRemoteSyncRef.current = true;
            setVisionBoards(next);
          }
        } else if (event.key === HABITS_STORAGE_KEY) {
          const next = JSON.parse(event.newValue);
          if (Array.isArray(next)) {
            isRemoteSyncRef.current = true;
            setHabits(next);
          }
        } else if (event.key === CHAT_MESSAGES_STORAGE_KEY) {
          const next = JSON.parse(event.newValue);
          if (Array.isArray(next)) {
            isRemoteSyncRef.current = true;
            setChatMessages(next);
          }
        } else if (event.key === SETTINGS_STORAGE_KEY) {
          setSettings(loadSettingsFromStorage());
        }
      } catch {
        // ignore invalid remote payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isVaultLocked, vaultPassphrase]);

  // Persist settings & apply theme/font/accent with live OS preference tracking
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors on settings
    }

    const root = window.document.documentElement;
    root.setAttribute('data-accent', settings.accentTheme || 'sage');
    root.setAttribute('data-font', settings.fontPairing || 'modern');
    root.setAttribute('data-editor-size', settings.fontSize || 'medium');

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const isDark =
        settings.theme === 'dark' || (settings.theme === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', isDark);
    };
    applyTheme();

    if (settings.theme === 'system') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [settings]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => tags.add(t)));
    return Array.from(tags).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries
      .filter((e) => {
        const matchesSearch = matchesSearchQuery(e, searchQuery);
        const matchesTag =
          selectedTags.length === 0 || selectedTags.every((tag) => e.tags.includes(tag));
        const matchesDate = matchesDateRange(e.journaledAt, dateRange.start, dateRange.end);
        return matchesSearch && matchesTag && matchesDate;
      })
      .sort((a, b) => new Date(b.journaledAt).getTime() - new Date(a.journaledAt).getTime());
  }, [entries, searchQuery, selectedTags, dateRange]);

  const streak = useMemo(() => computeStreak(entries), [entries]);

  const createNewEntry = useCallback(() => {
    flushPendingSave();
    const now = new Date().toISOString();
    const newEntry: JournalEntry = {
      id: generateId(),
      createdAt: now,
      updatedAt: now,
      journaledAt: now,
      title: 'Untitled Reflection',
      content: '',
      tags: [],
    };
    setEntries((prev) => [newEntry, ...prev]);
    setSelectedIdState(newEntry.id);
    setActiveView('journal');
  }, [flushPendingSave]);

  const updateEntry = useCallback((id: string, updates: Partial<JournalEntry>) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e
      )
    );
  }, []);

  const handleRestoreVersion = useCallback(
    (id: string, version: { content: string; title: string }) => {
      flushPendingSave();
      setEntries((prev) =>
        prev.map((e) => {
          if (e.id !== id) return e;
          const now = new Date().toISOString();
          // Always snapshot the current text before restoring so nothing is discarded
          const snapshotted = createHistorySnapshot(e, now, true);
          return {
            ...snapshotted,
            content: version.content,
            title: version.title,
            updatedAt: now,
          };
        })
      );
      setShowHistory(false);
      triggerToast('Version restored (previous text saved to history)');
    },
    [flushPendingSave, triggerToast]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      setConfirmDialog({
        title: 'Delete entry?',
        message: 'This reflection and its version history will be permanently removed from your journal.',
        confirmLabel: 'Delete Entry',
        onConfirm: () => {
          if (pendingEditRef.current?.targetId === id) {
            pendingEditRef.current = null;
            if (saveTimeoutRef.current) {
              clearTimeout(saveTimeoutRef.current);
              saveTimeoutRef.current = null;
            }
          }
          setEntries((prev) => prev.filter((e) => e.id !== id));
          setSelectedIdState((prev) => (prev === id ? null : prev));
          triggerToast('Entry deleted');
        },
      });
    },
    [triggerToast]
  );

  const handleSave = useCallback(() => {
    const currentId = selectedIdRef.current;
    if (!currentId || !editor) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    pendingEditRef.current = null;

    setIsSaving(true);
    const html = editor.getHTML();

    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== currentId) return e;
        const now = new Date().toISOString();
        const snapshotted = createHistorySnapshot(e, now, false);
        return { ...snapshotted, content: html, updatedAt: now };
      })
    );

    setTimeout(() => setIsSaving(false), 700);
  }, [editor]);

  // Safe keyboard shortcuts without hijacking native browser Ctrl+F / Ctrl+N
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSidebarOpen(true);
        setTimeout(() => {
          (
            document.querySelector(
              'input[aria-label="Search reflections"]'
            ) as HTMLInputElement | null
          )?.focus();
        }, 60);
      }
      if (e.key === 'Escape') {
        setConfirmDialog(null);
        setUrlDialog(null);
        setPendingConsentAction(null);
        setPendingVaultImport(null);
        setShowEncryptedExport(false);
        setIsPromptLibraryOpen(false);
        setIsTimerOpen(false);
        setIsAnalyticsOpen(false);
        setShowSettings(false);
        setIsChatOpen(false);
        setIsSummaryOpen(false);
        setShowHistory(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  const handleExport = () => {
    flushPendingSave();
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const linkElement = document.createElement('a');
    linkElement.href = url;
    linkElement.download = `zenjournal-export-${new Date().toISOString().split('T')[0]}.json`;
    linkElement.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportEncryptedVault = useCallback(
    async (passphrase: string) => {
      flushPendingSave();
      const payload = await encryptVaultBackup(
        {
          entries,
          visionBoards,
          habits,
          meditationStats,
          favoritePromptIds,
          chatMessages,
          exportedAt: new Date().toISOString(),
        },
        passphrase
      );
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const linkElement = document.createElement('a');
      linkElement.href = url;
      linkElement.download = `zenjournal-vault-${new Date().toISOString().split('T')[0]}.zenlock.json`;
      linkElement.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      const now = new Date().toISOString();
      setSettings((prev) => ({
        ...prev,
        lastEncryptedExportAt: now,
        backupReminderDismissedAt: null,
      }));
      triggerToast('Encrypted vault backup saved');
    },
    [
      entries,
      visionBoards,
      habits,
      meditationStats,
      favoritePromptIds,
      chatMessages,
      flushPendingSave,
      triggerToast,
    ]
  );

  const backupReminder = useMemo(() => {
    const now = Date.now();
    const lastExportMs = settings.lastEncryptedExportAt
      ? Date.parse(settings.lastEncryptedExportAt)
      : NaN;
    const hasRecentExport =
      Number.isFinite(lastExportMs) && now - lastExportMs < BACKUP_REMINDER_INTERVAL_MS;
    const isDue = !hasRecentExport;

    const dismissedMs = settings.backupReminderDismissedAt
      ? Date.parse(settings.backupReminderDismissedAt)
      : NaN;
    const isSnoozed =
      Number.isFinite(dismissedMs) && now - dismissedMs < BACKUP_REMINDER_INTERVAL_MS;

    const daysSince = Number.isFinite(lastExportMs)
      ? Math.max(0, Math.floor((now - lastExportMs) / (24 * 60 * 60 * 1000)))
      : null;

    const detail =
      daysSince === null
        ? 'No encrypted backup saved yet.'
        : `Last encrypted backup was ${daysSince} ${daysSince === 1 ? 'day' : 'days'} ago.`;

    return {
      isDue,
      isVisible: Boolean(
        settings.weeklyBackupReminder && entries.length > 0 && isDue && !isSnoozed && !isFocusMode
      ),
      detail,
    };
  }, [
    settings.weeklyBackupReminder,
    settings.lastEncryptedExportAt,
    settings.backupReminderDismissedAt,
    entries.length,
    isFocusMode,
  ]);

  const handleDismissBackupReminder = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      backupReminderDismissedAt: new Date().toISOString(),
    }));
  }, []);

  const addImage = () => {
    setUrlDialogValue('');
    setUrlDialog({
      kind: 'image',
      title: 'Insert Image URL',
      placeholder: 'https://example.com/photo.jpg',
      initialValue: '',
      allowEmpty: false,
    });
  };

  const setLink = () => {
    const previousUrl = editor?.getAttributes('link').href || '';
    setUrlDialogValue(previousUrl);
    setUrlDialog({
      kind: 'link',
      title: previousUrl ? 'Edit Link URL' : 'Insert Link URL',
      placeholder: 'https://example.com or mailto:name@example.com',
      initialValue: previousUrl,
      allowEmpty: true,
    });
  };

  const handleUrlDialogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlDialog) return;
    const trimmed = urlDialogValue.trim();

    if (urlDialog.kind === 'image') {
      if (!trimmed) {
        triggerToast('Please enter an image URL.');
        return;
      }
      if (!isSafeUrl(trimmed, true)) {
        triggerToast('Please enter a valid http(s) image URL.');
        return;
      }
      editor?.chain().focus().setImage({ src: trimmed }).run();
      setUrlDialog(null);
      return;
    }

    if (!trimmed) {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      setUrlDialog(null);
      return;
    }
    if (!isSafeUrl(trimmed, false)) {
      triggerToast('Only http(s) and mailto links are allowed.');
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    setUrlDialog(null);
  };

  const handleCopyPrompt = (text: string) => {
    if (!navigator.clipboard?.writeText) {
      triggerToast('Clipboard access is unavailable in this browser.');
      return;
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        triggerToast('Copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        triggerToast('Could not copy to clipboard. Please copy manually.');
      });
  };

  const handleSeedData = () => {
    flushPendingSave();
    setEntries((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const newEntries = SEED_ENTRIES.filter((e) => !existingIds.has(e.id));
      return [...newEntries, ...prev];
    });
    if (SEED_ENTRIES.length > 0) {
      setSelectedIdState(SEED_ENTRIES[0].id);
    }
  };

  const runGeneratePrompt = useCallback(async () => {
    setIsPromptLoading(true);
    try {
      const prompt = await generatePersonalizedPrompt(entries);
      setDailyPrompt(prompt);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : 'Unable to generate prompt.');
    } finally {
      setIsPromptLoading(false);
    }
  }, [entries, triggerToast]);

  const handleGeneratePromptClick = () => {
    if (!settings.aiConsentGranted) {
      setPendingConsentAction('prompt');
      return;
    }
    void runGeneratePrompt();
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;
    if (!settings.aiConsentGranted) {
      setChatError('Enable AI Companion above before sending messages.');
      return;
    }

    setChatError(null);
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...chatMessages, userMessage];
    setChatMessages(nextMessages);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const activeHtml =
        selectedEntry && pendingEditRef.current?.targetId === selectedEntry.id
          ? pendingEditRef.current.html
          : selectedEntry?.content || '';
      const entryContext =
        includeEntryContext && selectedEntry
          ? {
              title: selectedEntry.title,
              mood: selectedEntry.mood,
              tags: selectedEntry.tags,
              content: activeHtml,
            }
          : null;

      const response = await chatWithAI(nextMessages, settings.aiTone, entryContext);
      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Failed to reach AI companion.');
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleConvertChatToEntry = useCallback(() => {
    if (chatMessages.length === 0) return;
    flushPendingSave();
    const entry = convertChatToEntry(chatMessages, {
      id: generateId(),
      relatedEntryTitle: selectedEntry?.title || undefined,
    });
    setEntries((prev) => [entry, ...prev]);
    setSelectedIdState(entry.id);
    setActiveView('journal');
    setIsChatOpen(false);
    triggerToast('Saved chat thread as a journal entry');
  }, [chatMessages, selectedEntry?.title, flushPendingSave, triggerToast]);

  const handleClearChat = useCallback(() => {
    setConfirmDialog({
      title: 'Clear companion history?',
      message: 'This removes your saved companion conversation from this browser.',
      confirmLabel: 'Clear History',
      onConfirm: () => {
        setChatMessages([]);
        setChatError(null);
        triggerToast('Companion history cleared');
      },
    });
  }, [triggerToast]);

  const runGenerateSummary = useCallback(async () => {
    setSummaryError(null);
    setIsSummaryLoading(true);
    setIsSummaryOpen(true);
    try {
      const summary = await generateWeeklySummary(entries);
      setWeeklySummary(summary);
    } catch (error) {
      setSummaryError(error instanceof Error ? error.message : 'Failed to generate weekly summary.');
    } finally {
      setIsSummaryLoading(false);
    }
  }, [entries]);

  const handleGenerateSummary = () => {
    if (!settings.aiConsentGranted) {
      setPendingConsentAction('summary');
      return;
    }
    void runGenerateSummary();
  };

  const runGenerateInsight = useCallback(async () => {
    const targetEntry = selectedEntry;
    if (!targetEntry || generatingEntryId) return;

    const latestHtml =
      editor && selectedIdRef.current === targetEntry.id
        ? editor.getHTML()
        : targetEntry.content;
    if (countWords(latestHtml) === 0) {
      triggerToast('Write a few words before requesting AI insights.');
      return;
    }

    // Flush latest edits immediately so Insights analyzes current text
    if (pendingEditRef.current?.targetId === targetEntry.id) {
      flushPendingSave();
    }

    setGeneratingEntryId(targetEntry.id);
    try {
      const insight = await generateJournalInsight(latestHtml);
      updateEntry(targetEntry.id, { insight: JSON.stringify(insight) });
      triggerToast('AI insights ready');
    } catch (error) {
      triggerToast(error instanceof Error ? error.message : 'Failed to generate insights.');
    } finally {
      setGeneratingEntryId(null);
    }
  }, [selectedEntry, generatingEntryId, editor, flushPendingSave, updateEntry, triggerToast]);

  const handleGenerateInsight = () => {
    if (!settings.aiConsentGranted) {
      setPendingConsentAction('insight');
      return;
    }
    void runGenerateInsight();
  };

  const handleConfirmAIConsent = () => {
    const action = pendingConsentAction;
    setSettings((prev) => ({ ...prev, aiConsentGranted: true }));
    setPendingConsentAction(null);
    if (action === 'insight') void runGenerateInsight();
    else if (action === 'summary') void runGenerateSummary();
    else if (action === 'prompt') void runGeneratePrompt();
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase().replace(/,/g, '');
      if (tag && selectedEntry && !selectedEntry.tags.includes(tag)) {
        updateEntry(selectedEntry.id, { tags: [...selectedEntry.tags, tag] });
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (selectedEntry) {
      updateEntry(selectedEntry.id, {
        tags: selectedEntry.tags.filter((t) => t !== tagToRemove),
      });
    }
  };

  const parsedInsight = useMemo(() => {
    if (!selectedEntry?.insight) return null;
    try {
      return JSON.parse(selectedEntry.insight) as AIInsight;
    } catch {
      return null;
    }
  }, [selectedEntry]);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleAnswerReflection = (prompt: string) => {
    if (!editor) return;
    const currentContent = editor.getHTML();
    const safePrompt = escapeHtml(prompt);
    editor
      .chain()
      .focus()
      .setContent(
        `${currentContent}<p><br/></p><p><strong>Reflecting on:</strong> ${safePrompt}</p><p></p>`
      )
      .run();
  };

  const handleReflectBoardInJournal = useCallback(
    (board: VisionBoard) => {
      flushPendingSave();
      const now = new Date().toISOString();
      const goals = board.cards.filter((c) => c.type === 'goal');
      const affirmations = board.cards.filter((c) => c.type === 'affirmation');
      const sections: string[] = [
        `<h2>${escapeHtml(String(board.year))} Intention — ${escapeHtml(board.wordOfTheYear)}</h2>`,
        board.intention ? `<p>${escapeHtml(board.intention)}</p>` : '',
      ];

      if (goals.length > 0) {
        sections.push('<h3>Goals on My Board</h3><ul>');
        for (const g of goals) {
          const doneCount = (g.milestones || []).filter((m) => m.done).length;
          const totalCount = (g.milestones || []).length;
          const status = totalCount > 0 ? ` (${doneCount}/${totalCount} milestones)` : '';
          sections.push(
            `<li><strong>${escapeHtml(g.title)}</strong>${escapeHtml(status)}${g.body ? ` — ${escapeHtml(g.body)}` : ''}</li>`
          );
        }
        sections.push('</ul>');
      }

      if (affirmations.length > 0) {
        sections.push('<h3>Words to Return To</h3>');
        for (const a of affirmations) {
          sections.push(`<blockquote>${escapeHtml(a.body || a.title)}</blockquote>`);
        }
      }

      sections.push(
        '<h3>Reflection</h3><p>Which single step on this board feels most alive for me this week?</p><p></p>'
      );

      const entry: JournalEntry = {
        id: generateId(),
        createdAt: now,
        updatedAt: now,
        journaledAt: now,
        title: `${board.title} Reflection`,
        content: sections.filter(Boolean).join(''),
        tags: ['vision', String(board.year)],
      };

      setEntries((prev) => [entry, ...prev]);
      setSelectedIdState(entry.id);
      setActiveView('journal');
      triggerToast('Created reflection from vision board');
    },
    [flushPendingSave, triggerToast]
  );

  const handleReflectCardInJournal = useCallback(
    (card: VisionCard, board: VisionBoard) => {
      flushPendingSave();
      const entry = convertVisionCardToEntry(card, board.year, { id: generateId() });
      setEntries((prev) => [entry, ...prev]);
      setSelectedIdState(entry.id);
      setActiveView('journal');
      triggerToast('Created reflection from vision card');
    },
    [flushPendingSave, triggerToast]
  );

  const handleCreateVisionBoard = useCallback((board: VisionBoard) => {
    setVisionBoards((prev) => [board, ...prev]);
    setActiveBoardId(board.id);
  }, []);

  const handleUpdateVisionBoard = useCallback((updated: VisionBoard) => {
    setVisionBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  }, []);

  const handleDeleteVisionBoard = useCallback(
    (id: string) => {
      setVisionBoards((prev) => {
        const next = prev.filter((b) => b.id !== id);
        if (next.length === 0) return prev;
        if (activeBoardId === id) {
          setActiveBoardId(next[0].id);
        }
        return next;
      });
    },
    [activeBoardId]
  );

  const handleEnableVault = useCallback(
    async (passphrase: string) => {
      flushPendingSave();
      const payload = await encryptVaultBackup(
        {
          entries,
          visionBoards,
          habits,
          meditationStats,
          favoritePromptIds,
          chatMessages,
          updatedAt: new Date().toISOString(),
        },
        passphrase
      );
      localStorage.setItem(ENCRYPTED_VAULT_STORAGE_KEY, JSON.stringify(payload));
      localStorage.removeItem(ENTRIES_STORAGE_KEY);
      localStorage.removeItem(VISION_BOARDS_STORAGE_KEY);
      localStorage.removeItem(HABITS_STORAGE_KEY);
      localStorage.removeItem(MEDITATION_STORAGE_KEY);
      localStorage.removeItem(PROMPT_FAVS_STORAGE_KEY);
      localStorage.removeItem(CHAT_MESSAGES_STORAGE_KEY);
      setVaultPassphrase(passphrase);
      triggerToast('Vault encryption enabled');
    },
    [
      entries,
      visionBoards,
      habits,
      meditationStats,
      favoritePromptIds,
      chatMessages,
      flushPendingSave,
      triggerToast,
    ]
  );

  const handleUnlockVault = useCallback(
    async (passphrase: string) => {
      const raw = localStorage.getItem(ENCRYPTED_VAULT_STORAGE_KEY);
      if (!raw) throw new Error('No encrypted vault found.');
      const payload = JSON.parse(raw);
      if (!isEncryptedVaultPayload(payload)) {
        throw new Error('Encrypted vault data is corrupted.');
      }
      const bundle = await decryptVaultBackup<{
        entries?: JournalEntry[];
        visionBoards?: VisionBoard[];
        habits?: Habit[];
        meditationStats?: MeditationStats;
        favoritePromptIds?: string[];
        chatMessages?: ChatMessage[];
      }>(payload, passphrase);
      setEntries(Array.isArray(bundle.entries) ? bundle.entries : []);
      setVisionBoards(
        Array.isArray(bundle.visionBoards) && bundle.visionBoards.length > 0
          ? bundle.visionBoards
          : [createDefault2027VisionBoard()]
      );
      setHabits(Array.isArray(bundle.habits) ? bundle.habits : []);
      if (bundle.meditationStats) setMeditationStats(bundle.meditationStats);
      setFavoritePromptIds(
        Array.isArray(bundle.favoritePromptIds) ? bundle.favoritePromptIds : []
      );
      setChatMessages(Array.isArray(bundle.chatMessages) ? bundle.chatMessages : []);
      setVaultPassphrase(passphrase);
      setIsVaultLocked(false);
      triggerToast('Vault unlocked');
    },
    [triggerToast]
  );

  const handleLockVaultNow = useCallback(() => {
    flushPendingSave();
    setShowSettings(false);
    setVaultPassphrase(null);
    setIsVaultLocked(true);
  }, [flushPendingSave]);

  const handleDisableVault = useCallback(() => {
    localStorage.removeItem(ENCRYPTED_VAULT_STORAGE_KEY);
    setVaultPassphrase(null);
    setIsVaultLocked(false);
    triggerToast('Vault encryption disabled');
  }, [triggerToast]);

  const handleResetVault = useCallback(() => {
    localStorage.removeItem(ENCRYPTED_VAULT_STORAGE_KEY);
    setEntries([]);
    setVisionBoards([createDefault2027VisionBoard()]);
    setHabits([]);
    setMeditationStats({ totalSessions: 0, totalMinutes: 0, lastSessionAt: null });
    setFavoritePromptIds([]);
    setChatMessages([]);
    setVaultPassphrase(null);
    setIsVaultLocked(false);
    triggerToast('Local vault reset');
  }, [triggerToast]);

  const mergeImportedBundle = useCallback(
    (
      bundle: {
        entries?: JournalEntry[];
        visionBoards?: VisionBoard[];
        habits?: Habit[];
        chatMessages?: ChatMessage[];
      },
      sourceLabel: string
    ) => {
      const incomingEntries = Array.isArray(bundle.entries) ? bundle.entries : [];
      if (incomingEntries.length > 0) {
        setEntries((prev) => {
          const existing = new Set(prev.map((e) => e.id));
          const fresh = incomingEntries.filter((e) => !existing.has(e.id));
          return [...fresh, ...prev];
        });
      }
      if (Array.isArray(bundle.visionBoards) && bundle.visionBoards.length > 0) {
        setVisionBoards((prev) => {
          const existing = new Set(prev.map((b) => b.id));
          const fresh = bundle.visionBoards!.filter((b) => !existing.has(b.id));
          return [...prev, ...fresh];
        });
      }
      if (Array.isArray(bundle.habits) && bundle.habits.length > 0) {
        setHabits((prev) => {
          const existing = new Set(prev.map((h) => h.id));
          const fresh = bundle.habits!.filter((h) => !existing.has(h.id));
          return [...prev, ...fresh];
        });
      }
      if (Array.isArray(bundle.chatMessages) && bundle.chatMessages.length > 0) {
        setChatMessages((prev) => {
          const existing = new Set(prev.map((m) => m.id));
          const fresh = bundle.chatMessages!.filter((m) => !existing.has(m.id));
          return [...prev, ...fresh];
        });
      }
      triggerToast(
        `Imported ${incomingEntries.length} ${incomingEntries.length === 1 ? 'entry' : 'entries'} from ${sourceLabel}`
      );
    },
    [triggerToast]
  );

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        if (/\.json$/i.test(file.name)) {
          const parsed = JSON.parse(text);
          if (isEncryptedVaultPayload(parsed)) {
            setImportPassphrase('');
            setImportError(null);
            setPendingVaultImport(parsed);
            return;
          }
          const { entries: importedEntries, format } = parseZenJournalJson(text);
          mergeImportedBundle(
            {
              entries: importedEntries,
              visionBoards: Array.isArray(parsed?.visionBoards) ? parsed.visionBoards : undefined,
              habits: Array.isArray(parsed?.habits) ? parsed.habits : undefined,
              chatMessages: Array.isArray(parsed?.chatMessages) ? parsed.chatMessages : undefined,
            },
            format
          );
        } else {
          const mdEntry = parseMarkdownEntry(file.name, text);
          mergeImportedBundle({ entries: [mdEntry] }, 'Markdown');
        }
      } catch (err) {
        triggerToast(err instanceof Error ? err.message : 'Unable to import file');
      }
    },
    [mergeImportedBundle, triggerToast]
  );

  const handleConfirmVaultImport = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!pendingVaultImport) return;
      setImportError(null);
      try {
        const bundle = await decryptVaultBackup<{
          entries?: JournalEntry[];
          visionBoards?: VisionBoard[];
          habits?: Habit[];
          chatMessages?: ChatMessage[];
        }>(pendingVaultImport, importPassphrase);
        mergeImportedBundle(bundle, 'Encrypted Vault');
        setPendingVaultImport(null);
        setImportPassphrase('');
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Incorrect passphrase.');
      }
    },
    [pendingVaultImport, importPassphrase, mergeImportedBundle]
  );

  const handleUsePromptFromLibrary = useCallback(
    (item: PromptLibraryItem) => {
      flushPendingSave();
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        id: generateId(),
        createdAt: now,
        updatedAt: now,
        journaledAt: now,
        title: item.title,
        mood: item.suggestedMood,
        tags: item.tags,
        content: `<blockquote>${escapeHtml(item.prompt)}</blockquote><p></p>`,
      };
      setEntries((prev) => [entry, ...prev]);
      setSelectedIdState(entry.id);
      setActiveView('journal');
      setIsPromptLibraryOpen(false);
      triggerToast('Prompt added to new entry');
    },
    [flushPendingSave, triggerToast]
  );

  const handleLogHabitsInJournal = useCallback(
    (summary: string) => {
      flushPendingSave();
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        id: generateId(),
        createdAt: now,
        updatedAt: now,
        journaledAt: now,
        title: 'Daily Habit Check-In',
        content: summary
          .split('\n')
          .map((line) => `<p>${escapeHtml(line)}</p>`)
          .join(''),
        tags: ['habits'],
      };
      setEntries((prev) => [entry, ...prev]);
      setSelectedIdState(entry.id);
      setActiveView('journal');
      triggerToast('Logged habits to journal');
    },
    [flushPendingSave, triggerToast]
  );

  if (isVaultLocked) {
    return (
      <VaultLockScreen
        onUnlock={handleUnlockVault}
        onResetVault={handleResetVault}
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden font-sans relative">
      <Sidebar
        isFocusMode={isFocusMode}
        isSidebarOpen={isSidebarOpen}
        isMobile={isMobile}
        setIsSidebarOpen={setIsSidebarOpen}
        streak={streak}
        createNewEntry={createNewEntry}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setDateRange={setDateRange}
        dateRange={dateRange}
        selectedTags={selectedTags}
        setSelectedTags={setSelectedTags}
        allTags={allTags}
        filteredEntries={filteredEntries}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        setShowSettings={setShowSettings}
        handleSeedData={handleSeedData}
        handleGenerateSummary={handleGenerateSummary}
        isSummaryLoading={isSummaryLoading}
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenPrompts={() => setIsPromptLibraryOpen(true)}
        onOpenTimer={() => setIsTimerOpen(true)}
        onOpenAnalytics={() => setIsAnalyticsOpen(true)}
      />

      <main className="flex-1 flex flex-col bg-white dark:bg-[#121212] relative overflow-hidden">
        <Header
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          selectedEntry={selectedEntry}
          isFocusMode={isFocusMode}
          setIsFocusMode={setIsFocusMode}
          setIsChatOpen={setIsChatOpen}
          handleGenerateSummary={handleGenerateSummary}
          isSummaryLoading={isSummaryLoading}
          handleSave={handleSave}
          isSaving={isSaving}
          handleGenerateInsight={handleGenerateInsight}
          isGenerating={Boolean(selectedEntry && generatingEntryId === selectedEntry.id)}
          deleteEntry={deleteEntry}
          activeView={activeView}
        />

        {storageWarning && (
          <div
            role="alert"
            className="px-4 lg:px-6 py-2 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{storageWarning}</span>
          </div>
        )}

        <AnimatePresence initial={false}>
          {backupReminder.isVisible && (
            <motion.div
              key="backup-reminder-banner"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-b border-emerald-500/15 bg-emerald-50/70 dark:bg-emerald-500/10"
            >
              <div className="px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">
                    <span className="font-medium">Weekly backup reminder:</span>{' '}
                    <span className="text-emerald-800/80 dark:text-emerald-200/75">
                      {backupReminder.detail}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowEncryptedExport(true)}
                    className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors"
                  >
                    Export backup
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissBackupReminder}
                    className="px-2.5 py-1 rounded-full text-emerald-800/70 dark:text-emerald-200/70 hover:bg-emerald-500/10 transition-colors"
                  >
                    Remind later
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissBackupReminder}
                    aria-label="Dismiss weekly backup reminder for 7 days"
                    className="p-1 rounded-full text-emerald-800/60 dark:text-emerald-200/60 hover:bg-emerald-500/10 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {activeView === 'vision' ? (
          <React.Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-gray-400">Loading Vision Board...</div>}>
            <VisionBoardView
              boards={visionBoards}
              activeBoardId={activeBoardId}
              onSelectBoard={setActiveBoardId}
              onCreateBoard={handleCreateVisionBoard}
              onUpdateBoard={handleUpdateVisionBoard}
              onDeleteBoard={handleDeleteVisionBoard}
              onReflectInJournal={handleReflectBoardInJournal}
              onReflectCardInJournal={handleReflectCardInJournal}
              onNotify={triggerToast}
            />
          </React.Suspense>
        ) : activeView === 'habits' ? (
          <React.Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-gray-400">Loading Habits...</div>}>
            <HabitsView
              habits={habits}
              onChangeHabits={setHabits}
              onLogInJournal={handleLogHabitsInJournal}
              onNotify={triggerToast}
            />
          </React.Suspense>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-6 sm:px-8 py-10 sm:py-12">
              {selectedEntry ? (
                <div className="space-y-8">
                  <EditorSection
                    selectedEntry={selectedEntry}
                    updateEntry={updateEntry}
                    handleRestoreVersion={handleRestoreVersion}
                    showHistory={showHistory}
                    setShowHistory={setShowHistory}
                    historyDropdownRef={historyDropdownRef}
                    editor={editor}
                    tagInput={tagInput}
                    setTagInput={setTagInput}
                    handleAddTag={handleAddTag}
                    removeTag={removeTag}
                    setLink={setLink}
                    addImage={addImage}
                    fontSize={settings.fontSize}
                    onVoiceError={triggerToast}
                  />

                  <AIInsightView
                    isFocusMode={isFocusMode}
                    parsedInsight={parsedInsight}
                    selectedEntryInsight={selectedEntry.insight}
                    handleCopyPrompt={handleCopyPrompt}
                    copied={copied}
                    showJsonPreview={showJsonPreview}
                    setShowJsonPreview={setShowJsonPreview}
                    onAnswerReflection={handleAnswerReflection}
                  />
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-8 py-16">
                  <div className="space-y-4">
                    <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto opacity-70">
                      <BookOpen className="w-10 h-10 text-gray-400" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-semibold dark:text-white">
                        Select a reflection
                      </h2>
                      <p className="text-gray-500 max-w-sm mx-auto mt-1">
                        Choose an entry from the sidebar or create a new one to start journaling.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={createNewEntry}
                      className="px-6 py-2 bg-black dark:bg-white dark:text-black text-white rounded-full text-sm font-medium hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
                    >
                      New Entry
                    </button>
                  </div>

                  {dailyPrompt ? (
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="max-w-md p-8 bg-emerald-50 dark:bg-emerald-500/5 rounded-3xl border border-emerald-100 dark:border-emerald-500/20 relative"
                    >
                      <div className="absolute -top-3 left-8 px-3 py-1 bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-widest rounded-full shadow-lg">
                        Personalized Prompt
                      </div>
                      <p className="text-emerald-900 dark:text-emerald-400 text-lg font-serif italic leading-relaxed">
                        &ldquo;{dailyPrompt}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={handleGeneratePromptClick}
                        disabled={isPromptLoading}
                        className="mt-6 text-[10px] font-bold text-emerald-600/70 hover:text-emerald-600 uppercase tracking-widest flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
                      >
                        {isPromptLoading ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        New Prompt
                      </button>
                    </motion.div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGeneratePromptClick}
                      disabled={isPromptLoading}
                      className="px-4 py-2 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-medium hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      {isPromptLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {settings.aiConsentGranted
                        ? 'Generate Daily Prompt'
                        : 'Generate AI Prompt (Opt-In)'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === 'journal' && selectedEntry && (
          <footer className="h-10 border-t border-black/5 dark:border-white/5 flex items-center justify-between px-6 bg-white/80 dark:bg-[#121212]/80 backdrop-blur-sm text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest shrink-0">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {countWords(selectedEntry.content)} words
              </span>
              <span>
                Last saved:{' '}
                {new Date(selectedEntry.updatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
              {vaultPassphrase ? <Lock className="w-3 h-3" /> : <Save className="w-3 h-3" />}
              {vaultPassphrase ? 'Vault Encrypted' : 'Saved Locally'}
            </div>
          </footer>
        )}
      </main>

      <AnimatePresence>
        {showToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[110] px-6 py-3 bg-emerald-600 text-white rounded-full shadow-lg flex items-center gap-2 text-sm font-medium max-w-[90vw] text-center"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!isFocusMode && isChatOpen && (
          <ChatOverlay
            key="chat-overlay"
            isFocusMode={isFocusMode}
            isChatOpen={isChatOpen}
            setIsChatOpen={setIsChatOpen}
            chatMessages={chatMessages}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleSendMessage={handleSendMessage}
            isChatLoading={isChatLoading}
            chatError={chatError}
            onDismissError={() => setChatError(null)}
            onClearChat={handleClearChat}
            onConvertToEntry={handleConvertChatToEntry}
            aiConsentGranted={settings.aiConsentGranted}
            onGrantAIConsent={() => setSettings((prev) => ({ ...prev, aiConsentGranted: true }))}
            selectedEntryTitle={selectedEntry?.title || null}
            includeEntryContext={includeEntryContext}
            setIncludeEntryContext={setIncludeEntryContext}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSummaryOpen && (
          <WeeklySummaryOverlay
            key="weekly-summary-overlay"
            isSummaryOpen={isSummaryOpen}
            setIsSummaryOpen={setIsSummaryOpen}
            isSummaryLoading={isSummaryLoading}
            weeklySummary={weeklySummary}
            summaryError={summaryError}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            key="settings-modal"
            showSettings={showSettings}
            setShowSettings={setShowSettings}
            settings={settings}
            setSettings={setSettings}
            handleExport={handleExport}
            onOpenEncryptedExport={() => setShowEncryptedExport(true)}
            onImportFile={handleImportFile}
            isBackupDue={backupReminder.isDue}
            isVaultEnabled={Boolean(vaultPassphrase)}
            onEnableVault={handleEnableVault}
            onLockVaultNow={handleLockVaultNow}
            onDisableVault={handleDisableVault}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEncryptedExport && (
          <EncryptedExportModal
            key="encrypted-export-modal"
            entryCount={entries.length}
            onClose={() => setShowEncryptedExport(false)}
            onConfirmExport={handleExportEncryptedVault}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isPromptLibraryOpen && (
          <React.Suspense fallback={null}>
            <PromptLibraryModal
              key="prompt-library-modal"
              favoriteIds={favoritePromptIds}
              onToggleFavorite={(id) =>
                setFavoritePromptIds((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                )
              }
              onUsePrompt={handleUsePromptFromLibrary}
              onClose={() => setIsPromptLibraryOpen(false)}
            />
          </React.Suspense>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isTimerOpen && (
          <React.Suspense fallback={null}>
            <MeditationTimerModal
              key="meditation-timer-modal"
              stats={meditationStats}
              onCompleteSession={(mins) =>
                setMeditationStats((prev) => ({
                  totalSessions: prev.totalSessions + 1,
                  totalMinutes: prev.totalMinutes + mins,
                  lastSessionAt: new Date().toISOString(),
                }))
              }
              onReflectAfterSession={(mins) => {
                flushPendingSave();
                setIsTimerOpen(false);
                const now = new Date().toISOString();
                const entry: JournalEntry = {
                  id: generateId(),
                  createdAt: now,
                  updatedAt: now,
                  journaledAt: now,
                  title: `${mins}-Minute Reflection`,
                  mood: 'Calm',
                  tags: ['mindfulness'],
                  content: `<p>Just completed a quiet ${mins}-minute pause. What feels most present right now?</p><p></p>`,
                };
                setEntries((prev) => [entry, ...prev]);
                setSelectedIdState(entry.id);
                setActiveView('journal');
              }}
              onClose={() => setIsTimerOpen(false)}
            />
          </React.Suspense>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAnalyticsOpen && (
          <React.Suspense fallback={null}>
            <AnalyticsModal
              key="analytics-modal"
              entries={entries}
              streak={streak}
              onClose={() => setIsAnalyticsOpen(false)}
            />
          </React.Suspense>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingConsentAction && (
          <motion.div
            key="ai-consent-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Enable AI features"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setPendingConsentAction(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-md"
            />
            <div className="relative w-full max-w-md bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-serif italic text-gray-900 dark:text-white">
                    Share with AI Proxy?
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Your entries never leave your device without permission
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                To generate insights, prompts, or summaries, ZenJournal AI sends only the relevant entry text to our server proxy route (`store: false` — inputs are not stored server-side). You can turn this off anytime in Settings.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingConsentAction(null)}
                  className="px-4 py-2 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl"
                >
                  Keep Local Only
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAIConsent}
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                >
                  Allow & Continue
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingVaultImport && (
          <motion.div
            key="import-vault-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Unlock encrypted backup"
            className="fixed inset-0 z-[95] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setPendingVaultImport(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-md"
            />
            <form
              onSubmit={handleConfirmVaultImport}
              className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-lg font-serif italic text-gray-900 dark:text-white">
                Decrypt Vault Backup
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Enter the passphrase used when this `.zenlock.json` file was exported.
              </p>
              <input
                type="password"
                autoFocus
                value={importPassphrase}
                onChange={(e) => setImportPassphrase(e.target.value)}
                placeholder="Backup passphrase"
                className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none"
              />
              {importError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {importError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingVaultImport(null)}
                  className="px-4 py-2 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Decrypt & Import
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-app Confirmation Dialog (replaces window.confirm) */}
      <AnimatePresence>
        {confirmDialog && (
          <motion.div
            key="confirm-dialog-modal"
            role="dialog"
            aria-modal="true"
            aria-label={confirmDialog.title}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setConfirmDialog(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                {confirmDialog.title}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {confirmDialog.message}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const action = confirmDialog.onConfirm;
                    setConfirmDialog(null);
                    action();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  {confirmDialog.confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-app URL Input Dialog (replaces window.prompt) */}
      <AnimatePresence>
        {urlDialog && (
          <motion.div
            key="url-dialog-modal"
            role="dialog"
            aria-modal="true"
            aria-label={urlDialog.title}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setUrlDialog(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <form
              onSubmit={handleUrlDialogSubmit}
              className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                {urlDialog.title}
              </h3>
              <input
                type="text"
                autoFocus
                aria-label={urlDialog.title}
                value={urlDialogValue}
                onChange={(e) => setUrlDialogValue(e.target.value)}
                placeholder={urlDialog.placeholder}
                className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              {urlDialog.allowEmpty && urlDialog.initialValue && (
                <p className="text-[11px] text-gray-400">
                  Leave empty to remove the current link.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUrlDialog(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {urlDialog.kind === 'image' ? 'Insert Image' : 'Save Link'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
