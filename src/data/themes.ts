import type { AdventureThemeId, StoryBookData, ThemeMeta } from '../types/story';

export const ADVENTURE_THEMES: ThemeMeta[] = [
  {
    id: 'space',
    label: 'Space Explorer',
    titleTemplate: "[Name]'s Rocket Mission to the Stars",
    shortDesc:
      'Glide past glowing crescent moons and ringed planets while learning gratitude and curiosity about the cosmos.',
    moralFocus: 'Curiosity, Wonder & Gratitude',
    coverImage: '/src/assets/images/theme_space_explorer_1797061537379.jpg',
    palette: {
      primary: '#1E1B4B',
      secondary: '#D97706',
      surface: '#F4F1EA',
    },
    sampleExcerpt: {
      heading: 'A Whisper Among the Stars',
      text: 'As the cream-and-gold rocket rose softly above the rooftops, Rayyan peered through the round brass window. The crescent moon glowed like a warm lantern in the midnight sky, reminding Rayyan to say Alhamdulillah for every bright star.',
      moralLesson: 'Curiosity leads us to marvel at the wonders of creation with a thankful heart.',
    },
  },
  {
    id: 'ramadan',
    label: 'Ramadan & Eid',
    titleTemplate: '[Name] and the Secret of the Eid Crescent',
    shortDesc:
      'Hang glowing brass lanterns, share warm dates with neighbors, and spot the new crescent moon together.',
    moralFocus: 'Generosity, Patience & Family Warmth',
    coverImage: '/src/assets/images/theme_ramadan_eid_1797061537011.jpg',
    palette: {
      primary: '#D97706',
      secondary: '#1E1B4B',
      surface: '#FDF8EC',
    },
    sampleExcerpt: {
      heading: 'Lanterns on the Terrace',
      text: 'Amina carried the warm brass lantern up the quiet stone stairs as dusk settled over the courtyard. Above the gentle palm leaves, a slender golden crescent appeared—telling everyone that a joyful Eid morning was near.',
      moralLesson: 'Sharing kindness with neighbors and parents makes every celebration shine brighter.',
    },
  },
  {
    id: 'moral',
    label: 'Moral Adventure',
    titleTemplate: '[Name] and the Lantern of Truth',
    shortDesc:
      'Follow a sunlit cedar forest trail to an ancient stone archway where honesty lights the way forward.',
    moralFocus: 'Honesty, Courage & Keeping Promises',
    coverImage: '/src/assets/images/theme_moral_truth_1797061538458.jpg',
    palette: {
      primary: '#059669',
      secondary: '#D97706',
      surface: '#F2F8F5',
    },
    sampleExcerpt: {
      heading: 'The Cedar Path at Dawn',
      text: 'Mist drifted gently between the tall pine trunks as Yusuf paused beside the wooden archway. Even though nobody was watching, Yusuf chose to return the lost brass compass, and the lantern above the path seemed to glow twice as warm.',
      moralLesson: 'Telling the truth takes quiet courage and always brings peace to the heart.',
    },
  },
  {
    id: 'ocean',
    label: 'Ocean Discovery',
    titleTemplate: "[Name]'s Deep Sea Journey",
    shortDesc:
      'Pilot a brass-and-emerald submarine beneath swaying kelp gardens while learning to care for Allah’s oceans.',
    moralFocus: 'Stewardship, Calmness & Discovery',
    coverImage: '/src/assets/images/theme_ocean_discovery_1797061538168.jpg',
    palette: {
      primary: '#059669',
      secondary: '#1E1B4B',
      surface: '#EFF6F8',
    },
    sampleExcerpt: {
      heading: 'Sunbeams Beneath the Waves',
      text: 'Inside the quiet brass submarine, Maryam watched golden shafts of sunlight dance across the coral archways. Gently steering clear of the swaying kelp ribbons, Maryam promised to help keep every river and sea clean.',
      moralLesson: 'Caring gently for nature shows gratitude for the earth we share.',
    },
  },
];

export const FAVORITE_COLOR_OPTIONS = [
  { name: 'Warm Gold', hex: '#D97706' },
  { name: 'Emerald Leaf', hex: '#059669' },
  { name: 'Midnight Indigo', hex: '#1E1B4B' },
  { name: 'Ocean Cerulean', hex: '#0284C7' },
  { name: 'Desert Terracotta', hex: '#C2410C' },
  { name: 'Plum Dusk', hex: '#6D28D9' },
];

export function getThemeMeta(themeId: AdventureThemeId): ThemeMeta {
  return ADVENTURE_THEMES.find((t) => t.id === themeId) ?? ADVENTURE_THEMES[0];
}

export function buildSampleHeroBook(themeId: AdventureThemeId, childName = 'Rayyan'): StoryBookData {
  const theme = getThemeMeta(themeId);
  return {
    title: theme.titleTemplate.replace('[Name]', childName),
    subtitle: 'A gentle bedtime adventure filled with wonder and kindness',
    dedication: `For dear ${childName}, may your heart always stay curious, truthful, and kind.`,
    moralLesson: theme.sampleExcerpt.moralLesson,
    pages: [
      {
        pageNumber: 1,
        heading: theme.sampleExcerpt.heading,
        text: theme.sampleExcerpt.text,
        sceneTheme:
          themeId === 'space'
            ? 'rocket-launch'
            : themeId === 'ramadan'
              ? 'lantern-courtyard'
              : themeId === 'moral'
                ? 'forest-path'
                : 'submarine-glide',
        accentColor: theme.palette.secondary,
        customImageUrl: theme.coverImage,
      },
    ],
  };
}
