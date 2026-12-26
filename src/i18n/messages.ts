import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import type { LangCode, LocalizedTextMap } from '@/types/models';

/** UI locales supported by the built-in static message dictionary. */
export const SUPPORTED_UI_LANGS = ['uk', 'en', 'de'] as const;

export type SupportedUiLang = (typeof SUPPORTED_UI_LANGS)[number];

/** Complete UI string contract; every locale must define every key. */
export interface Messages {
  'app.title': string;
  'topics.title': string;
  'topics.subtitle': string;
  'topics.cardCount': string;
  'topics.resumeBadge': string;
  'topics.start': string;
  'topics.continue': string;
  'study.progress': string;
  'study.flip': string;
  'study.previous': string;
  'study.next': string;
  'study.finish': string;
  'study.shuffle': string;
  'study.shuffleActive': string;
  'study.restart': string;
  'study.back': string;
  'study.completedTitle': string;
  'study.completedMessage': string;
  'study.missingTranslation': string;
  'study.flipHint': string;
  'favorites.title': string;
  'favorites.subtitle': string;
  'favorites.add': string;
  'favorites.remove': string;
  'favorites.empty': string;
  'settings.title': string;
  'settings.close': string;
  'settings.sourceLang': string;
  'settings.targetLang': string;
  'settings.swapLanguages': string;
  'settings.uiLang': string;
  'settings.theme': string;
  'settings.themeSystem': string;
  'settings.themeLight': string;
  'settings.themeDark': string;
  'state.loading': string;
  'state.empty': string;
  'state.errorTitle': string;
  'state.errorGeneric': string;
  'state.retry': string;
}

export type MessageKey = keyof Messages;

export type InterpolationParams = Record<string, string | number>;

const uk: Messages = {
  'app.title': 'Картки слів',
  'topics.title': 'Теми',
  'topics.subtitle': 'Оберіть набір для повторення',
  'topics.cardCount': '{count} карток',
  'topics.resumeBadge': 'Картка {current} з {total}',
  'topics.start': 'Почати',
  'topics.continue': 'Продовжити',
  'study.progress': '{current} / {total}',
  'study.flip': 'Перевернути',
  'study.previous': 'Назад',
  'study.next': 'Далі',
  'study.finish': 'Завершити',
  'study.shuffle': 'Перемішати',
  'study.shuffleActive': 'Перемішано',
  'study.restart': 'Почати спочатку',
  'study.back': 'До тем',
  'study.completedTitle': 'Набір завершено!',
  'study.completedMessage': 'Ви переглянули всі {total} карток у цій темі.',
  'study.missingTranslation': 'Переклад мовою «{lang}» відсутній',
  'study.flipHint': 'Натисніть, щоб перевернути · Свайп ←/→',
  'favorites.title': 'Обране',
  'favorites.subtitle': 'Збережені картки з усіх тем',
  'favorites.add': 'Додати в обране',
  'favorites.remove': 'Видалити з обраного',
  'favorites.empty': 'Поки що немає обраних карток. Натисніть зірочку на картці, щоб зберегти її сюди.',
  'settings.title': 'Налаштування',
  'settings.close': 'Закрити',
  'settings.sourceLang': 'Мова картки',
  'settings.targetLang': 'Мова перекладу',
  'settings.swapLanguages': 'Змінити напрямок',
  'settings.uiLang': 'Мова інтерфейсу',
  'settings.theme': 'Тема',
  'settings.themeSystem': 'Системна',
  'settings.themeLight': 'Світла',
  'settings.themeDark': 'Темна',
  'state.loading': 'Завантаження…',
  'state.empty': 'Немає доступних карток.',
  'state.errorTitle': 'Не вдалося завантажити дані',
  'state.errorGeneric': 'Виникла неочікувана помилка.',
  'state.retry': 'Спробувати знову',
};

const en: Messages = {
  'app.title': 'Flashcards',
  'topics.title': 'Topics',
  'topics.subtitle': 'Choose a deck to study',
  'topics.cardCount': '{count} cards',
  'topics.resumeBadge': 'Card {current} of {total}',
  'topics.start': 'Start',
  'topics.continue': 'Continue',
  'study.progress': '{current} / {total}',
  'study.flip': 'Flip',
  'study.previous': 'Previous',
  'study.next': 'Next',
  'study.finish': 'Finish',
  'study.shuffle': 'Shuffle',
  'study.shuffleActive': 'Shuffled',
  'study.restart': 'Restart',
  'study.back': 'Back to topics',
  'study.completedTitle': 'Deck completed!',
  'study.completedMessage': 'You reviewed all {total} cards in this topic.',
  'study.missingTranslation': 'No translation available for "{lang}"',
  'study.flipHint': 'Tap to flip · Swipe ←/→',
  'favorites.title': 'Favorites',
  'favorites.subtitle': 'Saved cards across all topics',
  'favorites.add': 'Add to favorites',
  'favorites.remove': 'Remove from favorites',
  'favorites.empty': 'No favorite cards yet. Tap the star on any card to save it here.',
  'settings.title': 'Settings',
  'settings.close': 'Close',
  'settings.sourceLang': 'Prompt language',
  'settings.targetLang': 'Answer language',
  'settings.swapLanguages': 'Swap direction',
  'settings.uiLang': 'Interface language',
  'settings.theme': 'Theme',
  'settings.themeSystem': 'System',
  'settings.themeLight': 'Light',
  'settings.themeDark': 'Dark',
  'state.loading': 'Loading…',
  'state.empty': 'No cards available.',
  'state.errorTitle': 'Failed to load data',
  'state.errorGeneric': 'An unexpected error occurred.',
  'state.retry': 'Retry',
};

const de: Messages = {
  'app.title': 'Lernkarten',
  'topics.title': 'Themen',
  'topics.subtitle': 'Wähle ein Deck zum Lernen',
  'topics.cardCount': '{count} Karten',
  'topics.resumeBadge': 'Karte {current} von {total}',
  'topics.start': 'Starten',
  'topics.continue': 'Fortsetzen',
  'study.progress': '{current} / {total}',
  'study.flip': 'Umdrehen',
  'study.previous': 'Zurück',
  'study.next': 'Weiter',
  'study.finish': 'Abschließen',
  'study.shuffle': 'Mischen',
  'study.shuffleActive': 'Gemischt',
  'study.restart': 'Neu starten',
  'study.back': 'Zu den Themen',
  'study.completedTitle': 'Deck abgeschlossen!',
  'study.completedMessage': 'Du hast alle {total} Karten in diesem Thema angesehen.',
  'study.missingTranslation': 'Keine Übersetzung für „{lang}“ vorhanden',
  'study.flipHint': 'Tippen zum Umdrehen · Wischen ←/→',
  'favorites.title': 'Favoriten',
  'favorites.subtitle': 'Gespeicherte Karten aus allen Themen',
  'favorites.add': 'Zu Favoriten hinzufügen',
  'favorites.remove': 'Aus Favoriten entfernen',
  'favorites.empty': 'Noch keine Favoriten. Tippe auf den Stern einer Karte, um sie hier zu speichern.',
  'settings.title': 'Einstellungen',
  'settings.close': 'Schließen',
  'settings.sourceLang': 'Ausgangssprache',
  'settings.targetLang': 'Zielsprache',
  'settings.swapLanguages': 'Richtung tauschen',
  'settings.uiLang': 'Oberflächensprache',
  'settings.theme': 'Design',
  'settings.themeSystem': 'System',
  'settings.themeLight': 'Hell',
  'settings.themeDark': 'Dunkel',
  'state.loading': 'Wird geladen…',
  'state.empty': 'Keine Karten verfügbar.',
  'state.errorTitle': 'Daten konnten nicht geladen werden',
  'state.errorGeneric': 'Ein unerwarteter Fehler ist aufgetreten.',
  'state.retry': 'Erneut versuchen',
};

/** Typed localization dictionary keyed by supported UI locale. */
export const MESSAGES: Record<SupportedUiLang, Messages> = {
  uk,
  en,
  de,
};

function isSupportedUiLang(lang: string): lang is SupportedUiLang {
  return (SUPPORTED_UI_LANGS as readonly string[]).includes(lang);
}

function interpolate(template: string, params?: InterpolationParams): string {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const value = params[token];
    return value === undefined ? match : String(value);
  });
}

function resolveTemplate(locale: SupportedUiLang, key: MessageKey): string {
  const localized = MESSAGES[locale][key];
  if (localized !== undefined) {
    return localized;
  }
  return MESSAGES.en[key] ?? String(key);
}

export interface I18nInstance {
  locale: ComputedRef<SupportedUiLang>;
  t: (key: MessageKey, params?: InterpolationParams) => string;
}

/**
 * Provides reactive UI message lookup with automatic fallback to `en`.
 */
export function useI18n(uiLang: MaybeRefOrGetter<LangCode> = 'en'): I18nInstance {
  const locale = computed<SupportedUiLang>(() => {
    const raw = toValue(uiLang);
    return isSupportedUiLang(raw) ? raw : 'en';
  });

  function t(key: MessageKey, params?: InterpolationParams): string {
    const template = resolveTemplate(locale.value, key);
    return interpolate(template, params);
  }

  return { locale, t };
}

function pickNonEmpty(map: LocalizedTextMap, key: LangCode): string | undefined {
  const value = map[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

/**
 * Resolves a localized label from a map using the exact fallback order:
 * `uiLang` -> `defaultLang` -> `en` -> first available key -> `fallbackId`.
 */
export function resolveLocalizedText(
  map: LocalizedTextMap | undefined | null,
  uiLang: LangCode,
  defaultLang: LangCode,
  fallbackId: string,
): string {
  if (!map) {
    return fallbackId;
  }

  const candidates = [uiLang, defaultLang, 'en'];
  for (const lang of candidates) {
    const match = pickNonEmpty(map, lang);
    if (match !== undefined) {
      return match;
    }
  }

  for (const key of Object.keys(map)) {
    const match = pickNonEmpty(map, key);
    if (match !== undefined) {
      return match;
    }
  }

  return fallbackId;
}
