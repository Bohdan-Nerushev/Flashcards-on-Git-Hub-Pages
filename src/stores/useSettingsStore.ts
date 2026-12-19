import { ref } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, STORAGE_KEYS, writeStorage } from '@/data/storage';
import type { LangCode, ThemeMode, UserSettings } from '@/types/models';

const SUPPORTED_LANGS: readonly LangCode[] = ['de', 'uk', 'en'];
const SUPPORTED_THEMES: readonly ThemeMode[] = ['system', 'light', 'dark'];

export const DEFAULT_SETTINGS: Readonly<UserSettings> = {
  sourceLang: 'de',
  targetLang: 'uk',
  uiLang: 'uk',
  theme: 'system',
};

function isSupportedLang(value: unknown): value is LangCode {
  return typeof value === 'string' && SUPPORTED_LANGS.includes(value);
}

function isSupportedTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && SUPPORTED_THEMES.includes(value as ThemeMode);
}

function sanitizeSettings(raw: unknown): UserSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const record = raw as Record<string, unknown>;
  let sourceLang = isSupportedLang(record.sourceLang)
    ? record.sourceLang
    : DEFAULT_SETTINGS.sourceLang;
  let targetLang = isSupportedLang(record.targetLang)
    ? record.targetLang
    : DEFAULT_SETTINGS.targetLang;

  if (sourceLang === targetLang) {
    sourceLang = DEFAULT_SETTINGS.sourceLang;
    targetLang = DEFAULT_SETTINGS.targetLang;
  }

  return {
    sourceLang,
    targetLang,
    uiLang: isSupportedLang(record.uiLang) ? record.uiLang : DEFAULT_SETTINGS.uiLang,
    theme: isSupportedTheme(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
  };
}

/**
 * Pinia Setup Store managing persisted study language pair, UI language, and theme.
 */
export const useSettingsStore = defineStore('settings', () => {
  const initial = sanitizeSettings(readStorage<unknown>(STORAGE_KEYS.SETTINGS, null));

  const sourceLang = ref<LangCode>(initial.sourceLang);
  const targetLang = ref<LangCode>(initial.targetLang);
  const uiLang = ref<LangCode>(initial.uiLang);
  const theme = ref<ThemeMode>(initial.theme);

  function persist(): void {
    writeStorage<UserSettings>(STORAGE_KEYS.SETTINGS, {
      sourceLang: sourceLang.value,
      targetLang: targetLang.value,
      uiLang: uiLang.value,
      theme: theme.value,
    });
  }

  function swapDirection(): void {
    const previousSource = sourceLang.value;
    sourceLang.value = targetLang.value;
    targetLang.value = previousSource;
    persist();
  }

  function setSourceLang(lang: LangCode): void {
    if (!isSupportedLang(lang) || lang === sourceLang.value) {
      return;
    }
    if (lang === targetLang.value) {
      swapDirection();
      return;
    }
    sourceLang.value = lang;
    persist();
  }

  function setTargetLang(lang: LangCode): void {
    if (!isSupportedLang(lang) || lang === targetLang.value) {
      return;
    }
    if (lang === sourceLang.value) {
      swapDirection();
      return;
    }
    targetLang.value = lang;
    persist();
  }

  function setUiLang(lang: LangCode): void {
    if (!isSupportedLang(lang) || lang === uiLang.value) {
      return;
    }
    uiLang.value = lang;
    persist();
  }

  function setTheme(nextTheme: ThemeMode): void {
    if (!isSupportedTheme(nextTheme) || nextTheme === theme.value) {
      return;
    }
    theme.value = nextTheme;
    persist();
  }

  return {
    sourceLang,
    targetLang,
    uiLang,
    theme,
    swapDirection,
    setSourceLang,
    setTargetLang,
    setUiLang,
    setTheme,
  };
});
