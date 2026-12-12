import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Loader2, ShieldCheck } from 'lucide-react';
import type {
  AdventureThemeId,
  ChildGender,
  SavedStoryRecord,
  StoryBookData,
  StoryGenerationInput,
  StoryLanguage,
} from '../types/story';
import { ADVENTURE_THEMES, FAVORITE_COLOR_OPTIONS } from '../data/themes';

interface PersonalizationStudioProps {
  initialTheme?: AdventureThemeId;
  onBookCreated: (record: SavedStoryRecord) => void;
  onCancel: () => void;
}

const PROGRESS_STAGES = [
  'Preparing soft cream storybook pages...',
  'Weaving positive moral values and gentle dialogue...',
  'Composing 100% faceless watercolor scenery...',
  'Inscribing your personal dedication on Page 1...',
];

const LANGUAGE_OPTIONS: Array<{
  id: StoryLanguage;
  label: string;
  desc: string;
}> = [
  {
    id: 'english',
    label: 'English',
    desc: 'Warm bedtime prose with gentle expressions like Alhamdulillah.',
  },
  {
    id: 'arabic-english',
    label: 'Arabic-English Bilingual',
    desc: 'Side-by-side English sentences with simple Arabic script.',
  },
  {
    id: 'bengali-english',
    label: 'Bengali-English Bilingual',
    desc: 'English story paired warmly with simple বাংলা sentences.',
  },
];

export const PersonalizationStudio: React.FC<PersonalizationStudioProps> = ({
  initialTheme = 'space',
  onBookCreated,
  onCancel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState(5);
  const [gender, setGender] = useState<ChildGender>('Boy');
  const [favoriteColor, setFavoriteColor] = useState('Warm Gold');
  const [cityCountry, setCityCountry] = useState('');
  const [theme, setTheme] = useState<AdventureThemeId>(initialTheme);
  const [language, setLanguage] = useState<StoryLanguage>('english');
  const [dedication, setDedication] = useState('');

  const [stepError, setStepError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressIndex, setProgressIndex] = useState(0);

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  useEffect(() => {
    if (!isGenerating) return;
    const timer = window.setInterval(() => {
      setProgressIndex((prev) => (prev + 1) % PROGRESS_STAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  const trimmedName = childName.trim() || 'Your Child';
  const selectedThemeMeta = ADVENTURE_THEMES.find((t) => t.id === theme) ?? ADVENTURE_THEMES[0];

  const handleNextFromStep1 = () => {
    if (childName.trim().length < 2) {
      setStepError('Please enter your child’s first name (at least 2 letters).');
      return;
    }
    setStepError(null);
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setStepError(null);
    if (!dedication.trim()) {
      setDedication(
        `To our dearest ${childName.trim()}, may Allah always guide your curious heart with light, honesty, and kindness.`
      );
    }
    setStep(3);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (childName.trim().length < 2) {
      setStep(1);
      setStepError('Please enter your child’s name before generating.');
      return;
    }

    setStepError(null);
    setIsGenerating(true);
    setProgressIndex(0);

    const payload: StoryGenerationInput = {
      childName: childName.trim(),
      age,
      gender,
      favoriteColor,
      cityCountry: cityCountry.trim() || undefined,
      theme,
      language,
      dedication: dedication.trim(),
    };

    try {
      const response = await fetch('/api/stories/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const textPreview = (await response.text()).trim();
        throw new Error(
          response.status === 504 || response.status === 502
            ? 'The story generator timed out while writing your book. Please try again.'
            : textPreview
              ? `Unexpected server response (${response.status}). Please try again in a moment.`
              : `Request failed with status ${response.status}.`
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate storybook.');
      }

      const book = data.story as StoryBookData;
      const newRecord: SavedStoryRecord = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `book_${Date.now().toString(36)}`,
        child_name: payload.childName,
        age: payload.age,
        gender: payload.gender,
        favorite_color: payload.favoriteColor,
        city_country: payload.cityCountry,
        theme: payload.theme,
        language: payload.language,
        story_json: book,
        is_unlocked: false,
        created_at: new Date().toISOString(),
      };

      onBookCreated(newRecord);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong while generating.';
      setStepError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  if (isGenerating) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#1E1B4B]/12 bg-white p-8 sm:p-12 text-center shadow-sm">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1E1B4B] text-[#FDE68A]">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <p className="text-xs font-medium tracking-wide text-[#D97706]">
            CRAFTING {trimmedName.toUpperCase()}’S BOOK
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[#1E1B4B]">
            {selectedThemeMeta.titleTemplate.replace('[Name]', trimmedName)}
          </h2>
          <p className="mt-4 text-base text-[#1E1B4B]/75 min-h-[1.75rem]">
            {PROGRESS_STAGES[progressIndex]}
          </p>

          <div className="mx-auto mt-8 max-w-md space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E1B4B]/10">
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-700"
                style={{ width: `${((progressIndex + 1) / PROGRESS_STAGES.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-[#1E1B4B]/60">
              100% Halal content check · Faceless art layout · 12-page spread preparation
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#1E1B4B]/75 hover:text-[#1E1B4B] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 text-xs font-medium text-[#1E1B4B]/70">
          <span className={step === 1 ? 'text-[#1E1B4B] font-semibold' : ''}>
            01. Child Profile
          </span>
          <span aria-hidden="true">·</span>
          <span className={step === 2 ? 'text-[#1E1B4B] font-semibold' : ''}>
            02. Theme & Language
          </span>
          <span aria-hidden="true">·</span>
          <span className={step === 3 ? 'text-[#1E1B4B] font-semibold' : ''}>
            03. Dedication
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#1E1B4B]/12 bg-white p-6 sm:p-10 shadow-sm">
        <div className="mb-8 border-b border-[#1E1B4B]/10 pb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E1B4B]">
            Personalization Studio
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#1E1B4B]/70">
            Create a 12-page Halal bedtime adventure and read the first 3 pages free.
          </p>
        </div>

        {stepError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {stepError}
          </div>
        )}

        <form onSubmit={handleGenerate}>
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="child-name"
                    className="block text-sm font-medium text-[#1E1B4B]"
                  >
                    Child’s First Name <span className="text-[#D97706]">*</span>
                  </label>
                  <input
                    id="child-name"
                    type="text"
                    required
                    maxLength={40}
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="e.g., Rayyan, Amina, Yusuf"
                    className="mt-2 w-full rounded-xl border border-[#1E1B4B]/20 bg-[#FFFBF2]/60 px-4 py-3 text-base text-[#1E1B4B] placeholder:text-[#1E1B4B]/40 focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/25"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1E1B4B]">
                    Boy or Girl
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-[#FFFBF2] p-1 border border-[#1E1B4B]/12">
                    {(['Boy', 'Girl'] as ChildGender[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setGender(option)}
                        className={`rounded-lg py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          gender === option
                            ? 'bg-[#1E1B4B] text-[#FFFBF2]'
                            : 'text-[#1E1B4B]/70 hover:text-[#1E1B4B]'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="child-age"
                      className="block text-sm font-medium text-[#1E1B4B]"
                    >
                      Child’s Age
                    </label>
                    <span className="text-sm font-semibold tabular-nums text-[#D97706]">
                      {age} years old
                    </span>
                  </div>
                  <input
                    id="child-age"
                    type="range"
                    min={2}
                    max={10}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="mt-3 w-full accent-[#D97706]"
                  />
                  <div className="mt-1 flex justify-between text-xs tabular-nums text-[#1E1B4B]/50">
                    <span>2 yrs</span>
                    <span>6 yrs</span>
                    <span>10 yrs</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="city-country"
                    className="block text-sm font-medium text-[#1E1B4B]"
                  >
                    City / Country <span className="text-[#1E1B4B]/50">(optional)</span>
                  </label>
                  <input
                    id="city-country"
                    type="text"
                    maxLength={60}
                    value={cityCountry}
                    onChange={(e) => setCityCountry(e.target.value)}
                    placeholder="e.g., Dhaka, Toronto, London"
                    className="mt-2 w-full rounded-xl border border-[#1E1B4B]/20 bg-[#FFFBF2]/60 px-4 py-3 text-base text-[#1E1B4B] placeholder:text-[#1E1B4B]/40 focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1E1B4B]">
                  Favorite Color (woven into story objects)
                </label>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {FAVORITE_COLOR_OPTIONS.map((color) => {
                    const active = favoriteColor === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setFavoriteColor(color.name)}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'border-[#1E1B4B] bg-[#FFFBF2] text-[#1E1B4B]'
                            : 'border-[#1E1B4B]/12 bg-white text-[#1E1B4B]/75 hover:border-[#1E1B4B]/30'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                          style={{ backgroundColor: color.hex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{color.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#1E1B4B]/10">
                <button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E1B4B] px-6 py-3 text-sm font-semibold text-[#FFFBF2] hover:bg-[#2E2A6E] transition-colors whitespace-nowrap"
                >
                  Choose Theme & Language
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div>
                <label className="block text-sm font-medium text-[#1E1B4B] mb-3">
                  Select Adventure Theme
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  {ADVENTURE_THEMES.map((item) => {
                    const active = theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTheme(item.id)}
                        className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#D97706] ring-2 ring-[#D97706]/25 bg-[#FFFBF2]'
                            : 'border-[#1E1B4B]/12 bg-white hover:border-[#1E1B4B]/30'
                        }`}
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#F4EFE4]">
                          <img
                            src={item.coverImage}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </div>
                        <div className="p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#059669]">
                              {item.label}
                            </span>
                            {active && <Check className="h-4 w-4 text-[#D97706]" />}
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-[#1E1B4B]">
                            {item.titleTemplate.replace('[Name]', trimmedName)}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#1E1B4B]/70">
                            {item.shortDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1E1B4B] mb-3">
                  Storybook Language
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = language === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setLanguage(lang.id)}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'border-[#1E1B4B] bg-[#FFFBF2]'
                            : 'border-[#1E1B4B]/12 bg-white hover:border-[#1E1B4B]/30'
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#1E1B4B]">{lang.label}</div>
                        <p className="mt-1 text-xs leading-relaxed text-[#1E1B4B]/65">
                          {lang.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#1E1B4B]/10">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/15 px-5 py-2.5 text-sm font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E1B4B] px-6 py-3 text-sm font-semibold text-[#FFFBF2] hover:bg-[#2E2A6E] transition-colors whitespace-nowrap"
                >
                  Write Dedication
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="dedication-input"
                    className="block text-sm font-medium text-[#1E1B4B]"
                  >
                    Page 1 Parent Dedication Message
                  </label>
                  <span className="text-xs tabular-nums text-[#1E1B4B]/50">
                    {dedication.length}/300
                  </span>
                </div>
                <textarea
                  id="dedication-input"
                  rows={4}
                  maxLength={300}
                  value={dedication}
                  onChange={(e) => setDedication(e.target.value)}
                  placeholder={`To our dear ${trimmedName}, may you always shine with honesty and gratitude...`}
                  className="mt-2 w-full rounded-xl border border-[#1E1B4B]/20 bg-[#FFFBF2]/60 px-4 py-3 text-base text-[#1E1B4B] placeholder:text-[#1E1B4B]/40 focus:border-[#D97706] focus:outline-none focus:ring-2 focus:ring-[#D97706]/25"
                />
                <p className="mt-2 text-xs text-[#1E1B4B]/60">
                  This message appears on the opening dedication spread and in your printed PDF.
                </p>
              </div>

              <div className="rounded-xl border border-[#1E1B4B]/12 bg-[#FFFBF2] p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-xs font-medium text-[#059669]">
                      Book Blueprint · Free 3-Page Preview
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-[#1E1B4B]">
                      {selectedThemeMeta.titleTemplate.replace('[Name]', trimmedName)}
                    </h3>
                    <p className="mt-1 text-xs text-[#1E1B4B]/70">
                      For {trimmedName} (Age {age}, {gender}) · {favoriteColor} motif ·{' '}
                      {LANGUAGE_OPTIONS.find((l) => l.id === language)?.label}
                      {cityCountry ? ` · ${cityCountry}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#059669]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>100% Halal & Faceless Art</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1E1B4B]/10">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1E1B4B]/15 px-5 py-2.5 text-sm font-medium text-[#1E1B4B] hover:bg-[#FFFBF2] transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-6 py-3 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors shadow-sm whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4" />
                  Generate Free 3-Page Preview
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
};
