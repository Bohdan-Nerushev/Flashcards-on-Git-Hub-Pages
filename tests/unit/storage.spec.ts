import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStorage, STORAGE_KEYS, writeStorage } from '@/data/storage';

describe('storage wrapper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports versioned storage keys', () => {
    expect(STORAGE_KEYS.SETTINGS).toBe('flashcards:v1:settings');
    expect(STORAGE_KEYS.PROGRESS).toBe('flashcards:v1:progress');
  });

  it('reads and writes valid JSON payloads under settings and progress keys', () => {
    const settings = { sourceLang: 'de', targetLang: 'uk', uiLang: 'uk', theme: 'dark' };
    const progress = { 'everyday-objects': { currentIndex: 4, updatedAt: '2026-01-01T00:00:00.000Z' } };

    expect(writeStorage(STORAGE_KEYS.SETTINGS, settings)).toBe(true);
    expect(writeStorage(STORAGE_KEYS.PROGRESS, progress)).toBe(true);

    expect(readStorage(STORAGE_KEYS.SETTINGS, null)).toEqual(settings);
    expect(readStorage(STORAGE_KEYS.PROGRESS, {})).toEqual(progress);
  });

  it('returns fallback when key is absent or contains corrupted/non-JSON strings', () => {
    const fallback = { theme: 'system' };

    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback)).toEqual(fallback);

    localStorage.setItem(STORAGE_KEYS.SETTINGS, '{not-valid-json');
    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback)).toEqual(fallback);

    localStorage.setItem(STORAGE_KEYS.SETTINGS, '');
    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback)).toEqual(fallback);
  });

  it('does not throw when localStorage.getItem throws SecurityError', () => {
    const fallback = { theme: 'system' };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(() => readStorage(STORAGE_KEYS.SETTINGS, fallback)).not.toThrow();
    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback)).toEqual(fallback);
  });

  it('does not throw and returns false when localStorage.setItem throws SecurityError or QuotaExceededError', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    expect(writeStorage(STORAGE_KEYS.SETTINGS, { theme: 'light' })).toBe(false);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    expect(writeStorage(STORAGE_KEYS.PROGRESS, { topic: { currentIndex: 1 } })).toBe(false);
  });

  it('discards payloads failing a caller-provided shape validator and returns fallback', () => {
    interface SampleSettings {
      theme: 'light' | 'dark' | 'system';
    }
    const isSampleSettings = (value: unknown): value is SampleSettings => {
      if (typeof value !== 'object' || value === null) {
        return false;
      }
      const record = value as Record<string, unknown>;
      return record.theme === 'light' || record.theme === 'dark' || record.theme === 'system';
    };

    const fallback: SampleSettings = { theme: 'system' };

    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ theme: 'invalid-theme' }));
    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback, isSampleSettings)).toEqual(fallback);

    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ theme: 'dark' }));
    expect(readStorage(STORAGE_KEYS.SETTINGS, fallback, isSampleSettings)).toEqual({ theme: 'dark' });
  });
});
