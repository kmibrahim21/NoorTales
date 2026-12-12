export type AdventureThemeId = 'space' | 'ramadan' | 'moral' | 'ocean';

export type StoryLanguage = 'english' | 'arabic-english' | 'bengali-english';

export type ChildGender = 'Boy' | 'Girl';

export type SceneTheme =
  | 'rocket-launch'
  | 'crescent-sky'
  | 'ringed-planet'
  | 'lantern-courtyard'
  | 'eid-rooftop'
  | 'starry-desert'
  | 'forest-path'
  | 'stone-archway'
  | 'mountain-dawn'
  | 'coral-arch'
  | 'submarine-glide'
  | 'sunlit-kelp'
  | 'cozy-home'
  | 'library-nook';

export interface StoryPage {
  pageNumber: number;
  heading: string;
  text: string;
  sceneTheme: SceneTheme;
  accentColor: string;
  customImageUrl?: string;
}

export interface StoryBookData {
  title: string;
  subtitle: string;
  dedication: string;
  moralLesson: string;
  pages: StoryPage[];
}

export interface StoryGenerationInput {
  childName: string;
  age: number;
  gender: ChildGender;
  favoriteColor: string;
  cityCountry?: string;
  theme: AdventureThemeId;
  language: StoryLanguage;
  dedication: string;
}

export interface SavedStoryRecord {
  id: string;
  child_name: string;
  age: number;
  gender: ChildGender;
  favorite_color: string;
  city_country?: string;
  theme: AdventureThemeId;
  language: StoryLanguage;
  story_json: StoryBookData;
  is_unlocked: boolean;
  customer_email?: string;
  created_at: string;
}

export interface HardcoverWaitlistEntry {
  id: string;
  email: string;
  child_name: string;
  theme: AdventureThemeId;
  created_at: string;
}

export interface ThemeMeta {
  id: AdventureThemeId;
  label: string;
  titleTemplate: string;
  shortDesc: string;
  moralFocus: string;
  coverImage: string;
  palette: {
    primary: string;
    secondary: string;
    surface: string;
  };
  sampleExcerpt: {
    heading: string;
    text: string;
    moralLesson: string;
  };
}
