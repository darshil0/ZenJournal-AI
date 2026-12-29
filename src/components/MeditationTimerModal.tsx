import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Play, Pause, RotateCcw, BookOpen, Volume2, VolumeX } from 'lucide-react';
import type { MeditationStats } from '../types';

interface MeditationTimerModalProps {
  stats: MeditationStats;
  onCompleteSession: (minutes: number) => void;
  onReflectAfterSession: (minutes: number) => void;
  onClose: () => void;
}

const PRESETS = [3, 5, 10, 15, 20];

const BREATH_PATTERNS = {
  box: { label: 'Box 4-4-4-4', phases: [{ name: 'Inhale', s: 4 }, { name: 'Hold', s: 4 }, { name: 'Exhale', s: 4 }, { name: 'Rest', s: 4 }] },
  calm: { label: 'Calm 4-7-8', phases: [{ name: 'Inhale', s: 4 }, { name: 'Hold', s: 7 }, { name: 'Exhale', s: 8 }] },
  coherent: { label: 'Coherent 5-5', phases: [{ name: 'Inhale', s: 5 }, { name: 'Exhale', s: 5 }] },
} as const;

type PatternKey = keyof typeof BREATH_PATTERNS;

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      ctx.close().catch(() => undefined);
    };
    osc.start();
    osc.stop(ctx.currentTime + 2.5);
  } catch {
    // Web Audio may be blocked before interaction
  }
}

export const MeditationTimerModal: React.FC<MeditationTimerModalProps> = ({
  stats,
  onCompleteSession,
  onReflectAfterSession,
  onClose,
}) => {
  const [minutes, setMinutes] = useState(5);
  const [pattern, setPattern] = useState<PatternKey>('box');
  const [remainingSec, setRemainingSec] = useState(5 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
      setElapsedSec((e) => e + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || remainingSec > 0) return;
    setIsRunning(false);
    setIsComplete(true);
    if (!completedRef.current) {
      completedRef.current = true;
      if (soundEnabled) playSoftChime();
      onCompleteSession(minutes);
    }
  }, [isRunning, remainingSec, minutes, soundEnabled, onCompleteSession]);

  const handleSelectMinutes = (m: number) => {
    setIsRunning(false);
    setIsComplete(false);
    completedRef.current = false;
    setMinutes(m);
    setRemainingSec(m * 60);
    setElapsedSec(0);
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsComplete(false);
    completedRef.current = false;
    setRemainingSec(minutes * 60);
    setElapsedSec(0);
  };

  const currentBreath = (() => {
    const phases = BREATH_PATTERNS[pattern].phases;
    const cycleLen = phases.reduce((acc, p) => acc + p.s, 0);
    let t = elapsedSec % cycleLen;
    for (const ph of phases) {
      if (t < ph.s) return ph.name;
      t -= ph.s;
    }
    return phases[0].name;
  })();

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Reflection timer"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-md" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="relative w-full max-w-md bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-black/8 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-serif italic text-gray-900 dark:text-white">Reflection Timer</h2>
            <p className="text-[11px] text-gray-400 tabular-nums mt-0.5">
              {stats.totalSessions} sessions · {stats.totalMinutes} mindful mins
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close timer"
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-7 space-y-7 text-center">
          {/* Breathing circle */}
          <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
            <motion.div
              animate={{
                scale: isRunning ? (currentBreath === 'Inhale' ? 1.15 : currentBreath === 'Exhale' ? 0.88 : 1.05) : 1,
                opacity: isRunning ? 0.9 : 0.5,
              }}
              transition={{ duration: 1.6, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full bg-emerald-500/12 border border-emerald-500/30"
            />
            <div className="relative space-y-1">
              <div className="text-4xl font-light tracking-tight tabular-nums text-gray-900 dark:text-white">
                {mins}:{secs}
              </div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {isComplete ? 'Session complete' : isRunning ? currentBreath : 'Ready to pause'}
              </p>
            </div>
          </div>

          {/* Presets */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-1.5">
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSelectMinutes(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                    minutes === m
                      ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                      : 'text-gray-600 dark:text-gray-400 bg-black/[0.04] dark:bg-white/[0.06] hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-lg max-w-xs mx-auto">
              {(Object.keys(BREATH_PATTERNS) as PatternKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPattern(key)}
                  className={`flex-1 py-1 px-2 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    pattern === key
                      ? 'bg-white dark:bg-[#2A2A2A] text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {BREATH_PATTERNS[key].label}
                </button>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset timer"
              className="p-3 rounded-full bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/15 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (isComplete) {
                  handleReset();
                  setIsRunning(true);
                } else {
                  setIsRunning((r) => !r);
                }
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : isComplete ? 'Again' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => onReflectAfterSession(minutes)}
              aria-label="Open journal reflection"
              title="Open journal reflection"
              className="p-3 rounded-full bg-gray-100 dark:bg-white/10 text-emerald-600 dark:text-emerald-400 hover:bg-gray-200 dark:hover:bg-white/15 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
