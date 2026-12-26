import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Loader2, ShieldAlert } from 'lucide-react';

interface VaultLockScreenProps {
  onUnlock: (passphrase: string) => Promise<void>;
  onResetVault: () => void;
}

export const VaultLockScreen: React.FC<VaultLockScreenProps> = ({
  onUnlock,
  onResetVault,
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    setError(null);
    setIsUnlocking(true);
    try {
      await onUnlock(passphrase);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect passphrase.');
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#FDFCFB] dark:bg-[#121212]">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-3xl p-8 shadow-xl space-y-6"
      >
        <div className="space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-serif italic text-gray-900 dark:text-white">
            ZenJournal Vault
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Your entries, 2027 vision board, and habits are encrypted locally with AES-GCM-256.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="unlock-passphrase" className="text-xs font-medium text-gray-600 dark:text-gray-300">
              Vault Passphrase
            </label>
            <input
              id="unlock-passphrase"
              type="password"
              autoFocus
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Enter passphrase to unlock"
              className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isUnlocking || !passphrase}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-50"
          >
            {isUnlocking && <Loader2 className="w-4 h-4 animate-spin" />}
            Unlock Journal
          </button>
        </form>

        <div className="pt-4 border-t border-black/6 dark:border-white/8 text-center">
          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              Forgot passphrase? Reset local vault
            </button>
          ) : (
            <div className="space-y-3 text-left bg-red-50/70 dark:bg-red-500/10 rounded-xl p-3.5">
              <div className="flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Resetting clears the encrypted vault in this browser permanently. Only proceed if you have a backup.</span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onResetVault}
                  className="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Reset Vault
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
