import React, { useState } from 'react';
import { BookOpen, Lock, Trash2, Unlock, X } from 'lucide-react';
import type { SavedStoryRecord } from '../types/story';
import { getThemeMeta } from '../data/themes';
import { isSupabaseConfigured } from '../lib/supabase';

interface MyBooksDrawerProps {
  isOpen: boolean;
  stories: SavedStoryRecord[];
  onClose: () => void;
  onOpenStory: (story: SavedStoryRecord) => void;
  onDeleteStory: (storyId: string) => Promise<void>;
  onCreateNew: () => void;
}

export const MyBooksDrawer: React.FC<MyBooksDrawerProps> = ({
  isOpen,
  stories,
  onClose,
  onOpenStory,
  onDeleteStory,
  onCreateNew,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#1E1B4B]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="My Books Library"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FFFBF2] shadow-2xl border-l border-[#1E1B4B]/12">
        <div className="flex items-center justify-between border-b border-[#1E1B4B]/12 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-[#1E1B4B]">My Books</h2>
            <p className="mt-0.5 text-xs text-[#1E1B4B]/60">
              {stories.length} saved {stories.length === 1 ? 'storybook' : 'storybooks'} ·{' '}
              {isSupabaseConfigured() ? 'Synced with Cloud' : 'Saved in Browser'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Books"
            className="rounded-lg p-2 text-[#1E1B4B]/70 hover:bg-[#1E1B4B]/8 hover:text-[#1E1B4B] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {stories.length === 0 ? (
            <div className="rounded-2xl border border-[#1E1B4B]/12 bg-white p-8 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[#D97706]" />
              <h3 className="mt-3 text-lg font-semibold text-[#1E1B4B]">
                Your bookshelf is waiting
              </h3>
              <p className="mt-1.5 text-sm text-[#1E1B4B]/70">
                Create a personalized 12-page Halal adventure and return anytime to read aloud or
                download your PDF.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateNew();
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1E1B4B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2E2A6E] transition-colors"
              >
                Create Your Book Free
              </button>
            </div>
          ) : (
            stories.map((story) => {
              const theme = getThemeMeta(story.theme);
              const dateLabel = new Date(story.created_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              return (
                <div
                  key={story.id}
                  className="rounded-xl border border-[#1E1B4B]/12 bg-white p-4 transition-shadow hover:shadow-sm"
                >
                  <div className="flex gap-4">
                    <img
                      src={theme.coverImage}
                      alt={story.story_json.title}
                      referrerPolicy="no-referrer"
                      className="h-20 w-24 shrink-0 rounded-lg object-cover bg-[#F4EFE4]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs text-[#1E1B4B]/60">
                        <span className="font-medium text-[#059669]">{theme.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{dateLabel}</span>
                      </div>
                      <h3 className="mt-1 truncate text-base font-semibold text-[#1E1B4B]">
                        {story.story_json.title}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#1E1B4B]/70">
                        {story.is_unlocked ? (
                          <>
                            <Unlock className="h-3.5 w-3.5 text-[#059669]" />
                            <span>Full 12-Page Edition</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5 text-[#D97706]" />
                            <span>3-Page Preview</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1E1B4B]/8 pt-3">
                    {confirmDeleteId === story.id ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-red-700 font-medium">Remove book?</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteStory(story.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#1E1B4B]/15 px-2.5 py-1 text-[#1E1B4B]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(story.id)}
                        aria-label={`Delete ${story.story_json.title}`}
                        className="inline-flex items-center gap-1 text-xs text-[#1E1B4B]/55 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onOpenStory(story);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E1B4B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2E2A6E] transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Open Book
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
