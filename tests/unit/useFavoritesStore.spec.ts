import { computed } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/data/storage';
import { sanitizeFavoritesMap, useFavoritesStore } from '@/stores/useFavoritesStore';

describe('sanitizeFavoritesMap', () => {
  it('returns an empty object for non-plain objects', () => {
    expect(sanitizeFavoritesMap(null)).toEqual({});
    expect(sanitizeFavoritesMap(undefined)).toEqual({});
    expect(sanitizeFavoritesMap('invalid')).toEqual({});
    expect(sanitizeFavoritesMap(123)).toEqual({});
    expect(sanitizeFavoritesMap(['a', 'b'])).toEqual({});
  });

  it('recovers valid entries while dropping non-array values, empty strings, and duplicate wordIds', () => {
    const corrupted: unknown = {
      '': ['word-1'],
      '   ': ['word-2'],
      'not-an-array': 'word-3',
      'null-value': null,
      'only-invalid': ['', '   ', 42, null],
      'everyday-objects': ['der-tisch', '', 'das-buch', 'der-tisch', 123, '   ', 'der-stuhl'],
    };

    expect(sanitizeFavoritesMap(corrupted)).toEqual({
      'everyday-objects': ['der-tisch', 'das-buch', 'der-stuhl'],
    });
  });

  it('rejects prototype-pollution keys and reserved "favorites" key', () => {
    const payload = JSON.parse(
      '{"__proto__": ["w1"], "constructor": ["w2"], "prototype": ["w3"], "favorites": ["w4"], "everyday-objects": ["w5"]}',
    ) as unknown;

    const sanitized = sanitizeFavoritesMap(payload);
    expect(sanitized).toEqual({ 'everyday-objects': ['w5'] });
    expect(Object.hasOwn(sanitized, '__proto__')).toBe(false);
    expect(Object.hasOwn(sanitized, 'favorites')).toBe(false);
    expect(Object.hasOwn(sanitized, 'constructor')).toBe(false);
    expect(Object.hasOwn(sanitized, 'prototype')).toBe(false);
  });
});

describe('useFavoritesStore', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores sanitized favorites from localStorage on initialization', () => {
    localStorage.setItem(
      STORAGE_KEYS.FAVORITES,
      JSON.stringify({
        'everyday-objects': ['der-tisch', 'der-tisch', ''],
        'bad-topic': 'not-an-array',
      }),
    );

    const store = useFavoritesStore();

    expect(store.favoriteCount).toBe(1);
    expect(store.favoriteTopicIds).toEqual(['everyday-objects']);
    expect(store.isFavorite('everyday-objects', 'der-tisch')).toBe(true);
    expect(store.getTopicFavoriteIds('everyday-objects')).toEqual(['der-tisch']);
    expect(store.getTopicFavoriteIds('unknown')).toEqual([]);
  });

  it('toggleFavorite adds, removes, and deletes topicId key when array becomes empty', () => {
    const store = useFavoritesStore();

    expect(store.toggleFavorite('everyday-objects', 'der-tisch')).toBe(true);
    expect(store.toggleFavorite('everyday-objects', 'das-buch')).toBe(true);
    expect(store.toggleFavorite('common-verbs', 'gehen')).toBe(true);

    expect(store.favoriteCount).toBe(3);
    expect(store.favoriteTopicIds).toEqual(['everyday-objects', 'common-verbs']);
    expect(store.isFavorite('everyday-objects', 'der-tisch')).toBe(true);
    expect(store.getTopicFavoriteIds('everyday-objects')).toEqual(['der-tisch', 'das-buch']);

    // Remove first word from everyday-objects
    expect(store.toggleFavorite('everyday-objects', 'der-tisch')).toBe(false);
    expect(store.favoriteCount).toBe(2);
    expect(store.isFavorite('everyday-objects', 'der-tisch')).toBe(false);
    expect(store.getTopicFavoriteIds('everyday-objects')).toEqual(['das-buch']);

    // Remove last word from everyday-objects -> topicId key must be deleted
    expect(store.toggleFavorite('everyday-objects', 'das-buch')).toBe(false);
    expect(store.favoriteCount).toBe(1);
    expect(store.favoriteTopicIds).toEqual(['common-verbs']);
    expect(store.favoritesByTopic['everyday-objects']).toBeUndefined();

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) ?? '{}');
    expect(persisted).toEqual({ 'common-verbs': ['gehen'] });
    expect('everyday-objects' in persisted).toBe(false);
  });

  it('getTopicFavoriteIds returns a defensive copy without mutating stored favorites', () => {
    const store = useFavoritesStore();
    store.toggleFavorite('everyday-objects', 'der-tisch');

    const copy = store.getTopicFavoriteIds('everyday-objects');
    copy.push('mutated-id');

    expect(store.getTopicFavoriteIds('everyday-objects')).toEqual(['der-tisch']);
    expect(store.favoriteCount).toBe(1);
  });

  it('ignores empty, whitespace-only, prototype-pollution, or reserved "favorites" keys', () => {
    const store = useFavoritesStore();

    expect(store.toggleFavorite('', 'der-tisch')).toBe(false);
    expect(store.toggleFavorite('everyday-objects', '   ')).toBe(false);
    expect(store.toggleFavorite('favorites', 'der-tisch')).toBe(false);
    expect(store.toggleFavorite('__proto__', 'der-tisch')).toBe(false);
    expect(store.toggleFavorite('constructor', 'der-tisch')).toBe(false);
    expect(store.toggleFavorite('prototype', 'der-tisch')).toBe(false);
    expect(store.isFavorite('favorites', 'der-tisch')).toBe(false);
    expect(store.getTopicFavoriteIds('constructor')).toEqual([]);
    expect(store.favoriteCount).toBe(0);
    expect(store.favoriteTopicIds).toEqual([]);
  });

  it('recovers cleanly when localStorage contains invalid JSON', () => {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, '{not-valid-json');

    const store = useFavoritesStore();
    expect(store.favoriteCount).toBe(0);
    expect(store.favoriteTopicIds).toEqual([]);
  });

  it('reactively updates computed isFavorite when toggling a previously unseen topicId', () => {
    const store = useFavoritesStore();
    const isFav = computed(() => store.isFavorite('everyday-objects', 'der-tisch'));

    expect(isFav.value).toBe(false);
    store.toggleFavorite('everyday-objects', 'der-tisch');
    expect(isFav.value).toBe(true);
    store.toggleFavorite('everyday-objects', 'der-tisch');
    expect(isFav.value).toBe(false);
  });

  it('falls back to in-memory state when localStorage throws SecurityError or QuotaExceededError', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    const store = useFavoritesStore();

    expect(store.favoriteCount).toBe(0);
    expect(() => store.toggleFavorite('everyday-objects', 'der-tisch')).not.toThrow();
    expect(store.isFavorite('everyday-objects', 'der-tisch')).toBe(true);
    expect(store.favoriteCount).toBe(1);
  });
});
