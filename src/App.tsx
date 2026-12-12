import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Library,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import type { AdventureThemeId, SavedStoryRecord } from './types/story';
import { ADVENTURE_THEMES, buildSampleHeroBook, getThemeMeta } from './data/themes';
import {
  deleteStory,
  listStories,
  saveLocalWaitlistEntry,
  saveStory,
  unlockStory,
  updateStoryCustomIllustration,
} from './lib/supabase';
import { PersonalizationStudio } from './components/PersonalizationStudio';
import { FlipbookViewer } from './components/FlipbookViewer';
import { MyBooksDrawer } from './components/MyBooksDrawer';
import { useStoryAudio } from './hooks/useStoryAudio';

type AppView = 'landing' | 'studio' | 'reader';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [selectedTheme, setSelectedTheme] = useState<AdventureThemeId>('space');
  const [heroSampleTheme, setHeroSampleTheme] = useState<AdventureThemeId>('space');
  const [heroSampleName, setHeroSampleName] = useState('Rayyan');

  const [savedStories, setSavedStories] = useState<SavedStoryRecord[]>([]);
  const [activeStory, setActiveStory] = useState<SavedStoryRecord | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  const [lemonSqueezyCheckoutUrl, setLemonSqueezyCheckoutUrl] = useState<string>(
    (import.meta.env.VITE_LEMON_SQUEEZY_CHECKOUT_URL as string | undefined) || ''
  );

  // Printed Hardcover Waitlist state
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistChildName, setWaitlistChildName] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>(
    'idle'
  );
  const [waitlistMessage, setWaitlistMessage] = useState('');

  const {
    isSpeaking: isSampleSpeaking,
    isPaused: isSamplePaused,
    speak: speakSample,
    stopNarration: stopSampleNarration,
    togglePauseResume: toggleSamplePause,
  } = useStoryAudio({ language: 'english' });

  useEffect(() => {
    void listStories().then(setSavedStories);
    fetch('/api/config')
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        return ct.includes('application/json') ? res.json() : null;
      })
      .then((data) => {
        if (data?.lemonSqueezyCheckoutUrl) {
          setLemonSqueezyCheckoutUrl(data.lemonSqueezyCheckoutUrl);
        }
      })
      .catch(() => {
        // Ignore config check error
      });
  }, []);

  useEffect(() => {
    if (view !== 'landing') {
      stopSampleNarration();
    }
  }, [view, stopSampleNarration]);

  const heroSampleBook = buildSampleHeroBook(heroSampleTheme, heroSampleName.trim() || 'Rayyan');
  const heroSampleThemeMeta = getThemeMeta(heroSampleTheme);
  const heroSamplePage = heroSampleBook.pages[0];

  const openStudioWithTheme = (themeId: AdventureThemeId = 'space') => {
    setSelectedTheme(themeId);
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookCreated = async (record: SavedStoryRecord) => {
    const saved = await saveStory(record);
    setSavedStories((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
    setActiveStory(saved);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlockStory = async (storyId: string, customerEmail?: string) => {
    const updated = await unlockStory(storyId, customerEmail);
    if (updated) {
      setActiveStory(updated);
      setSavedStories((prev) => prev.map((item) => (item.id === storyId ? updated : item)));
    }
  };

  const handleUpdateCustomIllustration = async (
    storyId: string,
    pageNumber: number,
    customImageUrl: string
  ) => {
    const updated = await updateStoryCustomIllustration(storyId, pageNumber, customImageUrl);
    if (updated) {
      setActiveStory(updated);
      setSavedStories((prev) => prev.map((item) => (item.id === storyId ? updated : item)));
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    await deleteStory(storyId);
    setSavedStories((prev) => prev.filter((item) => item.id !== storyId));
    if (activeStory?.id === storyId) {
      setActiveStory(null);
      setView('landing');
    }
  };

  const handleHardcoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;

    setWaitlistStatus('submitting');
    setWaitlistMessage('');

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: waitlistEmail.trim(),
          childName: waitlistChildName.trim() || 'Little Explorer',
          theme: selectedTheme,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Waitlist service is temporarily unavailable. Please try again.');
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not join waitlist.');
      }
      saveLocalWaitlistEntry({
        id: data.entry.id,
        email: waitlistEmail.trim(),
        child_name: waitlistChildName.trim() || 'Little Explorer',
        theme: selectedTheme,
        created_at: new Date().toISOString(),
      });
      setWaitlistStatus('done');
      setWaitlistMessage(
        `Reserved! Confirmation ${data.entry.id} recorded for ${waitlistEmail.trim()}.`
      );
      setWaitlistEmail('');
      setWaitlistChildName('');
    } catch (err) {
      setWaitlistStatus('error');
      setWaitlistMessage(err instanceof Error ? err.message : 'Unable to save request.');
    }
  };

  const handleSampleAudio = () => {
    if (isSampleSpeaking) {
      toggleSamplePause();
    } else {
      void speakSample(`${heroSampleBook.title}. ${heroSamplePage.text}`);
    }
  };

  return (
    <div className="min-h-screen paper-texture text-[#1E1B4B] flex flex-col">
      {/* Three-Zone Top Bar (No-print) */}
      <header className="no-print sticky top-0 z-40 border-b border-[#1E1B4B]/10 bg-[#FFFBF2]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-story text-xl font-bold tracking-tight text-[#1E1B4B] whitespace-nowrap shrink-0"
          >
            NoorTales
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#1E1B4B]/75">
            <a
              href="#themes"
              onClick={() => setView('landing')}
              className="hover:text-[#1E1B4B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Themes
            </a>
            <a
              href="#how-it-works"
              onClick={() => setView('landing')}
              className="hover:text-[#1E1B4B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#pricing"
              onClick={() => setView('landing')}
              className="hover:text-[#1E1B4B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => setIsLibraryOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#1E1B4B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <Library className="h-4 w-4 text-[#059669]" />
              My Books{savedStories.length > 0 ? ` (${savedStories.length})` : ''}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsLibraryOpen(true)}
              aria-label="Open My Books"
              className="md:hidden inline-flex items-center gap-1 rounded-lg border border-[#1E1B4B]/15 px-3 py-2 text-xs font-medium text-[#1E1B4B] whitespace-nowrap shrink-0"
            >
              Books ({savedStories.length})
            </button>
            <button
              type="button"
              onClick={() => openStudioWithTheme('space')}
              className="rounded-xl bg-[#1E1B4B] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFBF2] hover:bg-[#2E2A6E] transition-colors whitespace-nowrap shrink-0"
            >
              Create Book
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'studio' && (
          <PersonalizationStudio
            initialTheme={selectedTheme}
            onBookCreated={handleBookCreated}
            onCancel={() => setView('landing')}
          />
        )}

        {view === 'reader' && activeStory && (
          <FlipbookViewer
            story={activeStory}
            lemonSqueezyCheckoutUrl={lemonSqueezyCheckoutUrl}
            onUnlockStory={handleUnlockStory}
            onUpdateCustomIllustration={handleUpdateCustomIllustration}
            onBackToHome={() => setView('landing')}
            onCreateAnother={() => openStudioWithTheme(activeStory.theme)}
          />
        )}

        {view === 'landing' && (
          <>
            {/* 1. HERO SECTION */}
            <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
              <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
                {/* Hero Copy Column */}
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#059669]">
                    Personalized Islamic-Friendly Storybooks
                  </p>
                  <h1 className="mt-3 text-4xl sm:text-5xl font-semibold leading-[1.12] tracking-tight text-[#1E1B4B] text-balance">
                    Turn Your Child Into the Hero of a Halal Bedtime Adventure
                  </h1>
                  <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#1E1B4B]/75">
                    Bespoke 12-page illustrated storybooks woven around your child’s name, favorite
                    color, and family dedication—featuring 100% faceless watercolor art, calm
                    voice read-aloud without music, and instant print-ready PDF export.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openStudioWithTheme(heroSampleTheme)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-6 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-[#B45309] transition-colors shadow-sm whitespace-nowrap"
                    >
                      Create Your Book Free
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <a
                      href="#themes"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/20 bg-white px-5 py-3.5 text-sm sm:text-base font-medium text-[#1E1B4B] hover:bg-[#FAF4E8] transition-colors whitespace-nowrap"
                    >
                      Explore 4 Themes
                    </a>
                  </div>

                  {/* Clean Unboxed Trust Markers (Zero-Pill Rule) */}
                  <div className="mt-9 border-t border-[#1E1B4B]/10 pt-5 text-xs sm:text-sm font-medium text-[#1E1B4B]/75 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-[#059669]">100% Halal Values</span>
                    <span aria-hidden="true">·</span>
                    <span>Faceless Watercolor Art</span>
                    <span aria-hidden="true">·</span>
                    <span>Voice Read-Aloud (No Music)</span>
                    <span aria-hidden="true">·</span>
                    <span>Instant Print-Ready PDF</span>
                  </div>
                </div>

                {/* Live Sample Preview Card Column */}
                <div className="lg:col-span-6 flex">
                  <div className="flex w-full flex-col justify-between rounded-2xl border border-[#1E1B4B]/12 bg-white p-5 sm:p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1B4B]/10 pb-4">
                      <div>
                        <span className="text-xs font-medium text-[#D97706]">
                          Live Sample Spread
                        </span>
                        <h2 className="text-lg font-semibold text-[#1E1B4B]">
                          {heroSampleBook.title}
                        </h2>
                      </div>
                      <input
                        type="text"
                        aria-label="Preview child name"
                        maxLength={24}
                        value={heroSampleName}
                        onChange={(e) => setHeroSampleName(e.target.value)}
                        placeholder="Child name..."
                        className="w-36 rounded-lg border border-[#1E1B4B]/20 bg-[#FFFBF2] px-3 py-1.5 text-xs font-medium text-[#1E1B4B] focus:border-[#D97706] focus:outline-none"
                      />
                    </div>

                    {/* Interactive Theme Switcher Tabs */}
                    <div className="mt-4 flex flex-wrap gap-1 rounded-xl bg-[#FFFBF2] p-1 border border-[#1E1B4B]/10">
                      {ADVENTURE_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            stopSampleNarration();
                            setHeroSampleTheme(t.id);
                          }}
                          className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            heroSampleTheme === t.id
                              ? 'bg-[#1E1B4B] text-[#FFFBF2]'
                              : 'text-[#1E1B4B]/70 hover:text-[#1E1B4B]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Sample Book Spread */}
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 items-stretch">
                      <div className="overflow-hidden rounded-xl border border-[#1E1B4B]/10 bg-[#F4EFE4] aspect-[4/3] sm:aspect-auto sm:h-full">
                        <img
                          src={heroSampleThemeMeta.coverImage}
                          alt={heroSampleBook.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex flex-col justify-between rounded-xl bg-[#FFFBF2] p-4 border border-[#1E1B4B]/8">
                        <div>
                          <p className="text-xs font-medium text-[#059669]">
                            Page 1 · {heroSamplePage.heading}
                          </p>
                          <p className="mt-2 font-story text-sm leading-relaxed text-[#1E1B4B]/90">
                            {heroSamplePage.text.replace(
                              /Rayyan|Amina|Yusuf|Maryam/g,
                              heroSampleName.trim() || 'Rayyan'
                            )}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1E1B4B]/10 pt-3">
                          <button
                            type="button"
                            onClick={handleSampleAudio}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1B4B] hover:text-[#D97706] transition-colors whitespace-nowrap"
                          >
                            {isSampleSpeaking && !isSamplePaused ? (
                              <>
                                <Pause className="h-3.5 w-3.5" />
                                Pause Sample
                              </>
                            ) : isSamplePaused ? (
                              <>
                                <Play className="h-3.5 w-3.5" />
                                Resume
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" />
                                Listen (No Music)
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => openStudioWithTheme(heroSampleTheme)}
                            className="text-xs font-semibold text-[#D97706] hover:underline whitespace-nowrap"
                          >
                            Personalize →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. 4 SELECTABLE ADVENTURE THEMES */}
            <section id="themes" className="border-t border-[#1E1B4B]/10 bg-white py-16">
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#D97706]">
                    Four Bedtime Worlds
                  </p>
                  <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#1E1B4B] text-balance">
                    Every Adventure Teaches Timeless Halal Character
                  </h2>
                  <p className="mt-3 text-base text-[#1E1B4B]/70">
                    Zero magic, zero scary monsters, and zero drawn faces—every scene centers
                    peaceful watercolor landscapes and gentle moral growth.
                  </p>
                </div>

                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {ADVENTURE_THEMES.map((themeItem) => (
                    <div
                      key={themeItem.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1E1B4B]/12 bg-[#FFFBF2] transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div>
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4EFE4]">
                          <img
                            src={themeItem.coverImage}
                            alt={themeItem.label}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </div>
                        <div className="p-5">
                          <p className="text-xs font-medium text-[#059669]">
                            {themeItem.label} · {themeItem.moralFocus}
                          </p>
                          <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#1E1B4B]">
                            {themeItem.titleTemplate}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B]/70">
                            {themeItem.shortDesc}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => openStudioWithTheme(themeItem.id)}
                          className="w-full rounded-xl border border-[#1E1B4B]/20 bg-white py-2.5 text-sm font-semibold text-[#1E1B4B] hover:bg-[#1E1B4B] hover:text-[#FFFBF2] transition-colors whitespace-nowrap"
                        >
                          Personalize This Theme
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. HOW IT WORKS / EDITORIAL CRAFT */}
            <section id="how-it-works" className="border-t border-[#1E1B4B]/10 py-16">
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#059669]">
                    Simple Family Workflow
                  </p>
                  <h2 className="mt-2 text-3xl font-semibold text-[#1E1B4B]">
                    From Personal Dedication to Bedtime Read-Aloud in Minutes
                  </h2>
                </div>

                <div className="mt-10 grid gap-8 md:grid-cols-3">
                  <div className="border-t border-[#1E1B4B]/15 pt-5">
                    <h3 className="text-lg font-semibold text-[#1E1B4B]">
                      01. Personalize Every Detail
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B]/75">
                      Enter your child’s name, age (2–10), favorite color, English or bilingual
                      Arabic/Bengali edition, and a loving Page 1 dedication.
                    </p>
                  </div>
                  <div className="border-t border-[#1E1B4B]/15 pt-5">
                    <h3 className="text-lg font-semibold text-[#1E1B4B]">
                      02. Read & Listen to 3 Pages Free
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B]/75">
                      Flip through the opening spread and Chapters 1–3 at no cost, complete with
                      calm voice narration and optional soft rain or night cricket ambience.
                    </p>
                  </div>
                  <div className="border-t border-[#1E1B4B]/15 pt-5">
                    <h3 className="text-lg font-semibold text-[#1E1B4B]">
                      03. Unlock All 12 Pages & PDF
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1E1B4B]/75">
                      Unlock the full 12-page adventure once for $12 to download a print-ready A4
                      PDF and revisit the book anytime in My Books.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. 2-TIER PRICING SECTION */}
            <section id="pricing" className="border-t border-[#1E1B4B]/10 bg-white py-16">
              <div className="mx-auto max-w-5xl px-4 sm:px-6">
                <div className="text-center max-w-2xl mx-auto">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#D97706]">
                    Transparent Pricing
                  </p>
                  <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#1E1B4B]">
                    Preview Free, Unlock Forever
                  </h2>
                  <p className="mt-2 text-base text-[#1E1B4B]/70">
                    No recurring subscription required. Pay once per personalized keepsake book.
                  </p>
                </div>

                <div className="mt-10 grid gap-6 md:grid-cols-2 items-stretch">
                  {/* Tier 1: Digital + Voice Edition ($12) */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#1E1B4B]/15 bg-[#FFFBF2] p-7 sm:p-8">
                    <div>
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-xl font-semibold text-[#1E1B4B]">
                          Digital + Voice Edition
                        </h3>
                        <span className="text-3xl font-bold tabular-nums text-[#1E1B4B]">
                          $12
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#1E1B4B]/60">One-time per book</p>

                      <ul className="mt-6 space-y-3 text-sm text-[#1E1B4B]/85">
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>Full 12-page personalized Halal storybook</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>Calm Voice Read-Aloud + Soft Rain / Night Crickets</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>Instant Print-Ready A4 PDF (Cover + Dedication + 12 Pages)</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>English, Arabic-English, or Bengali-English editions</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => openStudioWithTheme('space')}
                      className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E1B4B] px-5 py-3 text-sm font-semibold text-[#FFFBF2] hover:bg-[#2E2A6E] transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4" />
                      Generate Free 3-Page Preview
                    </button>
                  </div>

                  {/* Tier 2: Printed Hardcover ($34) */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#D97706]/35 bg-[#1E1B4B] p-7 sm:p-8 text-[#FFFBF2]">
                    <div>
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-xl font-semibold text-[#FFFBF2]">
                          Printed Hardcover Keepsake
                        </h3>
                        <span className="text-3xl font-bold tabular-nums text-[#FDE68A]">
                          $34
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#E0E7FF]/75">
                        Includes Digital + Voice Edition · Priority Print Run
                      </p>

                      <ul className="mt-6 space-y-3 text-sm text-[#E0E7FF]">
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                          <span>Hardbound matte keepsake cover with gold foil accents</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                          <span>Thick archival cream cotton-feel interior pages</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                          <span>Immediate access to Digital Flipbook & Print PDF</span>
                        </li>
                      </ul>
                    </div>

                    <form onSubmit={handleHardcoverSubmit} className="mt-7 space-y-2.5">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={waitlistChildName}
                          onChange={(e) => setWaitlistChildName(e.target.value)}
                          placeholder="Child's name"
                          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/55 focus:border-[#FDE68A] focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={waitlistEmail}
                          onChange={(e) => setWaitlistEmail(e.target.value)}
                          placeholder="Parent email"
                          className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/55 focus:border-[#FDE68A] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={waitlistStatus === 'submitting'}
                        className="w-full rounded-xl bg-[#D97706] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors disabled:opacity-60 whitespace-nowrap"
                      >
                        {waitlistStatus === 'submitting'
                          ? 'Reserving...'
                          : 'Join Hardcover Order Waitlist'}
                      </button>
                      {waitlistMessage && (
                        <p
                          className={`text-xs ${
                            waitlistStatus === 'error' ? 'text-red-300' : 'text-[#A7F3D0]'
                          }`}
                        >
                          {waitlistMessage}
                        </p>
                      )}
                    </form>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-[#1E1B4B]/10 bg-[#FFFBF2] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 text-xs text-[#1E1B4B]/65">
          <div className="flex items-center gap-3">
            <span className="font-story text-sm font-semibold text-[#1E1B4B]">NoorTales</span>
            <span aria-hidden="true">·</span>
            <span>100% Halal · Faceless Watercolor Storybooks</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => openStudioWithTheme('space')}
              className="hover:text-[#1E1B4B] transition-colors"
            >
              Create Book
            </button>
            <button
              type="button"
              onClick={() => setIsLibraryOpen(true)}
              className="hover:text-[#1E1B4B] transition-colors"
            >
              My Books
            </button>
            <a href="#pricing" onClick={() => setView('landing')} className="hover:text-[#1E1B4B]">
              Pricing
            </a>
          </div>
        </div>
      </footer>

      <MyBooksDrawer
        isOpen={isLibraryOpen}
        stories={savedStories}
        onClose={() => setIsLibraryOpen(false)}
        onOpenStory={(story) => {
          setActiveStory(story);
          setView('reader');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onDeleteStory={handleDeleteStory}
        onCreateNew={() => openStudioWithTheme('space')}
      />
    </div>
  );
}
