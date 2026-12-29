import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { X, Search, Bookmark, ArrowRight } from 'lucide-react';
import { PROMPT_LIBRARY, PROMPT_THEMES } from '../data/promptLibrary';
import type { PromptLibraryItem, PromptTheme } from '../types';

interface PromptLibraryModalProps {
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onUsePrompt: (item: PromptLibraryItem) => void;
  onClose: () => void;
}

export const PromptLibraryModal: React.FC<PromptLibraryModalProps> = ({
  favoriteIds,
  onToggleFavorite,
  onUsePrompt,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [themeFilter, setThemeFilter] = useState<'All' | 'Saved' | PromptTheme>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROMPT_LIBRARY.filter((item) => {
      const matchTheme =
        themeFilter === 'All'
          ? true
          : themeFilter === 'Saved'
            ? favoriteIds.includes(item.id)
            : item.theme === themeFilter;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.theme.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q));
      return matchTheme && matchSearch;
    });
  }, [search, themeFilter, favoriteIds]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Prompt library"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-md" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="relative w-full max-w-3xl max-h-[88vh] bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-5 border-b border-black/8 dark:border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-2xl font-serif italic text-gray-900 dark:text-white">Prompt Library</h2>
            <p className="text-xs text-gray-400 mt-0.5">{PROMPT_LIBRARY.length} curated prompts across 8 themes</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt library"
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-3 border-b border-black/5 dark:border-white/8 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search prompts"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prompts by keyword or theme..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', 'Saved', ...PROMPT_THEMES] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setThemeFilter(t)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  themeFilter === t
                    ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/8'
                }`}
              >
                {t === 'Saved' ? `Saved (${favoriteIds.length})` : t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((item) => {
                const isFav = favoriteIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-gray-50/70 dark:bg-white/[0.04] border border-black/6 dark:border-white/8 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {item.theme} · {item.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={isFav ? 'Remove bookmark' : 'Bookmark prompt'}
                          aria-pressed={isFav}
                          className={`p-1 rounded-lg transition-colors ${
                            isFav
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-gray-400 hover:text-gray-700 dark:hover:text-white'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                      <p className="text-[15px] font-serif italic text-gray-900 dark:text-white leading-relaxed">
                        “{item.prompt}”
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUsePrompt(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline self-start"
                    >
                      Write from prompt
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-sm text-gray-400 py-14">No prompts match your filter.</p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
