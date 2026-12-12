import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ImagePlus,
  Lock,
  Pause,
  Play,
  Printer,
  Square,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { SavedStoryRecord } from '../types/story';
import { getThemeMeta } from '../data/themes';
import { FacelessSceneArt } from './FacelessSceneArt';
import { useStoryAudio, type AmbientSoundMode } from '../hooks/useStoryAudio';
import { downloadStoryPdf, storyContainsBilingualScript } from '../lib/pdfExport';

interface FlipbookViewerProps {
  story: SavedStoryRecord;
  lemonSqueezyCheckoutUrl: string;
  onUnlockStory: (storyId: string, customerEmail?: string) => Promise<void>;
  onUpdateCustomIllustration: (
    storyId: string,
    pageNumber: number,
    customImageUrl: string
  ) => Promise<void>;
  onBackToHome: () => void;
  onCreateAnother: () => void;
}

const FREE_PREVIEW_LIMIT = 3;

export const FlipbookViewer: React.FC<FlipbookViewerProps> = ({
  story,
  lemonSqueezyCheckoutUrl,
  onUnlockStory,
  onUpdateCustomIllustration,
  onBackToHome,
  onCreateAnother,
}) => {
  // spreadIndex 0 = Cover + Dedication; 1..12 = Story Pages 1..12
  const [spreadIndex, setSpreadIndex] = useState<number>(0);
  const [direction, setDirection] = useState<number>(1);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [checkoutEmail, setCheckoutEmail] = useState('');
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [showCustomImageForm, setShowCustomImageForm] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customUrlError, setCustomUrlError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const shouldReduceMotion = useReducedMotion();
  const themeMeta = getThemeMeta(story.theme);
  const book = story.story_json;
  const totalPages = book.pages.length; // 12

  const {
    isSpeaking,
    isPaused,
    rate,
    setRate,
    ambientMode,
    changeAmbientMode,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    audioError,
    speak,
    stopNarration,
    togglePauseResume,
  } = useStoryAudio({ language: story.language });

  const currentPage = spreadIndex > 0 ? book.pages[spreadIndex - 1] : null;
  const isCurrentSpreadLocked =
    !story.is_unlocked && spreadIndex > FREE_PREVIEW_LIMIT;

  useEffect(() => {
    stopNarration();
    setShowCustomImageForm(false);
    setCustomUrlError(null);
    if (currentPage) {
      setCustomUrlInput(currentPage.customImageUrl || '');
    }
  }, [spreadIndex, stopNarration]);

  useEffect(() => {
    if (!statusToast) return;
    const t = window.setTimeout(() => setStatusToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [statusToast]);

  const goToSpread = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex > totalPages) return;
    setDirection(nextIndex > spreadIndex ? 1 : -1);
    setSpreadIndex(nextIndex);
  };

  const getCurrentNarrationText = () => {
    if (spreadIndex === 0) {
      return `${book.title}. ${book.subtitle}. ${book.dedication}`;
    }
    if (!currentPage) return '';
    return `${currentPage.heading}. ${currentPage.text}`;
  };

  const handlePlayPauseAudio = () => {
    if (isCurrentSpreadLocked) return;
    if (isSpeaking) {
      togglePauseResume();
    } else {
      void speak(getCurrentNarrationText());
    }
  };

  const handleDemoUnlock = async () => {
    setIsUnlocking(true);
    try {
      await onUnlockStory(story.id, checkoutEmail.trim() || undefined);
      setShowCheckoutModal(false);
      setStatusToast('All 12 pages, voice read-aloud, and print-ready PDF are now unlocked.');
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleLemonSqueezyCheckout = () => {
    if (lemonSqueezyCheckoutUrl) {
      const separator = lemonSqueezyCheckoutUrl.includes('?') ? '&' : '?';
      const targetUrl = `${lemonSqueezyCheckoutUrl}${separator}checkout[custom][story_id]=${encodeURIComponent(
        story.id
      )}`;
      window.location.assign(targetUrl);
      return;
    }
    setShowCheckoutModal(true);
  };

  const handleSaveCustomImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPage) return;
    const trimmed = customUrlInput.trim();
    if (trimmed && !/^https?:\/\/.+/i.test(trimmed)) {
      setCustomUrlError('Please enter a valid https:// image URL or leave blank to use default art.');
      return;
    }
    setCustomUrlError(null);
    await onUpdateCustomIllustration(story.id, currentPage.pageNumber, trimmed);
    setShowCustomImageForm(false);
    setStatusToast(
      trimmed ? `Custom art updated for Page ${currentPage.pageNumber}.` : 'Restored faceless watercolor art.'
    );
  };

  const handleDownloadPdf = () => {
    if (!story.is_unlocked) return;
    downloadStoryPdf(story);
    if (storyContainsBilingualScript(story)) {
      setStatusToast(
        'PDF downloaded. For Arabic/Bengali script shaping, you can also click "Print Book (A4)".'
      );
    } else {
      setStatusToast('Print-ready PDF downloaded.');
    }
  };

  const handlePrintBook = () => {
    if (!story.is_unlocked) return;
    window.print();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Toolbar (Hidden on Print) */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E1B4B]/75 hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </button>
          <span className="text-[#1E1B4B]/25" aria-hidden="true">
            |
          </span>
          <div className="text-sm text-[#1E1B4B]/75">
            <span className="font-semibold text-[#1E1B4B]">{story.child_name}’s Book</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{story.is_unlocked ? 'Full Edition Unlocked' : 'Free 3-Page Preview'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {story.is_unlocked ? (
            <>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#047857] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                Download Print-Ready PDF
              </button>
              <button
                type="button"
                onClick={handlePrintBook}
                className="inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/20 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" />
                Print Book (A4)
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLemonSqueezyCheckout}
              className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
            >
              <Unlock className="h-4 w-4" />
              Unlock Full Book ($12)
            </button>
          )}
          <button
            type="button"
            onClick={onCreateAnother}
            className="inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/20 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] transition-colors whitespace-nowrap shrink-0"
          >
            New Story
          </button>
        </div>
      </div>

      {statusToast && (
        <div
          role="status"
          className="no-print mb-5 rounded-xl border border-[#059669]/30 bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46]"
        >
          {statusToast}
        </div>
      )}

      {/* Voice Read-Aloud & Nature Ambience Bar (Zero Music) */}
      <div className="no-print mb-6 rounded-2xl border border-[#1E1B4B]/12 bg-white px-4 py-3.5 sm:px-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isCurrentSpreadLocked}
              onClick={handlePlayPauseAudio}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                isCurrentSpreadLocked
                  ? 'cursor-not-allowed bg-[#1E1B4B]/10 text-[#1E1B4B]/40'
                  : 'bg-[#1E1B4B] text-[#FFFBF2] hover:bg-[#2E2A6E]'
              }`}
            >
              {isSpeaking && !isPaused ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause Voice
                </>
              ) : isPaused ? (
                <>
                  <Play className="h-4 w-4" />
                  Resume Voice
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" />
                  Read Page Aloud
                </>
              )}
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={stopNarration}
                aria-label="Stop narration"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E1B4B]/15 px-3 py-2 text-xs font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] transition-colors"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            )}

            <div className="flex items-center gap-1 rounded-xl bg-[#FFFBF2] p-1 border border-[#1E1B4B]/10">
              {[0.85, 0.95, 1.1].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setRate(spd)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                    rate === spd
                      ? 'bg-white text-[#1E1B4B] shadow-xs border border-[#1E1B4B]/10'
                      : 'text-[#1E1B4B]/65 hover:text-[#1E1B4B]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {voices.length > 0 && (
              <select
                aria-label="Select narrator voice"
                value={selectedVoiceUri}
                onChange={(e) => setSelectedVoiceUri(e.target.value)}
                className="max-w-[180px] truncate rounded-xl border border-[#1E1B4B]/15 bg-[#FFFBF2] px-3 py-1.5 text-xs text-[#1E1B4B] focus:border-[#D97706] focus:outline-none"
              >
                {voices.slice(0, 12).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#1E1B4B]/60">Nature Ambience (No Music):</span>
            <div className="flex items-center gap-1 rounded-xl bg-[#FFFBF2] p-1 border border-[#1E1B4B]/10">
              {(
                [
                  { id: 'off', label: 'Quiet' },
                  { id: 'rain', label: 'Soft Rain' },
                  { id: 'crickets', label: 'Night Crickets' },
                ] as Array<{ id: AmbientSoundMode; label: string }>
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => changeAmbientMode(mode.id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    ambientMode === mode.id
                      ? 'bg-[#059669] text-white'
                      : 'text-[#1E1B4B]/70 hover:text-[#1E1B4B]'
                  }`}
                >
                  {mode.id === 'off' && <VolumeX className="h-3 w-3" />}
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {audioError && <p className="mt-2 text-xs text-red-700">{audioError}</p>}
      </div>

      {/* Interactive Two-Page Book Spread Viewer (Hidden on Print) */}
      <div className="no-print relative overflow-hidden rounded-2xl border border-[#1E1B4B]/15 bg-[#FAF4E8] p-3 sm:p-5 shadow-md">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={spreadIndex}
            custom={direction}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="grid overflow-hidden rounded-xl border border-[#1E1B4B]/12 bg-[#FFFBF2] lg:grid-cols-2 min-h-[480px]"
          >
            {spreadIndex === 0 ? (
              <>
                {/* Cover Left Page */}
                <div className="book-spine-shadow relative flex flex-col justify-between bg-[#1E1B4B] p-7 sm:p-10 text-[#FFFBF2]">
                  <div className="text-xs font-medium tracking-wide text-[#FDE68A]">
                    NOORTALES · {themeMeta.label.toUpperCase()}
                  </div>

                  <div className="my-6 overflow-hidden rounded-xl border border-[#FDE68A]/25 aspect-[4/3]">
                    <img
                      src={themeMeta.coverImage}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold leading-tight text-[#FFFBF2]">
                      {book.title}
                    </h1>
                    <p className="mt-2 text-sm text-[#E0E7FF]">{book.subtitle}</p>
                  </div>
                </div>

                {/* Dedication Right Page */}
                <div className="book-right-spine-shadow flex flex-col justify-between p-7 sm:p-10">
                  <div className="flex items-center justify-between text-xs text-[#1E1B4B]/55">
                    <span>Opening Dedication</span>
                    <span>For {story.child_name}</span>
                  </div>

                  <div className="my-auto py-8 text-center">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#D97706]">
                      A Special Note
                    </p>
                    <blockquote className="mt-4 font-story text-xl sm:text-2xl italic leading-relaxed text-[#1E1B4B]">
                      “{book.dedication}”
                    </blockquote>
                    <div className="mx-auto my-6 h-px w-20 bg-[#059669]/40" />
                    <p className="text-xs font-medium text-[#059669]">Moral Heart of This Book</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#1E1B4B]/80 max-w-md mx-auto">
                      {book.moralLesson}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#1E1B4B]/50">
                    <span>100% Halal · Faceless Art Edition</span>
                    <span>Turn to Page 1 →</span>
                  </div>
                </div>
              </>
            ) : currentPage ? (
              <>
                {/* Left Illustration Page */}
                <div
                  className={`book-spine-shadow relative flex flex-col justify-between p-5 sm:p-8 ${
                    isCurrentSpreadLocked ? 'blur-md select-none pointer-events-none' : ''
                  }`}
                >
                  <FacelessSceneArt
                    sceneTheme={currentPage.sceneTheme}
                    accentColor={currentPage.accentColor}
                    favoriteColor={story.favorite_color}
                    themeId={story.theme}
                    customImageUrl={currentPage.customImageUrl}
                    title={`${currentPage.heading} — Faceless watercolor scene`}
                    className="aspect-[4/3] w-full shadow-xs"
                  />

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1E1B4B]/55">
                    <span>
                      Scene: {currentPage.sceneTheme.replace(/-/g, ' ')} · Faceless Watercolor
                    </span>
                    {!isCurrentSpreadLocked && (
                      <button
                        type="button"
                        onClick={() => setShowCustomImageForm((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E1B4B]/70 hover:text-[#D97706] transition-colors"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Swap Illustration URL
                      </button>
                    )}
                  </div>

                  {showCustomImageForm && !isCurrentSpreadLocked && (
                    <form
                      onSubmit={handleSaveCustomImage}
                      className="mt-3 rounded-xl border border-[#1E1B4B]/15 bg-white p-3 space-y-2"
                    >
                      <label className="block text-xs font-medium text-[#1E1B4B]">
                        Custom Hosted Illustration URL (optional)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={customUrlInput}
                          onChange={(e) => setCustomUrlInput(e.target.value)}
                          placeholder="https://example.com/my-faceless-art.jpg"
                          className="flex-1 rounded-lg border border-[#1E1B4B]/20 px-3 py-1.5 text-xs text-[#1E1B4B] focus:border-[#D97706] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[#1E1B4B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2E2A6E]"
                        >
                          Save
                        </button>
                      </div>
                      {customUrlError && <p className="text-xs text-red-700">{customUrlError}</p>}
                    </form>
                  )}
                </div>

                {/* Right Story Prose Page */}
                <div
                  className={`book-right-spine-shadow relative flex flex-col justify-between p-7 sm:p-10 ${
                    isCurrentSpreadLocked ? 'blur-md select-none pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#1E1B4B]/55">
                    <span>{book.title}</span>
                    <span className="tabular-nums">
                      Page {currentPage.pageNumber} of {totalPages}
                    </span>
                  </div>

                  <div className="my-auto py-8">
                    <p
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: currentPage.accentColor || '#D97706' }}
                    >
                      Chapter {currentPage.pageNumber}
                    </p>
                    <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[#1E1B4B]">
                      {currentPage.heading}
                    </h2>
                    <div className="my-4 h-0.5 w-12 bg-[#D97706]/50" />
                    <p className="font-story text-lg sm:text-xl leading-relaxed text-[#1E1B4B]/90 whitespace-pre-line">
                      {currentPage.text}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#1E1B4B]/50">
                    <span>For {story.child_name}</span>
                    <span className="tabular-nums">Page {currentPage.pageNumber}</span>
                  </div>
                </div>

                {/* Paywall Overlay for Pages 4 - 12 */}
                {isCurrentSpreadLocked && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#1E1B4B]/45 p-4 sm:p-8 backdrop-blur-[2px]">
                    <div className="w-full max-w-lg rounded-2xl border border-[#D97706]/30 bg-[#FFFBF2] p-6 sm:p-8 text-center shadow-xl">
                      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E1B4B] text-[#FDE68A]">
                        <Lock className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-semibold text-[#059669]">
                        Pages 1–3 Free Preview Complete
                      </p>
                      <h3 className="mt-2 text-xl sm:text-2xl font-semibold text-[#1E1B4B]">
                        Unlock Full 12-Page Book + Print-Ready PDF + Full Voice Read-Aloud ($12)
                      </h3>
                      <p className="mt-2.5 text-sm text-[#1E1B4B]/75">
                        Continue {story.child_name}’s adventure through Page 12, download a crisp
                        printable PDF, and listen to every chapter aloud.
                      </p>

                      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                        <button
                          type="button"
                          onClick={handleLemonSqueezyCheckout}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors whitespace-nowrap"
                        >
                          Checkout with Lemon Squeezy
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isUnlocking}
                          onClick={handleDemoUnlock}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E1B4B]/20 bg-white px-5 py-3 text-sm font-semibold text-[#1E1B4B] hover:bg-[#F3ECE0] transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          <Unlock className="h-4 w-4 text-[#059669]" />
                          {isUnlocking ? 'Unlocking...' : 'Demo Unlock (Test Mode)'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Book Page Turn Controls & Page Indicator */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 px-2">
          <button
            type="button"
            disabled={spreadIndex === 0}
            onClick={() => goToSpread(spreadIndex - 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E1B4B]/15 bg-white px-4 py-2 text-sm font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous Page
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => goToSpread(0)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                spreadIndex === 0
                  ? 'bg-[#1E1B4B] text-white'
                  : 'bg-white text-[#1E1B4B]/70 hover:text-[#1E1B4B]'
              }`}
            >
              Cover
            </button>
            {book.pages.map((p) => {
              const locked = !story.is_unlocked && p.pageNumber > FREE_PREVIEW_LIMIT;
              const active = spreadIndex === p.pageNumber;
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => goToSpread(p.pageNumber)}
                  aria-label={`Go to page ${p.pageNumber}${locked ? ' (Locked)' : ''}`}
                  className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-2 text-xs font-medium tabular-nums transition-colors ${
                    active
                      ? 'bg-[#D97706] text-white'
                      : locked
                        ? 'bg-white/60 text-[#1E1B4B]/45 border border-[#1E1B4B]/10'
                        : 'bg-white text-[#1E1B4B]/80 hover:bg-[#1E1B4B]/10'
                  }`}
                >
                  {p.pageNumber}
                  {locked && <Lock className="ml-0.5 h-2.5 w-2.5" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={spreadIndex === totalPages}
            onClick={() => goToSpread(spreadIndex + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1B4B] px-4 py-2 text-sm font-medium text-white hover:bg-[#2E2A6E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Next Page
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Checkout Fallback Modal when LEMON_SQUEEZY_CHECKOUT_URL is not configured yet */}
      {showCheckoutModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B4B]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#1E1B4B]/15 bg-[#FFFBF2] p-6 shadow-xl">
            <h3 className="text-xl font-semibold text-[#1E1B4B]">
              Digital + Voice Edition ($12)
            </h3>
            <p className="mt-2 text-sm text-[#1E1B4B]/75">
              Connect <code className="text-xs font-mono">LEMON_SQUEEZY_CHECKOUT_URL</code> in your
              environment to route parents directly to live checkout, or test the full unlocked
              experience immediately below.
            </p>
            <div className="mt-4">
              <label htmlFor="checkout-email" className="block text-xs font-medium text-[#1E1B4B]">
                Parent Email for Receipt Record (optional)
              </label>
              <input
                id="checkout-email"
                type="email"
                value={checkoutEmail}
                onChange={(e) => setCheckoutEmail(e.target.value)}
                placeholder="parent@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#1E1B4B]/20 bg-white px-3.5 py-2.5 text-sm text-[#1E1B4B] focus:border-[#D97706] focus:outline-none"
              />
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="rounded-xl border border-[#1E1B4B]/15 px-4 py-2 text-sm font-medium text-[#1E1B4B] hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUnlocking}
                onClick={handleDemoUnlock}
                className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
              >
                <Unlock className="h-4 w-4" />
                {isUnlocking ? 'Unlocking...' : 'Demo Unlock Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Book Layout (Visible only in @media print when unlocked) */}
      {story.is_unlocked && (
        <div className="hidden print-only">
          {/* Print Cover */}
          <div className="print-page-break flex min-h-[180mm] flex-col justify-between rounded-xl border-4 border-[#D97706] bg-[#1E1B4B] p-12 text-[#FFFBF2]">
            <p className="text-xs uppercase tracking-widest text-[#FDE68A]">
              NoorTales · 100% Halal Personalized Storybook
            </p>
            <div className="my-auto text-center">
              <h1 className="text-4xl font-bold">{book.title}</h1>
              <p className="mt-3 text-lg text-[#E0E7FF]">{book.subtitle}</p>
            </div>
            <p className="text-center text-sm text-[#FDE68A]">
              Personalized for {story.child_name} (Age {story.age})
            </p>
          </div>

          {/* Print Dedication */}
          <div className="print-page-break flex min-h-[180mm] flex-col items-center justify-center rounded-xl border border-[#D97706] bg-[#FFFBF2] p-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D97706]">
              Parent Dedication
            </p>
            <p className="mt-4 max-w-xl font-story text-2xl italic text-[#1E1B4B]">
              “{book.dedication}”
            </p>
            <p className="mt-8 text-sm font-medium text-[#059669]">{book.moralLesson}</p>
          </div>

          {/* Print All 12 Pages */}
          {book.pages.map((page) => (
            <div
              key={`print-${page.pageNumber}`}
              className="print-page-break grid min-h-[180mm] grid-cols-2 gap-8 rounded-xl border border-[#1E1B4B]/20 bg-[#FFFBF2] p-8"
            >
              <div className="flex items-center justify-center">
                <FacelessSceneArt
                  sceneTheme={page.sceneTheme}
                  accentColor={page.accentColor}
                  favoriteColor={story.favorite_color}
                  themeId={story.theme}
                  customImageUrl={page.customImageUrl}
                  title={page.heading}
                  className="aspect-[4/3] w-full"
                />
              </div>
              <div className="flex flex-col justify-between py-4">
                <span className="text-xs text-[#1E1B4B]/60">
                  Page {page.pageNumber} of {totalPages}
                </span>
                <div>
                  <h2 className="text-2xl font-semibold text-[#1E1B4B]">{page.heading}</h2>
                  <p className="mt-4 font-story text-lg leading-relaxed text-[#1E1B4B]">
                    {page.text}
                  </p>
                </div>
                <span className="text-xs text-[#1E1B4B]/50">{book.title}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
