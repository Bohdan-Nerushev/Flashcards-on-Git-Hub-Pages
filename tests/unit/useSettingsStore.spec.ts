import { describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/data/storage';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';

describe('useSettingsStore', () => {
  it('initializes safe defaults when storage is empty', () => {
    const store = useSettingsStore();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');
    expect(store.uiLang).toBe('en');
    expect(store.theme).toBe('system');
  });

  it('hydrates valid saved settings from flashcards:v1:settings', () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'en',
        targetLang: 'de',
        uiLang: 'en',
        theme: 'dark',
      }),
    );

    const store = useSettingsStore();

    expect(store.sourceLang).toBe('en');
    expect(store.targetLang).toBe('de');
    expect(store.uiLang).toBe('en');
    expect(store.theme).toBe('dark');
  });

  it('falls back to safe defaults on invalid theme, empty/unsupported language codes, or registry-rejected study languages', () => {
    const topicsStore = useTopicsStore();
    topicsStore.registry = {
      schemaVersion: 1,
      defaultSourceLang: 'de',
      defaultTargetLang: 'uk',
      supportedLanguages: [
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
        { code: 'en', name: 'English', nativeName: 'English' },
      ],
      topics: [],
    };

    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'fr',
        targetLang: '   ',
        uiLang: 'it',
        theme: 'midnight',
      }),
    );

    const store = useSettingsStore();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');
    expect(store.uiLang).toBe('en');
    expect(store.theme).toBe('system');
  });

  it('accepts new study languages (e.g. pl, fr) in hydration and setters', () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'pl',
        targetLang: 'uk',
        uiLang: 'en',
        theme: 'light',
      }),
    );

    const topicsStore = useTopicsStore();
    topicsStore.registry = {
      schemaVersion: 1,
      defaultSourceLang: 'de',
      defaultTargetLang: 'uk',
      supportedLanguages: [
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
        { code: 'en', name: 'English', nativeName: 'English' },
        { code: 'pl', name: 'Polish', nativeName: 'Polski' },
        { code: 'fr', name: 'French', nativeName: 'Français' },
      ],
      topics: [],
    };

    const store = useSettingsStore();
    expect(store.sourceLang).toBe('pl');
    expect(store.targetLang).toBe('uk');

    store.setTargetLang('fr');
    expect(store.targetLang).toBe('fr');

    store.setSourceLang('de');
    expect(store.sourceLang).toBe('de');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted.sourceLang).toBe('de');
    expect(persisted.targetLang).toBe('fr');
  });

  it('falls back sourceLang/targetLang to defaults when stored sourceLang equals targetLang', () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'en',
        targetLang: 'en',
        uiLang: 'de',
        theme: 'light',
      }),
    );

    const store = useSettingsStore();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');
    expect(store.uiLang).toBe('de');
    expect(store.theme).toBe('light');
  });

  it('swaps sourceLang and targetLang and persists immediately on swapDirection()', () => {
    const store = useSettingsStore();

    store.swapDirection();

    expect(store.sourceLang).toBe('uk');
    expect(store.targetLang).toBe('de');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted).toEqual({
      sourceLang: 'uk',
      targetLang: 'de',
      uiLang: 'en',
      theme: 'system',
    });
  });

  it('automatically swaps languages when selecting sourceLang equal to targetLang and vice versa', () => {
    const store = useSettingsStore();

    // Default is de -> uk. Selecting sourceLang = 'uk' should swap to uk -> de.
    store.setSourceLang('uk');
    expect(store.sourceLang).toBe('uk');
    expect(store.targetLang).toBe('de');

    // Now uk -> de. Selecting targetLang = 'uk' should swap back to de -> uk.
    store.setTargetLang('uk');
    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted.sourceLang).toBe('de');
    expect(persisted.targetLang).toBe('uk');
  });

  it('updates uiLang and theme and persists immediately while ignoring unsupported values', () => {
    const topicsStore = useTopicsStore();
    topicsStore.registry = {
      schemaVersion: 1,
      defaultSourceLang: 'de',
      defaultTargetLang: 'uk',
      supportedLanguages: [
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
        { code: 'en', name: 'English', nativeName: 'English' },
      ],
      topics: [],
    };

    const store = useSettingsStore();

    store.setUiLang('uk');
    store.setTheme('dark');
    expect(store.uiLang).toBe('uk');
    expect(store.theme).toBe('dark');

    // Unsupported UI language, empty study language, and languages absent from registry should be ignored
    store.setUiLang('fr');
    store.setSourceLang('');
    store.setSourceLang('es');
    store.setTargetLang('pt');
    expect(store.uiLang).toBe('uk');
    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted).toEqual({
      sourceLang: 'de',
      targetLang: 'uk',
      uiLang: 'uk',
      theme: 'dark',
    });
  });

  it('reconciles outdated or removed study language codes once topicsStore.registry loads', async () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'fr',
        targetLang: 'uk',
        uiLang: 'uk',
        theme: 'system',
      }),
    );

    const topicsStore = useTopicsStore();
    const store = useSettingsStore();

    // Before registry loads, 'fr' is accepted as a non-empty LangCode
    expect(store.sourceLang).toBe('fr');
    expect(store.targetLang).toBe('uk');

    // Once registry loads without 'fr', sourceLang falls back to registry.defaultSourceLang
    topicsStore.registry = {
      schemaVersion: 1,
      defaultSourceLang: 'de',
      defaultTargetLang: 'uk',
      supportedLanguages: [
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
        { code: 'en', name: 'English', nativeName: 'English' },
      ],
      topics: [],
    };
    await Promise.resolve();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted.sourceLang).toBe('de');
    expect(persisted.targetLang).toBe('uk');
  });
});
