import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Edit3,
  Trash2,
  X,
  Download,
  BookOpen,
  Check,
  Image as ImageIcon,
  Upload,
  Maximize2,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  FolderPlus,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import type {
  VisionBoard,
  VisionCard,
  VisionCardType,
  VisionCategory,
  VisionMilestone,
} from '../types';
import {
  VISION_CATEGORIES,
  VISION_QUARTERS,
  MOOD_PALETTES,
} from '../data/visionDefaults';
import { generateId } from '../utils/helpers';

interface VisionBoardViewProps {
  boards: VisionBoard[];
  activeBoardId: string;
  onSelectBoard: (id: string) => void;
  onCreateBoard: (board: VisionBoard) => void;
  onUpdateBoard: (board: VisionBoard) => void;
  onDeleteBoard: (id: string) => void;
  onReflectInJournal: (board: VisionBoard) => void;
  onReflectCardInJournal?: (card: VisionCard, board: VisionBoard) => void;
  onNotify: (message: string) => void;
}

const CARD_TYPE_LABELS: Record<VisionCardType, string> = {
  image: 'Mood Photo',
  goal: 'Goal',
  affirmation: 'Affirmation',
  ritual: 'Ritual',
};

const TONE_SURFACE: Record<NonNullable<VisionCard['tone']>, string> = {
  neutral: 'bg-white dark:bg-[#191919] border-black/8 dark:border-white/10',
  sage: 'bg-[#F3F6F3] dark:bg-[#161F19] border-[#D8E2D8] dark:border-emerald-500/20',
  sand: 'bg-[#F7F3EC] dark:bg-[#1E1A15] border-[#E4DACB] dark:border-amber-200/15',
  slate: 'bg-[#F1F4F6] dark:bg-[#161B20] border-[#D4DCE2] dark:border-slate-500/20',
};

function isSafeImageSrc(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error('Please choose a JPEG, PNG, or WebP image.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Could not load the selected image.'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image compression is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface CardImageProps {
  src?: string;
  alt: string;
  className?: string;
  title: string;
}

const ResilientImage: React.FC<CardImageProps> = ({ src, alt, className, title }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed || !isSafeImageSrc(src)) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#ECEAE4] to-[#DCD8CE] dark:from-[#232622] dark:to-[#181A17] text-gray-500 dark:text-gray-400 p-6 text-center ${className || ''}`}>
        <ImageIcon className="w-6 h-6 opacity-60" />
        <span className="text-xs font-medium line-clamp-2 max-w-[180px]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const VisionBoardView: React.FC<VisionBoardViewProps> = ({
  boards,
  activeBoardId,
  onSelectBoard,
  onCreateBoard,
  onUpdateBoard,
  onDeleteBoard,
  onReflectInJournal,
  onReflectCardInJournal,
  onNotify,
}) => {
  const activeBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId) || boards[0],
    [boards, activeBoardId]
  );

  const [categoryFilter, setCategoryFilter] = useState<'All' | VisionCategory>('All');
  const [typeFilter, setTypeFilter] = useState<'all' | VisionCardType>('all');
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [isBoardMenuOpen, setIsBoardMenuOpen] = useState(false);
  const boardMenuRef = useRef<HTMLDivElement>(null);

  // Modals
  const [editingCard, setEditingCard] = useState<VisionCard | null>(null);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [lightboxCard, setLightboxCard] = useState<VisionCard | null>(null);
  const [boardModalMode, setBoardModalMode] = useState<'create' | 'edit' | null>(null);
  const [pendingDeleteCard, setPendingDeleteCard] = useState<VisionCard | null>(null);
  const [pendingDeleteBoard, setPendingDeleteBoard] = useState<VisionBoard | null>(null);

  // Card form state
  const [cardType, setCardType] = useState<VisionCardType>('image');
  const [cardCategory, setCardCategory] = useState<VisionCategory>('Mindset');
  const [cardTitle, setCardTitle] = useState('');
  const [cardBody, setCardBody] = useState('');
  const [cardImageUrl, setCardImageUrl] = useState('');
  const [cardQuarter, setCardQuarter] = useState('All 2027');
  const [cardTone, setCardTone] = useState<NonNullable<VisionCard['tone']>>('neutral');
  const [cardFeatured, setCardFeatured] = useState(false);
  const [cardMilestones, setCardMilestones] = useState<VisionMilestone[]>([]);
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [cardError, setCardError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Board form state
  const [boardTitle, setBoardTitle] = useState('');
  const [boardYear, setBoardYear] = useState(2027);
  const [boardWord, setBoardWord] = useState('');
  const [boardIntention, setBoardIntention] = useState('');
  const [boardPalette, setBoardPalette] = useState<string[]>(MOOD_PALETTES[0].colors);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxCard) setLightboxCard(null);
      else if (pendingDeleteCard) setPendingDeleteCard(null);
      else if (pendingDeleteBoard) setPendingDeleteBoard(null);
      else if (isCardModalOpen) setIsCardModalOpen(false);
      else if (boardModalMode) setBoardModalMode(null);
      else if (isBoardMenuOpen) setIsBoardMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxCard, pendingDeleteCard, pendingDeleteBoard, isCardModalOpen, boardModalMode, isBoardMenuOpen]);

  useEffect(() => {
    if (!isBoardMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (boardMenuRef.current && !boardMenuRef.current.contains(e.target as Node)) {
        setIsBoardMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [isBoardMenuOpen]);

  const filteredCards = useMemo(() => {
    if (!activeBoard) return [];
    return activeBoard.cards.filter((card) => {
      const matchCat = categoryFilter === 'All' || card.category === categoryFilter;
      const matchType = typeFilter === 'all' || card.type === typeFilter;
      return matchCat && matchType;
    });
  }, [activeBoard, categoryFilter, typeFilter]);

  const stats = useMemo(() => {
    if (!activeBoard) return { cards: 0, goals: 0, milestonesDone: 0, milestonesTotal: 0, completedGoals: 0 };
    const goals = activeBoard.cards.filter((c) => c.type === 'goal');
    let milestonesDone = 0;
    let milestonesTotal = 0;
    let completedGoals = 0;
    for (const g of goals) {
      const ms = g.milestones || [];
      milestonesTotal += ms.length;
      const done = ms.filter((m) => m.done).length;
      milestonesDone += done;
      if (ms.length > 0 && done === ms.length) completedGoals += 1;
    }
    return {
      cards: activeBoard.cards.length,
      goals: goals.length,
      milestonesDone,
      milestonesTotal,
      completedGoals,
    };
  }, [activeBoard]);

  const openCreateCardModal = (presetType: VisionCardType = 'image') => {
    setEditingCard(null);
    setCardType(presetType);
    setCardCategory(categoryFilter === 'All' ? 'Mindset' : categoryFilter);
    setCardTitle('');
    setCardBody('');
    setCardImageUrl('');
    setCardQuarter('Q1 2027');
    setCardTone('neutral');
    setCardFeatured(false);
    setCardMilestones([]);
    setNewMilestoneText('');
    setCardError(null);
    setIsCardModalOpen(true);
  };

  const openEditCardModal = (card: VisionCard) => {
    setEditingCard(card);
    setCardType(card.type);
    setCardCategory(card.category);
    setCardTitle(card.title);
    setCardBody(card.body);
    setCardImageUrl(card.imageUrl || '');
    setCardQuarter(card.targetQuarter || 'All 2027');
    setCardTone(card.tone || 'neutral');
    setCardFeatured(Boolean(card.featured));
    setCardMilestones(card.milestones ? card.milestones.map((m) => ({ ...m })) : []);
    setNewMilestoneText('');
    setCardError(null);
    setIsCardModalOpen(true);
  };

  const openBoardModal = (mode: 'create' | 'edit') => {
    setBoardModalMode(mode);
    setIsBoardMenuOpen(false);
    if (mode === 'edit' && activeBoard) {
      setBoardTitle(activeBoard.title);
      setBoardYear(activeBoard.year);
      setBoardWord(activeBoard.wordOfTheYear);
      setBoardIntention(activeBoard.intention);
      setBoardPalette(activeBoard.palette.length >= 4 ? activeBoard.palette : MOOD_PALETTES[0].colors);
    } else {
      setBoardTitle('2027 Vision Board');
      setBoardYear(2027);
      setBoardWord('Intentional');
      setBoardIntention('');
      setBoardPalette(MOOD_PALETTES[0].colors);
    }
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBoard) return;
    const trimmedTitle = cardTitle.trim();
    if (!trimmedTitle) {
      setCardError('Please add a title for this card.');
      return;
    }
    if (cardType === 'image' && cardImageUrl.trim() && !isSafeImageSrc(cardImageUrl)) {
      setCardError('Please enter a valid https:// or http:// image URL, or upload a photo.');
      return;
    }

    const updatedCard: VisionCard = {
      id: editingCard ? editingCard.id : generateId(),
      type: cardType,
      category: cardCategory,
      title: trimmedTitle,
      body: cardBody.trim(),
      imageUrl: cardType === 'image' && cardImageUrl.trim() ? cardImageUrl.trim() : undefined,
      targetQuarter: cardQuarter,
      tone: cardTone,
      featured: cardType === 'image' ? cardFeatured : false,
      milestones: cardType === 'goal' ? cardMilestones : undefined,
      createdAt: editingCard ? editingCard.createdAt : new Date().toISOString(),
    };

    const nextCards = editingCard
      ? activeBoard.cards.map((c) => (c.id === editingCard.id ? updatedCard : c))
      : [updatedCard, ...activeBoard.cards];

    onUpdateBoard({
      ...activeBoard,
      cards: nextCards,
      updatedAt: new Date().toISOString(),
    });
    setIsCardModalOpen(false);
    onNotify(editingCard ? 'Vision card updated' : 'Added to your 2027 board');
  };

  const handleToggleMilestone = (cardId: string, milestoneId: string) => {
    if (!activeBoard) return;
    const nextCards = activeBoard.cards.map((card) => {
      if (card.id !== cardId || !card.milestones) return card;
      return {
        ...card,
        milestones: card.milestones.map((m) =>
          m.id === milestoneId ? { ...m, done: !m.done } : m
        ),
      };
    });
    onUpdateBoard({
      ...activeBoard,
      cards: nextCards,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddMilestoneDraft = () => {
    const label = newMilestoneText.trim();
    if (!label) return;
    setCardMilestones((prev) => [...prev, { id: generateId(), label, done: false }]);
    setNewMilestoneText('');
  };

  const handleMoveCard = (cardId: string, direction: -1 | 1) => {
    if (!activeBoard) return;
    const idx = activeBoard.cards.findIndex((c) => c.id === cardId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= activeBoard.cards.length) return;
    const next = [...activeBoard.cards];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onUpdateBoard({
      ...activeBoard,
      cards: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDropOnCard = (targetId: string) => {
    if (!activeBoard || !draggedCardId || draggedCardId === targetId) {
      setDraggedCardId(null);
      return;
    }
    const fromIdx = activeBoard.cards.findIndex((c) => c.id === draggedCardId);
    const toIdx = activeBoard.cards.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0) {
      setDraggedCardId(null);
      return;
    }
    const next = [...activeBoard.cards];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateBoard({
      ...activeBoard,
      cards: next,
      updatedAt: new Date().toISOString(),
    });
    setDraggedCardId(null);
  };

  const handleConfirmDeleteCard = () => {
    if (!activeBoard || !pendingDeleteCard) return;
    onUpdateBoard({
      ...activeBoard,
      cards: activeBoard.cards.filter((c) => c.id !== pendingDeleteCard.id),
      updatedAt: new Date().toISOString(),
    });
    setPendingDeleteCard(null);
    onNotify('Card removed from board');
  };

  const handleSaveBoard = (e: React.FormEvent) => {
    e.preventDefault();
    const title = boardTitle.trim() || `${boardYear} Vision Board`;
    const now = new Date().toISOString();
    if (boardModalMode === 'edit' && activeBoard) {
      onUpdateBoard({
        ...activeBoard,
        title,
        year: boardYear,
        wordOfTheYear: boardWord.trim() || 'Grounded',
        intention: boardIntention.trim(),
        palette: boardPalette,
        updatedAt: now,
      });
      onNotify('Board details updated');
    } else {
      const created: VisionBoard = {
        id: generateId(),
        year: boardYear,
        title,
        wordOfTheYear: boardWord.trim() || 'Intentional',
        intention: boardIntention.trim(),
        palette: boardPalette,
        cards: [],
        createdAt: now,
        updatedAt: now,
      };
      onCreateBoard(created);
      onNotify(`Created ${title}`);
    }
    setBoardModalMode(null);
  };

  const handleExportBoardJson = () => {
    if (!activeBoard) return;
    const blob = new Blob([JSON.stringify(activeBoard, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = activeBoard.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vision-board';
    link.download = `${slug}-${activeBoard.year}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Vision board exported');
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCardError(null);
    setIsUploadingImage(true);
    try {
      const dataUrl = await compressImageFile(file);
      setCardImageUrl(dataUrl);
    } catch (err) {
      setCardError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  if (!activeBoard) return null;

  const progressPct =
    stats.milestonesTotal > 0 ? Math.round((stats.milestonesDone / stats.milestonesTotal) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto bg-[#FDFCFB] dark:bg-[#121212]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-12 space-y-10">
        {/* Editorial Hero Header */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-black/8 dark:border-white/10">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                <div className="relative" ref={boardMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsBoardMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-medium text-gray-700 dark:text-gray-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{activeBoard.year} Vision Board</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                  </button>
                  <AnimatePresence>
                    {isBoardMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.15 }}
                        className="absolute left-0 top-full mt-2 w-64 bg-white dark:bg-[#1D1D1D] border border-black/8 dark:border-white/10 rounded-xl shadow-xl py-1.5 z-40"
                      >
                        {boards.map((board) => (
                          <button
                            key={board.id}
                            type="button"
                            onClick={() => {
                              onSelectBoard(board.id);
                              setIsBoardMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between transition-colors ${
                              board.id === activeBoard.id
                                ? 'bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-medium'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{board.title}</span>
                            <span className="text-[11px] tabular-nums text-gray-400 ml-2">{board.year}</span>
                          </button>
                        ))}
                        <div className="my-1 border-t border-black/6 dark:border-white/8" />
                        <button
                          type="button"
                          onClick={() => openBoardModal('create')}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          Create new board
                        </button>
                        <button
                          type="button"
                          onClick={() => openBoardModal('edit')}
                          className="w-full px-3.5 py-2 text-left text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Edit board details
                        </button>
                        {boards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPendingDeleteBoard(activeBoard);
                              setIsBoardMenuOpen(false);
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete this board
                          </button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <span aria-hidden="true">·</span>
                <span>Word: {activeBoard.wordOfTheYear}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openBoardModal('edit')}
                  className="hover:text-gray-900 dark:hover:text-white underline underline-offset-4 decoration-black/15 dark:decoration-white/20 transition-colors whitespace-nowrap shrink-0"
                >
                  Edit theme
                </button>
              </div>

              <h1
                className="text-4xl sm:text-5xl font-serif italic font-normal tracking-tight text-gray-900 dark:text-white leading-[1.08]"
                style={{ textWrap: 'balance' }}
              >
                {activeBoard.title}
              </h1>

              {activeBoard.intention && (
                <p className="text-[15px] leading-relaxed text-gray-600 dark:text-gray-300 max-w-[65ch]">
                  {activeBoard.intention}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportBoardJson}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => onReflectInJournal(activeBoard)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Reflect in Journal
              </button>
              <button
                type="button"
                onClick={() => openCreateCardModal('image')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Card
              </button>
            </div>
          </div>

          {/* Quiet Summary Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-1">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Board items</p>
              <p className="text-2xl font-light text-gray-900 dark:text-white tabular-nums mt-1">
                {stats.cards}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Active goals</p>
              <p className="text-2xl font-light text-gray-900 dark:text-white tabular-nums mt-1">
                {stats.goals}
                {stats.completedGoals > 0 && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-normal ml-2">
                    {stats.completedGoals} complete
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Milestone progress</p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <p className="text-2xl font-light text-gray-900 dark:text-white tabular-nums">
                  {stats.milestonesTotal > 0 ? `${progressPct}%` : '—'}
                </p>
                {stats.milestonesTotal > 0 && (
                  <span className="text-xs text-gray-400 tabular-nums">
                    {stats.milestonesDone}/{stats.milestonesTotal}
                  </span>
                )}
              </div>
              {stats.milestonesTotal > 0 && (
                <div className="h-1 bg-black/6 dark:bg-white/10 rounded-full overflow-hidden mt-2 max-w-[160px]">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Mood palette</p>
              <div className="flex items-center gap-2 mt-2.5" aria-label="Board mood color palette">
                {activeBoard.palette.map((color, idx) => (
                  <span
                    key={`${color}-${idx}`}
                    title={color}
                    className="w-6 h-6 rounded-full border border-black/10 dark:border-white/15"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Filter Controls */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {(['All', ...VISION_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/8 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-lg overflow-x-auto shrink-0">
            {(
              [
                ['all', 'All'],
                ['image', 'Photos'],
                ['goal', 'Goals'],
                ['affirmation', 'Quotes'],
                ['ritual', 'Rituals'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === val
                    ? 'bg-white dark:bg-[#232323] text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Dynamic Editorial Bento Grid */}
        {filteredCards.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 auto-rows-fr">
            {filteredCards.map((card, index) => {
              const globalIdx = activeBoard.cards.findIndex((c) => c.id === card.id);
              const isWide = card.type === 'image' && Boolean(card.featured) && categoryFilter === 'All' && typeFilter === 'all';
              const toneClass = TONE_SURFACE[card.tone || 'neutral'];
              const cardMilestonesList = card.milestones || [];
              const completedCount = cardMilestonesList.filter((m) => m.done).length;
              const goalPct =
                cardMilestonesList.length > 0
                  ? Math.round((completedCount / cardMilestonesList.length) * 100)
                  : 0;

              return (
                <motion.article
                  key={card.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.18) }}
                  draggable
                  onDragStart={() => setDraggedCardId(card.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnCard(card.id)}
                  onDragEnd={() => setDraggedCardId(null)}
                  className={`group relative rounded-2xl border overflow-hidden flex flex-col transition-all duration-200 ${toneClass} ${
                    isWide ? 'md:col-span-2' : ''
                  } ${
                    draggedCardId === card.id ? 'opacity-50 scale-[0.98]' : 'hover:shadow-md'
                  }`}
                >
                  {/* Action controls — visible on hover/focus (and softly visible on touch) */}
                  <div className="absolute top-3 right-3 z-20 flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => handleMoveCard(card.id, -1)}
                      disabled={globalIdx <= 0}
                      aria-label="Move card earlier"
                      title="Move earlier"
                      className="p-1.5 rounded-lg bg-white/90 dark:bg-[#1E1E1E]/90 text-gray-700 dark:text-gray-200 backdrop-blur-sm shadow-sm hover:bg-white dark:hover:bg-[#2A2A2A] disabled:opacity-30"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveCard(card.id, 1)}
                      disabled={globalIdx >= activeBoard.cards.length - 1}
                      aria-label="Move card later"
                      title="Move later"
                      className="p-1.5 rounded-lg bg-white/90 dark:bg-[#1E1E1E]/90 text-gray-700 dark:text-gray-200 backdrop-blur-sm shadow-sm hover:bg-white dark:hover:bg-[#2A2A2A] disabled:opacity-30"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {onReflectCardInJournal && (
                      <button
                        type="button"
                        onClick={() => onReflectCardInJournal(card, activeBoard)}
                        aria-label={`Journal about ${card.title}`}
                        title="Reflect on this card in journal"
                        className="p-1.5 rounded-lg bg-white/90 dark:bg-[#1E1E1E]/90 text-emerald-700 dark:text-emerald-400 backdrop-blur-sm shadow-sm hover:bg-white dark:hover:bg-[#2A2A2A]"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditCardModal(card)}
                      aria-label={`Edit ${card.title}`}
                      title="Edit card"
                      className="p-1.5 rounded-lg bg-white/90 dark:bg-[#1E1E1E]/90 text-gray-700 dark:text-gray-200 backdrop-blur-sm shadow-sm hover:bg-white dark:hover:bg-[#2A2A2A]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCard(card)}
                      aria-label={`Delete ${card.title}`}
                      title="Delete card"
                      className="p-1.5 rounded-lg bg-white/90 dark:bg-[#1E1E1E]/90 text-red-600 dark:text-red-400 backdrop-blur-sm shadow-sm hover:bg-white dark:hover:bg-[#2A2A2A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Subtle drag hint */}
                  <div
                    className="hidden sm:flex absolute top-3 left-3 z-20 p-1.5 rounded-lg bg-white/80 dark:bg-[#1E1E1E]/80 text-gray-500 dark:text-gray-300 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </div>

                  {card.type === 'image' ? (
                    <div className="flex flex-col h-full">
                      <button
                        type="button"
                        onClick={() => setLightboxCard(card)}
                        className="relative w-full overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                      >
                        <ResilientImage
                          src={card.imageUrl}
                          alt={card.title}
                          title={card.title}
                          className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                            isWide ? 'h-64 sm:h-72' : 'h-56'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                          <div className="flex items-center gap-2 text-[11px] text-white/80 mb-1.5">
                            <span>{card.category}</span>
                            {card.targetQuarter && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{card.targetQuarter}</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-lg font-medium leading-snug">{card.title}</h3>
                        </div>
                        <span className="absolute bottom-4 right-4 p-1.5 rounded-lg bg-black/40 text-white/85 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </button>
                      {card.body && (
                        <p className="p-5 text-sm leading-relaxed text-gray-600 dark:text-gray-300 mt-auto">
                          {card.body}
                        </p>
                      )}
                    </div>
                  ) : card.type === 'affirmation' ? (
                    <div className="p-7 flex flex-col justify-between h-full min-h-[260px]">
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>{card.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CARD_TYPE_LABELS[card.type]}</span>
                      </div>
                      <blockquote className="my-6 space-y-3">
                        <p className="text-2xl sm:text-[26px] font-serif italic font-normal leading-snug text-gray-900 dark:text-white">
                          “{card.body || card.title}”
                        </p>
                        {card.body && (
                          <footer className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {card.title}
                          </footer>
                        )}
                      </blockquote>
                      <div className="text-[11px] text-gray-400 tabular-nums">
                        {card.targetQuarter || 'All 2027'}
                      </div>
                    </div>
                  ) : card.type === 'goal' ? (
                    <div className="p-6 flex flex-col h-full min-h-[260px]">
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 pr-24">
                        <span>{card.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{card.targetQuarter || '2027'}</span>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white leading-snug mt-3">
                        {card.title}
                      </h3>
                      {card.body && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-2">
                          {card.body}
                        </p>
                      )}

                      {cardMilestonesList.length > 0 && (
                        <div className="mt-5 space-y-2.5 flex-1">
                          {cardMilestonesList.map((ms) => (
                            <label
                              key={ms.id}
                              className="flex items-start gap-2.5 cursor-pointer group/ms text-sm"
                            >
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={ms.done}
                                onClick={() => handleToggleMilestone(card.id, ms.id)}
                                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                  ms.done
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-gray-300 dark:border-white/25 hover:border-emerald-500'
                                }`}
                              >
                                {ms.done && <Check className="w-3 h-3" />}
                              </button>
                              <span
                                className={`leading-snug ${
                                  ms.done
                                    ? 'line-through text-gray-400 dark:text-gray-500'
                                    : 'text-gray-700 dark:text-gray-200'
                                }`}
                              >
                                {ms.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}

                      <div className="mt-6 pt-4 border-t border-black/6 dark:border-white/8 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                          <span>
                            {cardMilestonesList.length > 0
                              ? `${completedCount} of ${cardMilestonesList.length} milestones`
                              : 'Goal intention'}
                          </span>
                          {cardMilestonesList.length > 0 && <span>{goalPct}%</span>}
                        </div>
                        {cardMilestonesList.length > 0 && (
                          <div className="h-1 bg-black/8 dark:bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                              style={{ width: `${goalPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 flex flex-col justify-between h-full min-h-[240px]">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 pr-24">
                          <span>{card.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Daily / Weekly Ritual</span>
                        </div>
                        <h3 className="text-xl font-serif italic text-gray-900 dark:text-white mt-3">
                          {card.title}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mt-3">
                          {card.body}
                        </p>
                      </div>
                      <div className="pt-5 text-[11px] text-gray-400 tabular-nums">
                        {card.targetQuarter || 'All 2027'}
                      </div>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </section>
        ) : (
          <section className="py-20 text-center border border-dashed border-black/10 dark:border-white/10 rounded-2xl space-y-4">
            <h2 className="text-2xl font-serif italic text-gray-900 dark:text-white">
              {activeBoard.cards.length === 0
                ? 'Begin shaping your 2027 vision'
                : 'No cards match this filter'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              {activeBoard.cards.length === 0
                ? 'Pin a mood photograph, map out a goal with milestones, or write a grounding affirmation for the year ahead.'
                : 'Try selecting a different category or card type, or add a new card right here.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              {(categoryFilter !== 'All' || typeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('All');
                    setTypeFilter('all');
                  }}
                  className="px-4 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 border border-black/10 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => openCreateCardModal('image')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Card
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Lightbox Viewer */}
      <AnimatePresence>
        {lightboxCard && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxCard.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-md"
            onClick={() => setLightboxCard(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#141414] rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            >
              <button
                type="button"
                onClick={() => setLightboxCard(null)}
                aria-label="Close photo viewer"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <ResilientImage
                src={lightboxCard.imageUrl}
                alt={lightboxCard.title}
                title={lightboxCard.title}
                className="w-full max-h-[70vh] object-contain bg-black"
              />
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
                <div className="space-y-1">
                  <div className="text-xs text-white/60">
                    {lightboxCard.category}
                    {lightboxCard.targetQuarter && ` · ${lightboxCard.targetQuarter}`}
                  </div>
                  <h3 className="text-xl font-serif italic">{lightboxCard.title}</h3>
                  {lightboxCard.body && (
                    <p className="text-sm text-white/75 max-w-2xl">{lightboxCard.body}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onReflectCardInJournal && (
                    <button
                      type="button"
                      onClick={() => {
                        const c = lightboxCard;
                        setLightboxCard(null);
                        onReflectCardInJournal(c, activeBoard);
                      }}
                      className="px-4 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors whitespace-nowrap"
                    >
                      Reflect in Journal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const c = lightboxCard;
                      setLightboxCard(null);
                      openEditCardModal(c);
                    }}
                    className="px-4 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Edit card
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Card Modal */}
      <AnimatePresence>
        {isCardModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={editingCard ? 'Edit vision card' : 'Add vision card'}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCardModalOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-lg max-h-[90vh] bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-6 py-5 border-b border-black/8 dark:border-white/10 flex items-center justify-between shrink-0">
                <h2 className="text-xl font-serif italic text-gray-900 dark:text-white">
                  {editingCard ? 'Edit Vision Card' : 'Add Vision Card'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCardModalOpen(false)}
                  aria-label="Close card dialog"
                  className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleSaveCard} className="p-6 space-y-5 overflow-y-auto">
                {/* Card Type selector */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-300">Card type</label>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-black/[0.04] dark:bg-white/[0.06] rounded-lg">
                    {(['image', 'goal', 'affirmation', 'ritual'] as VisionCardType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCardType(t)}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          cardType === t
                            ? 'bg-white dark:bg-[#262626] text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        {t === 'image' ? 'Photo' : CARD_TYPE_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="vc-cat" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Category
                    </label>
                    <select
                      id="vc-cat"
                      value={cardCategory}
                      onChange={(e) => setCardCategory(e.target.value as VisionCategory)}
                      className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      {VISION_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="vc-quarter" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Target timeframe
                    </label>
                    <select
                      id="vc-quarter"
                      value={cardQuarter}
                      onChange={(e) => setCardQuarter(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      {VISION_QUARTERS.map((q) => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vc-title" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Title
                  </label>
                  <input
                    id="vc-title"
                    type="text"
                    value={cardTitle}
                    onChange={(e) => setCardTitle(e.target.value)}
                    placeholder={
                      cardType === 'affirmation'
                        ? 'Short theme (e.g., Pace over urgency)'
                        : cardType === 'goal'
                          ? 'What do you want to achieve in 2027?'
                          : 'Give this card a concise title'
                    }
                    className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vc-body" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {cardType === 'affirmation' ? 'Quote or affirmation' : 'Description / reflection'}
                  </label>
                  <textarea
                    id="vc-body"
                    rows={3}
                    value={cardBody}
                    onChange={(e) => setCardBody(e.target.value)}
                    placeholder={
                      cardType === 'affirmation'
                        ? 'Write the words you want to return to throughout 2027...'
                        : 'Capture why this matters and how it feels when realized...'
                    }
                    className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none"
                  />
                </div>

                {cardType === 'image' && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label htmlFor="vc-img" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                        Photo URL or upload
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="vc-img"
                          type="text"
                          value={cardImageUrl}
                          onChange={(e) => setCardImageUrl(e.target.value)}
                          placeholder="https://... or upload a local photo"
                          className="flex-1 min-w-0 px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          {isUploadingImage ? 'Reading...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="hidden"
                            onChange={handleImageFileChange}
                          />
                        </label>
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cardFeatured}
                        onChange={(e) => setCardFeatured(e.target.checked)}
                        className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      Feature as wide spotlight card on the board
                    </label>
                  </div>
                )}

                {cardType === 'goal' && (
                  <div className="space-y-2.5">
                    <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Milestones
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMilestoneText}
                        onChange={(e) => setNewMilestoneText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddMilestoneDraft();
                          }
                        }}
                        placeholder="Add a concrete step..."
                        className="flex-1 px-3 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                      <button
                        type="button"
                        onClick={handleAddMilestoneDraft}
                        className="px-3.5 py-2 text-xs font-medium bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg whitespace-nowrap shrink-0"
                      >
                        Add
                      </button>
                    </div>
                    {cardMilestones.length > 0 && (
                      <ul className="space-y-1.5">
                        {cardMilestones.map((m) => (
                          <li
                            key={m.id}
                            className="flex items-center justify-between gap-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-white/5 px-3 py-2 rounded-lg"
                          >
                            <span className="truncate">{m.label}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setCardMilestones((prev) => prev.filter((item) => item.id !== m.id))
                              }
                              aria-label="Remove milestone"
                              className="text-gray-400 hover:text-red-500 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {cardType !== 'image' && (
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Surface tone</span>
                    <div className="flex items-center gap-2">
                      {(
                        [
                          ['neutral', 'Paper'],
                          ['sage', 'Moss'],
                          ['sand', 'Linen'],
                          ['slate', 'Mist'],
                        ] as const
                      ).map(([toneKey, label]) => (
                        <button
                          key={toneKey}
                          type="button"
                          onClick={() => setCardTone(toneKey)}
                          className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                            cardTone === toneKey
                              ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10 font-medium'
                              : 'border-black/8 dark:border-white/10 text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {cardError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {cardError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/6 dark:border-white/8">
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                  >
                    {editingCard ? 'Save Changes' : 'Add Card'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create / Edit Board Modal */}
      <AnimatePresence>
        {boardModalMode && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={boardModalMode === 'edit' ? 'Edit board details' : 'Create new vision board'}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setBoardModalMode(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-black/8 dark:border-white/10 flex items-center justify-between">
                <h2 className="text-xl font-serif italic text-gray-900 dark:text-white">
                  {boardModalMode === 'edit' ? 'Edit Board Details' : 'New Vision Board'}
                </h2>
                <button
                  type="button"
                  onClick={() => setBoardModalMode(null)}
                  aria-label="Close board dialog"
                  className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleSaveBoard} className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <label htmlFor="vb-title" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Board title
                    </label>
                    <input
                      id="vb-title"
                      type="text"
                      value={boardTitle}
                      onChange={(e) => setBoardTitle(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="vb-year" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      Year
                    </label>
                    <input
                      id="vb-year"
                      type="number"
                      min={2024}
                      max={2100}
                      value={boardYear}
                      onChange={(e) => setBoardYear(Number(e.target.value) || 2027)}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vb-word" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Word of the year
                  </label>
                  <input
                    id="vb-word"
                    type="text"
                    value={boardWord}
                    onChange={(e) => setBoardWord(e.target.value)}
                    placeholder="e.g., Grounded, Courage, Spacious"
                    className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vb-intent" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Intention statement
                  </label>
                  <textarea
                    id="vb-intent"
                    rows={3}
                    value={boardIntention}
                    onChange={(e) => setBoardIntention(e.target.value)}
                    placeholder="Describe the feeling and direction you want this year to hold..."
                    className="w-full px-3.5 py-2 text-sm bg-gray-50 dark:bg-white/5 border border-black/8 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">Mood palette</span>
                  <div className="grid grid-cols-2 gap-2">
                    {MOOD_PALETTES.map((p) => {
                      const active = p.colors[0] === boardPalette[0];
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => setBoardPalette(p.colors)}
                          className={`p-2.5 rounded-lg border text-left transition-colors ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-500/10'
                              : 'border-black/8 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex gap-1 mb-1.5">
                            {p.colors.map((c) => (
                              <span
                                key={c}
                                className="w-4 h-4 rounded-full border border-black/10"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-medium text-gray-700 dark:text-gray-200">
                            {p.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBoardModalMode(null)}
                    className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                  >
                    {boardModalMode === 'edit' ? 'Save Board' : 'Create Board'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Card Confirmation */}
      <AnimatePresence>
        {pendingDeleteCard && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Delete vision card"
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setPendingDeleteCard(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Remove this card?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                “{pendingDeleteCard.title}” will be removed from {activeBoard.title}.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteCard(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteCard}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Remove
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Board Confirmation */}
      <AnimatePresence>
        {pendingDeleteBoard && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Delete vision board"
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setPendingDeleteBoard(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-sm bg-white dark:bg-[#1A1A1A] border border-black/8 dark:border-white/10 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Delete board?</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                “{pendingDeleteBoard.title}” and all {pendingDeleteBoard.cards.length} cards will be permanently deleted.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteBoard(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBoard(pendingDeleteBoard.id);
                    setPendingDeleteBoard(null);
                    onNotify('Board deleted');
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
                >
                  Delete Board
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
