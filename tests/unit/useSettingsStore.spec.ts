import { describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/data/storage';
import { useSettingsStore } from '@/stores/useSettingsStore';

describe('useSettingsStore', () => {
  it('initializes safe defaults when storage is empty', () => {
    const store = useSettingsStore();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');
    expect(store.uiLang).toBe('uk');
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

  it('falls back to safe defaults on invalid theme, identical source/target, or unsupported language codes', () => {
    localStorage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({
        sourceLang: 'fr',
        targetLang: 'es',
        uiLang: 'it',
        theme: 'midnight',
      }),
    );

    const store = useSettingsStore();

    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');
    expect(store.uiLang).toBe('uk');
    expect(store.theme).toBe('system');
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
      uiLang: 'uk',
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
    const store = useSettingsStore();

    store.setUiLang('en');
    store.setTheme('dark');
    expect(store.uiLang).toBe('en');
    expect(store.theme).toBe('dark');

    // Unsupported values should be ignored
    store.setUiLang('fr');
    store.setSourceLang('es');
    store.setTargetLang('pt');
    expect(store.uiLang).toBe('en');
    expect(store.sourceLang).toBe('de');
    expect(store.targetLang).toBe('uk');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted).toEqual({
      sourceLang: 'de',
      targetLang: 'uk',
      uiLang: 'en',
      theme: 'dark',
    });
  });
});
