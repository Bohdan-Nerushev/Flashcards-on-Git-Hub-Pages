/** ISO-like language identifier (e.g. 'de', 'uk', 'en'). */
export type LangCode = string;

/** Metadata describing a supported study or UI language. */
export interface LanguageMeta {
  code: LangCode;
  name: string;
  nativeName: string;
}

/** Map of language codes to localized display strings. */
export type LocalizedTextMap = Record<LangCode, string>;

/** Metadata for a single vocabulary topic in the registry. */
export interface TopicMeta {
  id: string;
  title: LocalizedTextMap;
  description?: LocalizedTextMap;
  wordCount: number;
  file: string;
}

/** Top-level registry loaded from public/data/topics.json. */
export interface TopicsRegistry {
  schemaVersion: number;
  defaultSourceLang: LangCode;
  defaultTargetLang: LangCode;
  supportedLanguages: LanguageMeta[];
  topics: TopicMeta[];
}

/** Language-specific representation of a vocabulary entry. */
export interface WordTranslation {
  text: string;
  article?: string;
  plural?: string;
  example?: string;
  notes?: string;
}

/** Single vocabulary card entry with per-language translations. */
export interface WordEntry {
  id: string;
  translations: Record<LangCode, WordTranslation>;
}

/** Full topic dataset loaded from public/data/topics/<id>.json. */
export interface TopicData {
  schemaVersion: number;
  id: string;
  words: WordEntry[];
}

/** Supported color theme preferences. */
export type ThemeMode = 'system' | 'light' | 'dark';

/** Persisted user preferences stored in localStorage. */
export interface UserSettings {
  sourceLang: LangCode;
  targetLang: LangCode;
  uiLang: LangCode;
  theme: ThemeMode;
}

/** Persisted sequential study progress for a single topic. */
export interface TopicProgress {
  currentIndex: number;
  updatedAt: number;
}

/** Map of topic IDs to their persisted study progress. */
export type ProgressMap = Record<string, TopicProgress>;

/** Map of topic IDs to arrays of favorited word IDs. */
export type FavoritesMap = Record<string, string[]>;

/** Reserved virtual topic ID for the Favorites study deck. */
export const FAVORITES_TOPIC_ID = 'favorites';
