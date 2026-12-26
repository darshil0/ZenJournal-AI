import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Check, Trash2, Edit3, X, BookOpen } from 'lucide-react';
import type { Habit } from '../types';
import { generateId } from '../utils/helpers';

interface HabitsViewProps {
  habits: Habit[];
  onChangeHabits: (habits: Habit[]) => void;
  onLogInJournal: (habitSummary: string) => void;
  onNotify: (message: string) => void;
}

const HABIT_COLORS = ['#059669', '#0284c7', '#7c3aed', '#d97706', '#e11d48', '#475569'];

function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRecentDates(days: number): Array<{ iso: string; dayShort: string; dayNum: number }> {
  const result = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    result.push({
      iso: toLocalDateStr(dt),
      dayShort: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
      dayNum: dt.getDate(),
    });
  }
  return result;
}

function computeHabitStreak(completedDates: string[]): number {
  const set = new Set(completedDates);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!set.has(toLocalDateStr(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(toLocalDateStr(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(toLocalDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  onChangeHabits,
  onLogInJournal,
  onNotify,
}) => {
  const last7 = useMemo(() => getRecentDates(7), []);
  const last28 = useMemo(() => getRecentDates(28), []);
  const todayIso = last7[last7.length - 1].iso;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Habit | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [targetPerWeek, setTargetPerWeek] = useState(5);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pendingDelete) setPendingDelete(null);
      else if (isModalOpen) setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, pendingDelete]);

  const completedToday = useMemo(
    () => habits.filter((h) => h.completedDates.includes(todayIso)).length,
    [habits, todayIso]
  );

  const openAdd = () => {
    setEditingHabit(null);
    setName('');
    setDescription('');
    setColor(HABIT_COLORS[0]);
    setTargetPerWeek(5);
    setIsModalOpen(true);
  };

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setName(habit.name);
    setDescription(habit.description || '');
    setColor(habit.color);
    setTargetPerWeek(habit.targetPerWeek);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editingHabit) {
      onChangeHabits(
        habits.map((h) =>
          h.id === editingHabit.id
            ? { ...h, name: trimmed, description: description.trim(), color, targetPerWeek }
            : h
        )
      );
      onNotify('Habit updated');
    } else {
      onChangeHabits([
        ...habits,
        {
          id: generateId(),
          name: trimmed,
          description: description.trim(),
          color,
          targetPerWeek,
          completedDates: [],
          createdAt: new Date().toISOString(),
        },
      ]);
      onNotify('Habit added');
    }
    setIsModalOpen(false);
  };

  const toggleDate = (habitId: string, iso: string) => {
    onChangeHabits(
      habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(iso);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== iso)
            : [...h.completedDates, iso].sort(),
        };
      })
    );
  };

  const handleLogToday = () => {
    const done = habits.filter((h) => h.completedDates.includes(todayIso)).map((h) => h.name);
    const pending = habits.filter((h) => !h.completedDates.includes(todayIso)).map((h) => h.name);
    const lines = [
      `Daily Habit Check-In (${completedToday}/${habits.length} completed)`,
      done.length ? `Completed: ${done.join(', ')}` : '',
      pending.length ? `Still open: ${pending.join(', ')}` : '',
    ].filter(Boolean);
    onLogInJournal(lines.join('\n'));
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#FDFCFB] dark:bg-[#121212]">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-black/8 dark:border-white/10">
          <div className="space-y-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Daily rhythm · <span className="tabular-nums">{completedToday}/{habits.length}</span> completed today
            </p>
            <h1 className="text-4xl font-serif italic font-normal text-gray-900 dark:text-white tracking-tight">
              Habit Tracker
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 max-w-xl">
              Track small daily practices alongside your reflections with live streaks and 28-day consistency strips.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {habits.length > 0 && (
              <button
                type="button"
                onClick={handleLogToday}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Log in Journal
              </button>
            )}
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Habit
            </button>
          </div>
        </div>

        {habits.length > 0 ? (
          <div className="space-y-4">
            {habits.map((habit) => {
              const streak = computeHabitStreak(habit.completedDates);
              const weekHits = last7.filter((d) => habit.completedDates.includes(d.iso)).length;
              const dateSet = new Set(habit.completedDates);
              return (
                <div
                  key={habit.id}
                  className="bg-white dark:bg-[#191919] border border-black/8 dark:border-white/10 rounded-2xl p-6 space-y-5"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: habit.color }}
                        />
                        <h3 className="text-base font-medium text-gray-900 dark:text-white truncate">
                          {habit.name}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                        {streak > 0 ? `${streak}-day streak` : 'No active streak'} · {weekHits}/{habit.targetPerWeek} this week
                        {habit.description ? ` · ${habit.description}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        {last7.map((d) => {
                          const done = dateSet.has(d.iso);
                          const isToday = d.iso === todayIso;
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={() => toggleDate(habit.id, d.iso)}
                              aria-label={`Mark ${habit.name} for ${d.iso}`}
                              aria-pressed={done}
                              className={`w-9 h-11 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] border transition-all ${
                                done
                                  ? 'text-white border-transparent'
                                  : isToday
                                    ? 'border-gray-400 dark:border-white/30 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5'
                                    : 'border-black/8 dark:border-white/10 text-gray-400 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-white/5'
                              }`}
                              style={done ? { backgroundColor: habit.color } : undefined}
                            >
                              <span>{d.dayShort}</span>
                              {done ? <Check className="w-3 h-3" /> : <span className="tabular-nums">{d.dayNum}</span>}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1 pl-2">
                        <button
                          type="button"
                          onClick={() => openEdit(habit)}
                          aria-label={`Edit ${habit.name}`}
                          className="p-2 rounded-lg text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(habit)}
                          aria-label={`Delete ${habit.name}`}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 28-day consistency strip */}
                  <div className="pt-3 border-t border-black/5 dark:border-white/6 flex items-center justify-between gap-4">
                    <span className="text-[11px] text-gray-400 whitespace-nowrap">28-day rhythm</span>
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {last28.map((d) => {
                        const done = dateSet.has(d.iso);
                        return (
                          <button
                            key={d.iso}
                            type="button"
                            onClick={() => toggleDate(habit.id, d.iso)}
                            title={d.iso}
                            aria-label={`${habit.name} on ${d.iso}`}
                            className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[3px] shrink-0 transition-transform hover:scale-125 ${
                              done ? '' : 'bg-black/6 dark:bg-white/10'
                            }`}
                            style={done ? { backgroundColor: habit.color } : undefined}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-20 text-center border border-dashed border-black/10 dark:border-white/10 rounded-2xl space-y-3">
            <h2 className="text-2xl font-serif italic text-gray-900 dark:text-white">Start your first daily habit</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Pair small routines like morning journaling, a walk outside, or evening reading with your daily reflections.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Habit
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={editingHabit ? 'Edit habit' : 'Add habit'}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <div onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-md" />
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onSubmit={handleSave}
              className="relative w-full max-w-md bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-serif italic text-gray-900 dark:text-white">
                  {editingHabit ? 'Edit Habit' : 'New Habit'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close habit dialog"
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="hb-name" className="text-xs font-medium text-gray-600 dark:text-gray-300">Name</label>
                <input
                  id="hb-name"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Morning walk, Read 20 pages"
                  className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="hb-desc" className="text-xs font-medium text-gray-600 dark:text-gray-300">Note (optional)</label>
                <input
                  id="hb-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Before coffee, no phone"
                  className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="hb-target" className="text-xs font-medium text-gray-600 dark:text-gray-300">Days per week</label>
                  <select
                    id="hb-target"
                    value={targetPerWeek}
                    onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>{n} {n === 1 ? 'day' : 'days'}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Color</span>
                  <div className="flex items-center gap-2 h-9">
                    {HABIT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        aria-label={`Select color ${c}`}
                        className={`w-6 h-6 rounded-full transition-transform ${color === c ? 'scale-110 ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-[#1A1A1A]' : ''}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {editingHabit ? 'Save Changes' : 'Add Habit'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingDelete && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Delete habit"
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <div onClick={() => setPendingDelete(null)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <div className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Delete habit?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                “{pendingDelete.name}” and its check-in history will be removed.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeHabits(habits.filter((h) => h.id !== pendingDelete.id));
                    setPendingDelete(null);
                    onNotify('Habit deleted');
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
