import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { isPlainRecord, readStorage, STORAGE_KEYS, writeStorage } from '@/data/storage';
import { FAVORITES_TOPIC_ID, type FavoritesMap } from '@/types/models';

const FORBIDDEN_TOPIC_KEYS = new Set(['__proto__', 'constructor', 'prototype', FAVORITES_TOPIC_ID]);

function isValidTopicKey(topicId: string): boolean {
  return topicId.trim().length > 0 && !FORBIDDEN_TOPIC_KEYS.has(topicId);
}

function sanitizeWordIdList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const valid = value.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0,
  );
  return [...new Set(valid)];
}

function getStoredIds(map: FavoritesMap, topicId: string): string[] | undefined {
  // Read property first so Vue's reactive Proxy tracks `topicId` even when absent.
  const ids = map[topicId];
  return Object.hasOwn(map, topicId) ? ids : undefined;
}

/**
 * Validates and normalizes a raw favorites payload, recovering valid entries
 * while dropping non-plain objects, forbidden/reserved keys, non-array values,
 * empty strings, and duplicates.
 */
export function sanitizeFavoritesMap(raw: unknown): FavoritesMap {
  if (!isPlainRecord(raw)) {
    return {};
  }

  const result: FavoritesMap = {};
  for (const [topicId, value] of Object.entries(raw)) {
    if (!isValidTopicKey(topicId)) {
      continue;
    }
    const validIds = sanitizeWordIdList(value);
    if (validIds.length > 0) {
      result[topicId] = validIds;
    }
  }

  return result;
}

/**
 * Pinia Setup Store managing per-topic favorited word IDs in localStorage.
 */
export const useFavoritesStore = defineStore('favorites', () => {
  const favoritesByTopic = ref<FavoritesMap>(
    sanitizeFavoritesMap(readStorage<unknown>(STORAGE_KEYS.FAVORITES, {})),
  );

  const favoriteCount = computed<number>(() =>
    Object.values(favoritesByTopic.value).reduce((sum, ids) => sum + ids.length, 0),
  );

  const favoriteTopicIds = computed<string[]>(() => Object.keys(favoritesByTopic.value));

  function persist(): void {
    writeStorage<FavoritesMap>(STORAGE_KEYS.FAVORITES, favoritesByTopic.value);
  }

  function readValidIds(topicId: string): string[] | undefined {
    return isValidTopicKey(topicId) ? getStoredIds(favoritesByTopic.value, topicId) : undefined;
  }

  function isFavorite(topicId: string, wordId: string): boolean {
    const ids = readValidIds(topicId);
    return ids ? ids.includes(wordId) : false;
  }

  function getTopicFavoriteIds(topicId: string): string[] {
    const ids = readValidIds(topicId);
    return ids ? [...ids] : [];
  }

  function toggleFavorite(topicId: string, wordId: string): boolean {
    if (!isValidTopicKey(topicId) || wordId.trim().length === 0) {
      return false;
    }

    const existing = getStoredIds(favoritesByTopic.value, topicId) ?? [];
    if (existing.includes(wordId)) {
      const next = existing.filter((id) => id !== wordId);
      if (next.length === 0) {
        delete favoritesByTopic.value[topicId];
      } else {
        favoritesByTopic.value[topicId] = next;
      }
      persist();
      return false;
    }

    favoritesByTopic.value[topicId] = [...existing, wordId];
    persist();
    return true;
  }

  return {
    favoritesByTopic,
    favoriteCount,
    favoriteTopicIds,
    isFavorite,
    getTopicFavoriteIds,
    toggleFavorite,
  };
});
