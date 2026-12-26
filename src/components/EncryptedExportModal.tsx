import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Lock, ShieldCheck, Loader2 } from 'lucide-react';

interface EncryptedExportModalProps {
  entryCount: number;
  onClose: () => void;
  onConfirmExport: (passphrase: string) => Promise<void>;
}

export const EncryptedExportModal: React.FC<EncryptedExportModalProps> = ({
  entryCount,
  onClose,
  onConfirmExport,
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (passphrase.length < 6) {
      setError('Please enter a passphrase with at least 6 characters.');
      return;
    }
    if (passphrase !== confirmPassphrase) {
      setError('Passphrases do not match.');
      return;
    }

    setIsExporting(true);
    try {
      await onConfirmExport(passphrase);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create encrypted backup.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="encrypted-export-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => !isExporting && onClose()}
        className="absolute inset-0 bg-black/50 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        className="relative w-full max-w-md bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/10 rounded-[32px] shadow-2xl overflow-hidden"
      >
        <div className="p-6 sm:p-7 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl text-emerald-600 dark:text-emerald-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="encrypted-export-title"
                className="text-xl font-light tracking-tight font-serif italic text-gray-900 dark:text-white"
              >
                Encrypted Vault Backup
              </h2>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-0.5">
                AES-GCM-256 · {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            aria-label="Close encrypted backup dialog"
            className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Your journal is encrypted locally in your browser before download. Keep this passphrase safe—it cannot be recovered if lost.
          </p>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="vault-passphrase"
                className="block text-[11px] font-bold uppercase tracking-widest text-gray-400"
              >
                Passphrase
              </label>
              <input
                id="vault-passphrase"
                type="password"
                autoComplete="new-password"
                autoFocus
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="vault-passphrase-confirm"
                className="block text-[11px] font-bold uppercase tracking-widest text-gray-400"
              >
                Confirm Passphrase
              </label>
              <input
                id="vault-passphrase-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Re-enter passphrase"
                className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-black/5 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200/60 dark:border-red-500/20 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isExporting}
              className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-full transition-colors disabled:opacity-60"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Encrypting...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Download Backup
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
