import { ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, STORAGE_KEYS, writeStorage } from '@/data/storage';
import { SUPPORTED_UI_LANGS } from '@/i18n/messages';
import { useTopicsStore } from '@/stores/useTopicsStore';
import type {
  LangCode,
  LanguageMeta,
  ThemeMode,
  TopicsRegistry,
  UserSettings,
} from '@/types/models';

const SUPPORTED_THEMES: readonly ThemeMode[] = ['system', 'light', 'dark'];

export const DEFAULT_SETTINGS: Readonly<UserSettings> = {
  sourceLang: 'de',
  targetLang: 'uk',
  uiLang: 'uk',
  theme: 'system',
};

function isSupportedUiLang(value: unknown): value is LangCode {
  return typeof value === 'string' && (SUPPORTED_UI_LANGS as readonly string[]).includes(value);
}

function normalizeStudyLang(
  value: unknown,
  supportedLanguages?: readonly LanguageMeta[],
): LangCode | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (supportedLanguages && supportedLanguages.length > 0) {
    return supportedLanguages.some((lang) => lang.code === trimmed) ? trimmed : null;
  }
  return trimmed;
}

function isSupportedTheme(value: unknown): value is ThemeMode {
  return typeof value === 'string' && SUPPORTED_THEMES.includes(value as ThemeMode);
}

function sanitizeSettings(
  raw: unknown,
  supportedLanguages?: readonly LanguageMeta[],
): UserSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const record = raw as Record<string, unknown>;
  let sourceLang =
    normalizeStudyLang(record.sourceLang, supportedLanguages) ?? DEFAULT_SETTINGS.sourceLang;
  let targetLang =
    normalizeStudyLang(record.targetLang, supportedLanguages) ?? DEFAULT_SETTINGS.targetLang;

  if (sourceLang === targetLang) {
    sourceLang = DEFAULT_SETTINGS.sourceLang;
    targetLang = DEFAULT_SETTINGS.targetLang;
  }

  return {
    sourceLang,
    targetLang,
    uiLang: isSupportedUiLang(record.uiLang) ? record.uiLang : DEFAULT_SETTINGS.uiLang,
    theme: isSupportedTheme(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
  };
}

/**
 * Pinia Setup Store managing persisted study language pair, UI language, and theme.
 */
export const useSettingsStore = defineStore('settings', () => {
  const topicsStore = useTopicsStore();
  const initial = sanitizeSettings(
    readStorage<unknown>(STORAGE_KEYS.SETTINGS, null),
    topicsStore.registry?.supportedLanguages,
  );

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

  function reconcileWithRegistry(registry: TopicsRegistry): void {
    const supported = registry.supportedLanguages;
    let nextSource =
      normalizeStudyLang(sourceLang.value, supported) ?? registry.defaultSourceLang;
    let nextTarget =
      normalizeStudyLang(targetLang.value, supported) ?? registry.defaultTargetLang;

    if (nextSource === nextTarget) {
      nextSource = registry.defaultSourceLang;
      nextTarget = registry.defaultTargetLang;
    }

    if (nextSource === sourceLang.value && nextTarget === targetLang.value) {
      return;
    }

    sourceLang.value = nextSource;
    targetLang.value = nextTarget;
    persist();
  }

  watch(
    () => topicsStore.registry,
    (registry) => {
      if (registry) {
        reconcileWithRegistry(registry);
      }
    },
    { immediate: true },
  );

  function swapDirection(): void {
    const previousSource = sourceLang.value;
    sourceLang.value = targetLang.value;
    targetLang.value = previousSource;
    persist();
  }

  function updateStudyLang(which: 'source' | 'target', lang: LangCode): void {
    const normalized = normalizeStudyLang(lang, topicsStore.registry?.supportedLanguages);
    if (!normalized) {
      return;
    }
    const activeRef = which === 'source' ? sourceLang : targetLang;
    const otherRef = which === 'source' ? targetLang : sourceLang;
    if (normalized === activeRef.value) {
      return;
    }
    if (normalized === otherRef.value) {
      swapDirection();
      return;
    }
    activeRef.value = normalized;
    persist();
  }

  function setSourceLang(lang: LangCode): void {
    updateStudyLang('source', lang);
  }

  function setTargetLang(lang: LangCode): void {
    updateStudyLang('target', lang);
  }

  function setUiLang(lang: LangCode): void {
    if (!isSupportedUiLang(lang) || lang === uiLang.value) {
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
