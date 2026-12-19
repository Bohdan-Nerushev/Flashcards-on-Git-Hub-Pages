import { ref } from 'vue';
import { defineStore } from 'pinia';
import { readStorage, STORAGE_KEYS, writeStorage } from '@/data/storage';
import type { ProgressMap, TopicProgress } from '@/types/models';

/**
 * Clamps a saved card index into the valid `[0, totalWords - 1]` range.
 * Returns `0` for empty/invalid decks or negative/non-finite indices.
 */
export function clampIndex(savedIndex: number, totalWords: number): number {
  if (!Number.isFinite(totalWords) || totalWords <= 0) {
    return 0;
  }
  if (!Number.isFinite(savedIndex) || savedIndex < 0) {
    return 0;
  }
  const maxIndex = Math.floor(totalWords) - 1;
  return Math.min(Math.floor(savedIndex), maxIndex);
}

function isValidTopicProgress(value: unknown): value is TopicProgress {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.currentIndex === 'number' &&
    Number.isFinite(record.currentIndex) &&
    typeof record.updatedAt === 'number' &&
    Number.isFinite(record.updatedAt)
  );
}

function sanitizeProgressMap(raw: unknown): ProgressMap {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }

  const result: ProgressMap = {};
  for (const [topicId, entry] of Object.entries(raw)) {
    if (topicId.trim().length > 0 && isValidTopicProgress(entry)) {
      result[topicId] = {
        currentIndex: entry.currentIndex,
        updatedAt: entry.updatedAt,
      };
    }
  }
  return result;
}

/**
 * Pinia Setup Store managing per-topic sequential study progress in localStorage.
 */
export const useProgressStore = defineStore('progress', () => {
  const progressByTopic = ref<ProgressMap>(
    sanitizeProgressMap(readStorage<unknown>(STORAGE_KEYS.PROGRESS, {})),
  );

  function persist(): void {
    writeStorage<ProgressMap>(STORAGE_KEYS.PROGRESS, progressByTopic.value);
  }

  function getTopicProgress(topicId: string): TopicProgress | undefined {
    return progressByTopic.value[topicId];
  }

  function getClampedIndex(topicId: string, totalWords: number): number {
    const entry = progressByTopic.value[topicId];
    return clampIndex(entry ? entry.currentIndex : 0, totalWords);
  }

  function setTopicProgress(
    topicId: string,
    currentIndex: number,
    updatedAt: number = Date.now(),
  ): void {
    if (topicId.trim().length === 0) {
      return;
    }
    const normalizedIndex =
      Number.isFinite(currentIndex) && currentIndex >= 0 ? Math.floor(currentIndex) : 0;
    progressByTopic.value[topicId] = {
      currentIndex: normalizedIndex,
      updatedAt,
    };
    persist();
  }

  function resetTopicProgress(topicId: string): void {
    setTopicProgress(topicId, 0);
  }

  return {
    progressByTopic,
    getTopicProgress,
    getClampedIndex,
    setTopicProgress,
    resetTopicProgress,
  };
});
