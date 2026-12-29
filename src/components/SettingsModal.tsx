import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  ArrowUpRight,
  ChevronRight,
  Lock,
  Unlock,
  Bell,
  Upload,
} from 'lucide-react';
import type { AppSettings, AccentTheme, FontPairing } from '../types';
import { ACCENT_THEMES, FONT_PAIRINGS } from '../data/themes';

interface SettingsModalProps {
  showSettings: boolean;
  setShowSettings: (show: boolean) => void;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  handleExport: () => void;
  onOpenEncryptedExport: () => void;
  onImportFile: (file: File) => void;
  isBackupDue: boolean;
  isVaultEnabled: boolean;
  onEnableVault: (passphrase: string) => Promise<void>;
  onLockVaultNow: () => void;
  onDisableVault: () => void;
}

function formatLastBackupLabel(iso: string | null): string {
  if (!iso) return 'No encrypted backup yet';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'No encrypted backup yet';
  const days = Math.floor((Date.now() - parsed) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Last encrypted backup: today';
  if (days === 1) return 'Last encrypted backup: 1 day ago';
  return `Last encrypted backup: ${days} days ago`;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  setShowSettings,
  settings,
  setSettings,
  handleExport,
  onOpenEncryptedExport,
  onImportFile,
  isBackupDue,
  isVaultEnabled,
  onEnableVault,
  onLockVaultNow,
  onDisableVault,
}) => {
  const [showVaultSetup, setShowVaultSetup] = useState(false);
  const [vaultPass, setVaultPass] = useState('');
  const [vaultConfirm, setVaultConfirm] = useState('');
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [isSettingUpVault, setIsSettingUpVault] = useState(false);

  const handleEnableVaultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultError(null);
    if (vaultPass.length < 6) {
      setVaultError('Choose a passphrase of at least 6 characters.');
      return;
    }
    if (vaultPass !== vaultConfirm) {
      setVaultError('Passphrases do not match.');
      return;
    }
    setIsSettingUpVault(true);
    try {
      await onEnableVault(vaultPass);
      setShowVaultSetup(false);
      setVaultPass('');
      setVaultConfirm('');
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Unable to enable vault lock.');
    } finally {
      setIsSettingUpVault(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setShowSettings(false)}
        className="absolute inset-0 bg-black/40 backdrop-blur-md"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        className="relative w-full max-w-lg max-h-[90vh] bg-white dark:bg-[#1A1A1A] border border-black/5 dark:border-white/10 rounded-[32px] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-8 py-6 border-b border-black/5 dark:border-white/10 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-2xl font-light tracking-tight font-serif italic text-gray-900 dark:text-white">Settings</h2>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-1">Themes, privacy & data</p>
          </div>
          <button
            type="button"
            onClick={() => setShowSettings(false)}
            aria-label="Close settings"
            className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto">
          {/* Appearance & Custom Themes */}
          <div className="space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Appearance & Themes</h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Theme Mode</span>
                <select
                  aria-label="Theme mode"
                  value={settings.theme}
                  onChange={(e) => setSettings(prev => ({ ...prev, theme: e.target.value }))}
                  className="text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 dark:text-white rounded-lg px-3 py-1.5 focus:outline-none"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Editor Font Size</span>
                <select
                  aria-label="Editor font size"
                  value={settings.fontSize}
                  onChange={(e) => setSettings(prev => ({ ...prev, fontSize: e.target.value }))}
                  className="text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 dark:text-white rounded-lg px-3 py-1.5 focus:outline-none"
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Companion Tone</span>
                <select
                  aria-label="Companion tone"
                  value={settings.aiTone}
                  onChange={(e) => setSettings(prev => ({ ...prev, aiTone: e.target.value }))}
                  className="text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 dark:text-white rounded-lg px-3 py-1.5 focus:outline-none"
                >
                  <option value="warm">Warm & Empathetic</option>
                  <option value="clinical">Clinical & Analytical</option>
                  <option value="poetic">Poetic & Metaphorical</option>
                  <option value="direct">Direct & Concise</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Auto-Save Edits</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autosave}
                  aria-label="Toggle auto-save edits"
                  onClick={() => setSettings(prev => ({ ...prev, autosave: !prev.autosave }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                    settings.autosave ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      settings.autosave ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Accent Palette</span>
              <div className="grid grid-cols-3 gap-2">
                {ACCENT_THEMES.map((opt) => {
                  const active = settings.accentTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSettings(prev => ({ ...prev, accentTheme: opt.id as AccentTheme }))}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-500/10'
                          : 'border-black/6 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{opt.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Font Pairing</span>
              <div className="grid grid-cols-2 gap-2">
                {FONT_PAIRINGS.map((fp) => {
                  const active = settings.fontPairing === fp.id;
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => setSettings(prev => ({ ...prev, fontPairing: fp.id as FontPairing }))}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-500/10'
                          : 'border-black/6 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <p className="text-sm font-medium text-gray-900 dark:text-white" style={{ fontFamily: fp.previewFont }}>
                        {fp.name}
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{fp.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* AI Consent */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">AI Privacy & Consent</h3>
            <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-transparent dark:border-white/5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Allow AI Analysis</p>
                <p className="text-[11px] text-gray-400 leading-snug mt-0.5">
                  Required before sending any entry or chat message to the server AI proxy (`store: false`).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(settings.aiConsentGranted)}
                aria-label="Toggle AI analysis consent"
                onClick={() =>
                  setSettings(prev => ({
                    ...prev,
                    aiConsentGranted: !prev.aiConsentGranted,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                  settings.aiConsentGranted
                    ? 'bg-emerald-600'
                    : 'bg-gray-300 dark:bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    settings.aiConsentGranted ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Privacy & Encryption */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Data Encryption</h3>
            {!isVaultEnabled ? (
              !showVaultSetup ? (
                <button
                  type="button"
                  onClick={() => setShowVaultSetup(true)}
                  className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all border border-transparent dark:border-white/5"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white dark:bg-white/10 rounded-xl shadow-sm">
                      <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Enable Vault Lock</p>
                      <p className="text-[10px] text-gray-400">Encrypt local storage with AES-GCM-256</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-500" />
                </button>
              ) : (
                <form onSubmit={handleEnableVaultSubmit} className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 space-y-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Your entries, vision boards, and habits will be encrypted in browser storage. Keep this passphrase safe—it cannot be recovered.
                  </p>
                  <input
                    type="password"
                    value={vaultPass}
                    onChange={(e) => setVaultPass(e.target.value)}
                    placeholder="New passphrase (min 6 chars)"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none"
                  />
                  <input
                    type="password"
                    value={vaultConfirm}
                    onChange={(e) => setVaultConfirm(e.target.value)}
                    placeholder="Confirm passphrase"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none"
                  />
                  {vaultError && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{vaultError}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowVaultSetup(false); setVaultError(null); }}
                      className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSettingUpVault}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
                    >
                      {isSettingUpVault ? 'Encrypting...' : 'Enable Lock'}
                    </button>
                  </div>
                </form>
              )
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Vault Encryption Active</p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">Stored data is AES-GCM-256 encrypted</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onLockVaultNow}
                    className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  >
                    Lock Now
                  </button>
                  <button
                    type="button"
                    onClick={onDisableVault}
                    aria-label="Disable vault encryption"
                    title="Disable vault encryption"
                    className="p-1.5 text-gray-500 hover:text-red-500 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Unlock className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Data Management & Import / Export */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">Backup & Import</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-transparent dark:border-white/5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 bg-white dark:bg-white/10 rounded-xl shadow-sm shrink-0">
                    <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Weekly Backup Reminder</p>
                    <p className="text-[11px] text-gray-400 leading-snug mt-0.5">
                      {formatLastBackupLabel(settings.lastEncryptedExportAt)}
                      {settings.weeklyBackupReminder && isBackupDue && (
                        <span className="ml-1.5 text-amber-600 dark:text-amber-400 font-medium">· Due</span>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.weeklyBackupReminder}
                  aria-label="Toggle weekly encrypted vault backup reminder"
                  onClick={() =>
                    setSettings(prev => ({
                      ...prev,
                      weeklyBackupReminder: !prev.weeklyBackupReminder,
                      backupReminderDismissedAt: !prev.weeklyBackupReminder
                        ? null
                        : prev.backupReminderDismissedAt,
                    }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                    settings.weeklyBackupReminder
                      ? 'bg-emerald-600'
                      : 'bg-gray-300 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      settings.weeklyBackupReminder ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={onOpenEncryptedExport}
                className="w-full flex items-center justify-between p-4 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-2xl transition-all group border border-emerald-200/60 dark:border-emerald-500/20"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white dark:bg-white/10 rounded-xl shadow-sm">
                    <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Export Encrypted Vault</p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">Passphrase-protected .zenlock.json backup</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-500/70 dark:text-emerald-400/70" />
              </button>

              <label className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all cursor-pointer border border-transparent dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white dark:bg-white/10 rounded-xl shadow-sm">
                    <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Import Journal</p>
                    <p className="text-[10px] text-gray-400">JSON, Day One, Markdown (.md), or .zenlock.json</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-500" />
                <input
                  type="file"
                  accept=".json,.md,.markdown,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportFile(file);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={handleExport}
                className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all group border border-transparent dark:border-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white dark:bg-white/10 rounded-xl shadow-sm">
                    <ArrowUpRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Export Journal</p>
                    <p className="text-[10px] text-gray-400">Download all entries as plain JSON</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-500" />
              </button>
            </div>
          </div>
        </div>

        <div className="px-8 py-5 bg-gray-50 dark:bg-white/5 border-t border-black/5 dark:border-white/10 shrink-0">
          <p className="text-[10px] text-center text-gray-400 leading-relaxed">
            ZenJournal AI stores your data locally in your browser.<br />
            Export encrypted backups regularly to keep your reflections safe.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};
