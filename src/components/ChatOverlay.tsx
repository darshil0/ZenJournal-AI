import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  X,
  Sparkles,
  Send,
  AlertCircle,
  BookOpen,
  FilePlus2,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { ChatMessage } from '../types';

interface ChatOverlayProps {
  isFocusMode: boolean;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  chatMessages: ChatMessage[];
  chatInput: string;
  setChatInput: (input: string) => void;
  handleSendMessage: () => void;
  isChatLoading: boolean;
  chatError: string | null;
  onDismissError: () => void;
  onClearChat: () => void;
  onConvertToEntry: () => void;
  aiConsentGranted: boolean;
  onGrantAIConsent: () => void;
  selectedEntryTitle?: string | null;
  includeEntryContext: boolean;
  setIncludeEntryContext: (include: boolean) => void;
}

export const ChatOverlay: React.FC<ChatOverlayProps> = ({
  setIsChatOpen,
  chatMessages,
  chatInput,
  setChatInput,
  handleSendMessage,
  isChatLoading,
  chatError,
  onDismissError,
  onClearChat,
  onConvertToEntry,
  aiConsentGranted,
  onGrantAIConsent,
  selectedEntryTitle,
  includeEntryContext,
  setIncludeEntryContext,
}) => {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages.length, isChatLoading, chatError]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ZenJournal AI Companion"
      className="fixed inset-0 z-[65] flex justify-end"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setIsChatOpen(false)}
        className="absolute inset-0 bg-black/25 backdrop-blur-sm"
      />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-md bg-[#F7F5F2] dark:bg-[#1A1A1A] shadow-2xl flex flex-col border-l border-black/5 dark:border-white/10 h-full"
      >
        <div className="p-5 border-b border-black/5 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#242424]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-gray-900 dark:text-white truncate">ZenJournal AI</h2>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium uppercase tracking-wider">
                Companion Mode
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {chatMessages.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onConvertToEntry}
                  title="Save conversation as journal entry"
                  aria-label="Save conversation as journal entry"
                  className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-full transition-colors"
                >
                  <FilePlus2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClearChat}
                  title="Clear chat history"
                  aria-label="Clear chat history"
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-full transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setIsChatOpen(false)}
              aria-label="Close companion chat"
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        {selectedEntryTitle && (
          <div className="px-5 py-2.5 bg-white/70 dark:bg-[#202020] border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 min-w-0">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                Share context: <span className="font-medium text-gray-900 dark:text-white">{selectedEntryTitle}</span>
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeEntryContext}
              aria-label="Share open journal entry with companion"
              onClick={() => setIncludeEntryContext(!includeEntryContext)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                includeEntryContext ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-white/20'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                  includeEntryContext ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!aiConsentGranted && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-gray-900 dark:text-white">
                    Opt in before sending reflections
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    Chat messages (and the open entry if toggled on) are sent to our server AI route to generate replies and are not stored on the server.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGrantAIConsent}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
              >
                Enable AI Companion
              </button>
            </div>
          )}

          {chatMessages.length === 0 && (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 bg-white dark:bg-[#242424] rounded-3xl shadow-sm border border-black/5 dark:border-white/10 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7 text-emerald-500" />
              </div>
              <div className="space-y-2">
                <h3 className="font-medium text-gray-900 dark:text-white italic font-serif text-xl">
                  Where are you arriving from right now?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-[260px] mx-auto">
                  Take a breath before you begin. Your chat history stays saved locally on this device.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChatInput("I'm feeling a bit reflective today.")}
                  className="px-4 py-2.5 bg-white dark:bg-[#242424] border border-black/5 dark:border-white/10 rounded-xl text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-left"
                >
                  &ldquo;I&rsquo;m feeling a bit reflective today.&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput("Help me untangle what's on my mind from this entry.")}
                  className="px-4 py-2.5 bg-white dark:bg-[#242424] border border-black/5 dark:border-white/10 rounded-xl text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-left"
                >
                  &ldquo;Help me untangle what&rsquo;s on my mind from this entry.&rdquo;
                </button>
              </div>
            </div>
          )}

          {chatMessages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white shadow-md rounded-tr-none'
                    : 'bg-white dark:bg-[#242424] border border-black/5 dark:border-white/10 text-gray-800 dark:text-gray-200 shadow-sm rounded-tl-none'
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {msg.content}
                </p>
                <span
                  className={`text-[9px] mt-2 block opacity-60 ${
                    msg.role === 'user' ? 'text-right' : 'text-left'
                  }`}
                >
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </motion.div>
          ))}

          {isChatLoading && (
            <div className="flex justify-start" aria-live="polite" aria-label="Companion is typing">
              <div className="bg-white dark:bg-[#242424] border border-black/5 dark:border-white/10 p-4 rounded-2xl rounded-tl-none shadow-sm">
                <div className="flex gap-1">
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200/80 dark:border-red-500/30 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 leading-relaxed">{chatError}</div>
              <button
                type="button"
                onClick={onDismissError}
                aria-label="Dismiss chat error"
                className="p-0.5 hover:bg-red-500/10 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        <div className="p-5 bg-white dark:bg-[#242424] border-t border-black/5 dark:border-white/10 space-y-2">
          <div className="relative">
            <textarea
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={aiConsentGranted ? 'Share your thoughts...' : 'Enable AI Companion above to start...'}
              aria-label="Message companion"
              className="w-full pl-4 pr-12 py-3 bg-gray-50 dark:bg-white/5 border border-black/5 dark:border-white/10 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 rounded-2xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/30 resize-none min-h-[50px] max-h-[150px]"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              disabled={!chatInput.trim() || isChatLoading || !aiConsentGranted}
              aria-label="Send message"
              className="absolute right-2 bottom-2 p-2 bg-emerald-600 text-white rounded-xl shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          {chatMessages.length > 0 && (
            <button
              type="button"
              onClick={onConvertToEntry}
              className="w-full py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Convert chat thread into journal entry
            </button>
          )}
        </div>
      </motion.aside>
    </div>
  );
};
