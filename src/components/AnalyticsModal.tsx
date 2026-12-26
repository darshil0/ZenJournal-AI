import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import type { JournalEntry } from '../types';
import { analyzeLocalSentiment } from '../utils/sentiment';

interface AnalyticsModalProps {
  entries: JournalEntry[];
  streak: number;
  onClose: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function plainWords(html: string): number {
  const plain = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim();
  return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
}

function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  entries,
  streak,
  onClose,
}) => {
  const metrics = useMemo(() => {
    const totalWords = entries.reduce((sum, e) => sum + plainWords(e.content), 0);
    const avgWords = entries.length > 0 ? Math.round(totalWords / entries.length) : 0;

    let pos = 0;
    let bal = 0;
    let heavy = 0;
    const weekdayCounts = new Array(7).fill(0) as number[];
    const dateSet = new Set<string>();
    const moodScoreByDay = new Map<string, number[]>();

    for (const entry of entries) {
      const s = analyzeLocalSentiment(`${entry.title} ${entry.content}`);
      if (s.label === 'Positive') pos++;
      else if (s.label === 'Heavy') heavy++;
      else bal++;

      const dt = new Date(entry.journaledAt);
      if (Number.isFinite(dt.getTime())) {
        weekdayCounts[dt.getDay()] += 1;
        const iso = toLocalDateStr(dt);
        dateSet.add(iso);
        if (entry.insight) {
          try {
            const parsed = JSON.parse(entry.insight) as { mood_score?: number };
            if (typeof parsed.mood_score === 'number' && Number.isFinite(parsed.mood_score)) {
              const arr = moodScoreByDay.get(iso) || [];
              arr.push(parsed.mood_score);
              moodScoreByDay.set(iso, arr);
            }
          } catch {
            // skip invalid insight JSON
          }
        }
      }
    }

    // Best streak
    const sortedDates = Array.from(dateSet).sort();
    let bestStreak = 0;
    let run = 0;
    let prevTime = -Infinity;
    for (const iso of sortedDates) {
      const [y, m, d] = iso.split('-').map(Number);
      const t = new Date(y, m - 1, d).getTime();
      if (Math.round((t - prevTime) / 86_400_000) === 1) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevTime = t;
    }

    // Last 28-day activity heatmap & mood trend
    const days: Array<{ iso: string; count: number; sentimentScore: number }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 27; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const iso = toLocalDateStr(dt);
      const matching = entries.filter((e) => toLocalDateStr(new Date(e.journaledAt)) === iso);
      const avgSent =
        matching.length > 0
          ? matching.reduce((acc, e) => acc + analyzeLocalSentiment(e.content).score, 0) / matching.length
          : 0;
      days.push({ iso, count: matching.length, sentimentScore: avgSent });
    }

    // 7-day moving average over the 28-day sentiment series (mapped to 0..100 for SVG)
    const trendPoints = days.map((_, idx) => {
      const slice = days.slice(Math.max(0, idx - 6), idx + 1).filter((d) => d.count > 0);
      const val =
        slice.length > 0
          ? slice.reduce((sum, d) => sum + d.sentimentScore, 0) / slice.length
          : 0;
      return {
        x: (idx / Math.max(1, days.length - 1)) * 100,
        y: 50 - val * 38,
      };
    });

    const maxWeekday = Math.max(1, ...weekdayCounts);

    return {
      totalWords,
      avgWords,
      pos,
      bal,
      heavy,
      bestStreak,
      weekdayCounts,
      maxWeekday,
      days,
      trendPoints,
    };
  }, [entries]);

  const totalSent = Math.max(1, metrics.pos + metrics.bal + metrics.heavy);
  const pathD = metrics.trendPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Journal analytics"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-md" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="relative w-full max-w-3xl max-h-[88vh] bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-7 py-5 border-b border-black/8 dark:border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-2xl font-serif italic text-gray-900 dark:text-white">Writing & Sentiment Insights</h2>
            <p className="text-xs text-gray-400 mt-0.5">Computed locally in your browser · No data leaves your device</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics"
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-7 space-y-8">
          {/* Headline KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pb-6 border-b border-black/6 dark:border-white/8">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Total entries</p>
              <p className="text-2xl font-light tabular-nums text-gray-900 dark:text-white mt-1">{entries.length}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Words written</p>
              <p className="text-2xl font-light tabular-nums text-gray-900 dark:text-white mt-1">
                {metrics.totalWords.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Avg per entry</p>
              <p className="text-2xl font-light tabular-nums text-gray-900 dark:text-white mt-1">
                {metrics.avgWords} <span className="text-xs text-gray-400">words</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Best streak</p>
              <p className="text-2xl font-light tabular-nums text-gray-900 dark:text-white mt-1">
                {metrics.bestStreak} <span className="text-xs text-gray-400">days</span>
                {streak > 0 && <span className="text-[11px] text-emerald-600 dark:text-emerald-400 ml-1.5">({streak} now)</span>}
              </p>
            </div>
          </div>

          {/* 28-day Sentiment Trend */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white">7-day moving sentiment trend</h3>
              <span className="text-xs text-gray-400">Last 28 days</span>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50/70 dark:bg-white/[0.04] border border-black/5 dark:border-white/8">
              <svg viewBox="0 0 100 60" className="w-full h-36 overflow-visible" role="img" aria-label="Sentiment moving average chart">
                <line x1="0" y1="30" x2="100" y2="30" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 2" />
                <path d={pathD} fill="none" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                <span>4 weeks ago</span>
                <span>Neutral baseline</span>
                <span>Today</span>
              </div>
            </div>
          </div>

          {/* Local Sentiment Balance */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white">Sentiment balance</h3>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-black/5 dark:bg-white/10">
              <div className="bg-emerald-500 h-full" style={{ width: `${(metrics.pos / totalSent) * 100}%` }} />
              <div className="bg-gray-300 dark:bg-white/30 h-full" style={{ width: `${(metrics.bal / totalSent) * 100}%` }} />
              <div className="bg-amber-500 h-full" style={{ width: `${(metrics.heavy / totalSent) * 100}%` }} />
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-gray-600 dark:text-gray-300 tabular-nums">
              <span>Positive: {metrics.pos}</span>
              <span>Balanced: {metrics.bal}</span>
              <span>Heavy / Reflective: {metrics.heavy}</span>
            </div>
          </div>

          {/* 28-Day Activity Heatmap & Day-of-week cadence */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white">28-day writing heatmap</h3>
              <div className="grid grid-cols-7 gap-1.5">
                {metrics.days.map((d) => (
                  <div
                    key={d.iso}
                    title={`${d.iso}: ${d.count} ${d.count === 1 ? 'entry' : 'entries'}`}
                    className={`aspect-square rounded-md ${
                      d.count === 0
                        ? 'bg-black/[0.05] dark:bg-white/[0.07]'
                        : d.count === 1
                          ? 'bg-emerald-300 dark:bg-emerald-500/40'
                          : 'bg-emerald-600 dark:bg-emerald-400'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white">Day-of-week cadence</h3>
              <div className="flex items-end gap-2 h-28 pt-2">
                {metrics.weekdayCounts.map((count, i) => (
                  <div key={WEEKDAYS[i]} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full rounded-t-md bg-emerald-500/80 transition-all"
                      style={{ height: `${Math.max(count > 0 ? 12 : 4, (count / metrics.maxWeekday) * 100)}%` }}
                      title={`${WEEKDAYS[i]}: ${count}`}
                    />
                    <span className="text-[11px] text-gray-400">{WEEKDAYS[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
