import React from 'react';
import { EditorContent, Editor } from '@tiptap/react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  Tag,
  X,
  Undo,
  Redo,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  CheckSquare,
  Link as LinkIcon,
  Image as ImageIcon
} from 'lucide-react';
import { format } from 'date-fns';
import { JournalEntry } from '../types';
import { MOODS } from '../constants/moods';
import { MAX_INLINE_IMAGE_BYTES } from '../utils/journal';
import { VoiceDictationButton } from './VoiceDictationButton';

interface EditorSectionProps {
  selectedEntry: JournalEntry;
  updateEntry: (id: string, updates: Partial<JournalEntry>) => void;
  handleRestoreVersion: (id: string, version: { content: string, title: string }) => void;
  showHistory: boolean;
  setShowHistory: (show: boolean) => void;
  historyDropdownRef: React.RefObject<HTMLDivElement | null>;
  editor: Editor | null;
  tagInput: string;
  setTagInput: (input: string) => void;
  handleAddTag: (e: React.KeyboardEvent) => void;
  removeTag: (tag: string) => void;
  setLink: () => void;
  addImage: () => void;
  fontSize?: string;
  onVoiceError?: (message: string) => void;
}

export const EditorSection: React.FC<EditorSectionProps> = ({
  selectedEntry,
  updateEntry,
  handleRestoreVersion,
  showHistory,
  setShowHistory,
  historyDropdownRef,
  editor,
  tagInput,
  setTagInput,
  handleAddTag,
  removeTag,
  setLink,
  addImage,
  fontSize = 'medium',
  onVoiceError
}) => {
  const [interimTranscript, setInterimTranscript] = React.useState('');
  const [isDictating, setIsDictating] = React.useState(false);
  const [, setEditorTick] = React.useState(0);

  React.useEffect(() => {
    if (!editor) return;
    const handleUpdate = () => setEditorTick((t) => t + 1);
    editor.on('transaction', handleUpdate);
    editor.on('selectionUpdate', handleUpdate);
    return () => {
      editor.off('transaction', handleUpdate);
      editor.off('selectionUpdate', handleUpdate);
    };
  }, [editor]);

  const normalizedFontSize =
    fontSize === 'small' || fontSize === 'large' ? fontSize : 'medium';
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {MOODS.map((mood) => (
          <button
            key={mood.label}
            type="button"
            onClick={() => updateEntry(selectedEntry.id, { mood: mood.label })}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              selectedEntry.mood === mood.label
                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                : 'bg-gray-50 dark:bg-white/5 text-gray-500 dark:text-gray-400 border border-transparent dark:border-white/5 hover:bg-gray-100 dark:hover:bg-white/10'
            }`}
          >
            <span>{mood.emoji}</span>
            {mood.label}
          </button>
        ))}
        <div className="ml-auto relative" ref={historyDropdownRef}>
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            aria-expanded={showHistory}
            aria-label="Version history"
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400"
          >
            <Clock className="w-3.5 h-3.5" />
            History
          </button>
          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-[#242424] rounded-2xl shadow-xl border border-black/5 dark:border-white/10 z-30 overflow-hidden"
              >
                <div className="p-4 border-b border-black/5 dark:border-white/10 bg-gray-50 dark:bg-white/5">
                  <h4 className="text-[10px] font-bold text-gray-400 dark:text-gray-400 uppercase tracking-widest">Version History</h4>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {selectedEntry.history && selectedEntry.history.length > 0 ? (
                    selectedEntry.history.map((version, i) => (
                      <button
                        key={i}
                        onClick={() => handleRestoreVersion(selectedEntry.id, {
                          content: version.content,
                          title: version.title
                        })}
                        className="w-full text-left p-3 hover:bg-gray-50 dark:hover:bg-white/5 border-b border-black/5 dark:border-white/10 last:border-0 transition-colors"
                      >
                        <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
                          {format(new Date(version.timestamp), 'MMM d, HH:mm')}
                        </p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-400 truncate mt-0.5">
                          {version.title || 'Untitled'}
                        </p>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center">
                      <p className="text-xs text-gray-400 dark:text-gray-500">No previous versions</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <input
        type="text"
        value={selectedEntry.title}
        onChange={(e) => updateEntry(selectedEntry.id, { title: e.target.value })}
        placeholder="Reflection Title"
        className="w-full text-4xl font-bold tracking-tight border-none focus:ring-0 placeholder:text-gray-200 dark:placeholder:text-gray-700 text-gray-900 dark:text-white bg-transparent"
      />

      <div className="flex flex-wrap items-center gap-2">
        <Tag className="w-4 h-4 text-gray-400" />
        {selectedEntry.tags.map(tag => (
          <span
            key={tag}
            className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 rounded-lg text-xs font-medium group"
          >
            #{tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={`Remove tag ${tag}`}
              className="hover:text-red-500 dark:hover:text-red-400 opacity-60 hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        {selectedEntry.tags.length > 0 && (
          <button
            onClick={() => updateEntry(selectedEntry.id, { tags: [] })}
            className="text-[10px] text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
          >
            Clear all
          </button>
        )}
        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={handleAddTag}
          placeholder="Add tag..."
          className="bg-transparent border-none focus:ring-0 text-xs text-gray-500 dark:text-gray-300 placeholder:text-gray-300 dark:placeholder:text-gray-600 w-24"
        />
      </div>

      <div className="bg-white dark:bg-[#1A1A1A] rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-black/[0.02] dark:border-white/10 overflow-hidden">
        <div className="sticky top-0 z-10 bg-white/80 dark:bg-[#1A1A1A]/80 backdrop-blur-md border-b-[0.5px] border-black/10 dark:border-white/10 px-4 py-2 flex items-center gap-1 overflow-x-auto">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Undo"
              onClick={() => editor?.chain().focus().undo().run()}
              disabled={!editor?.can().undo()}
              className="p-2 rounded-lg transition-colors text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-20 disabled:cursor-not-allowed"
              title="Undo (Ctrl+Z)"
            >
              <Undo className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Redo"
              onClick={() => editor?.chain().focus().redo().run()}
              disabled={!editor?.can().redo()}
              className="p-2 rounded-lg transition-colors text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-20 disabled:cursor-not-allowed"
              title="Redo (Ctrl+Y)"
            >
              <Redo className="w-4 h-4" />
            </button>
          </div>
          <div className="w-[1px] h-4 bg-black/10 dark:bg-white/10 mx-1" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Bold"
              aria-pressed={Boolean(editor?.isActive('bold'))}
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('bold') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Bold (Ctrl+B)"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Italic"
              aria-pressed={Boolean(editor?.isActive('italic'))}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('italic') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Italic (Ctrl+I)"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Underline"
              aria-pressed={Boolean(editor?.isActive('underline'))}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('underline') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Underline (Ctrl+U)"
            >
              <UnderlineIcon className="w-4 h-4" />
            </button>
          </div>
          <div className="w-[1px] h-4 bg-black/10 dark:bg-white/10 mx-1" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Bullet list"
              aria-pressed={Boolean(editor?.isActive('bulletList'))}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('bulletList') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Bullet List"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Numbered list"
              aria-pressed={Boolean(editor?.isActive('orderedList'))}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('orderedList') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Numbered List"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Task list"
              aria-pressed={Boolean(editor?.isActive('taskList'))}
              onClick={() => editor?.chain().focus().toggleTaskList().run()}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('taskList') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Task List"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>
          <div className="w-[1px] h-4 bg-black/10 dark:bg-white/10 mx-1" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Insert link"
              aria-pressed={Boolean(editor?.isActive('link'))}
              onClick={setLink}
              className={`p-2 rounded-lg transition-colors ${editor?.isActive('link') ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10'}`}
              title="Insert Link"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Insert image"
              onClick={addImage}
              className="p-2 rounded-lg transition-colors text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/10"
              title="Insert Image"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          </div>
          <div className="ml-auto flex items-center">
            <VoiceDictationButton
              resetKey={selectedEntry.id}
              onFinalTranscript={(text) => {
                if (!editor) return;
                const { from } = editor.state.selection;
                const prevChar =
                  from > 0
                    ? editor.state.doc.textBetween(Math.max(0, from - 1), from, '\n')
                    : '';
                const startsWithPunctuation = /^[.,!?;:)\]]/.test(text);
                const needsSpace =
                  Boolean(prevChar) && !/\s/.test(prevChar) && !startsWithPunctuation;
                editor
                  .chain()
                  .focus()
                  .insertContent({ type: 'text', text: `${needsSpace ? ' ' : ''}${text}` })
                  .run();
              }}
              onInterimChange={setInterimTranscript}
              onListeningChange={setIsDictating}
              onError={onVoiceError}
            />
          </div>
        </div>

        {(isDictating || interimTranscript) && (
          <div
            role="status"
            aria-live="polite"
            className="px-6 py-2 bg-emerald-50/70 dark:bg-emerald-500/10 border-b border-emerald-500/15 text-xs italic text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" aria-hidden="true" />
            <span>
              {interimTranscript ? `Listening: ${interimTranscript}` : 'Listening… start speaking to dictate into your entry.'}
            </span>
          </div>
        )}

        <div
          data-editor-size={normalizedFontSize}
          className="px-6 py-5 leading-[1.8] max-w-[680px] mx-auto"
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (!file || !file.type.startsWith('image/')) return;
            const MAX_DIM = 1200;
            const reader = new FileReader();
            reader.onload = (event) => {
              const rawUrl = event.target?.result as string;
              if (!rawUrl) return;
              if (file.size <= 350_000) {
                editor?.chain().focus().setImage({ src: rawUrl }).run();
                return;
              }
              const img = new window.Image();
              img.onload = () => {
                const scale = Math.min(1, MAX_DIM / Math.max(img.width || 1, img.height || 1));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                  if (file.size > MAX_INLINE_IMAGE_BYTES) {
                    onVoiceError?.('Image is too large for local storage (max 1.5 MB).');
                    return;
                  }
                  editor?.chain().focus().setImage({ src: rawUrl }).run();
                  return;
                }
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const compressed = canvas.toDataURL('image/jpeg', 0.78);
                const approxBytes = Math.ceil((compressed.length * 3) / 4);
                if (approxBytes > MAX_INLINE_IMAGE_BYTES) {
                  onVoiceError?.('Image is still too large after compression (max 1.5 MB). Use a smaller image or web URL.');
                  return;
                }
                editor?.chain().focus().setImage({ src: compressed }).run();
              };
              img.onerror = () => {
                onVoiceError?.('Unable to process dropped image.');
              };
              img.src = rawUrl;
            };
            reader.readAsDataURL(file);
          }}
          onDragOver={(e) => e.preventDefault()}
        >
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
};
