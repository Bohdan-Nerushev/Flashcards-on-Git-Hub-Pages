import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { fetchTopicData, fetchTopicsRegistry } from '@/data/repository';
import type { TopicData, TopicsRegistry } from '@/types/models';

export type TopicsStoreStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export interface LoadMultipleTopicsResult {
  loadedIds: string[];
  failedIds: string[];
  firstError: Error | null;
}

type LastLoadAction =
  | { type: 'registry' }
  | { type: 'topic'; topicId: string };

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

/**
 * Pinia Setup Store managing the topics registry, loaded topic decks,
 * async loading/error status, and manifest wordCount reconciliation.
 */
export const useTopicsStore = defineStore('topics', () => {
  const registry = ref<TopicsRegistry | null>(null);
  const topicsById = ref<Record<string, TopicData>>({});
  const registryStatus = ref<TopicsStoreStatus>('idle');
  const registryError = ref<Error | null>(null);
  const topicStatus = ref<TopicsStoreStatus>('idle');
  const topicError = ref<Error | null>(null);
  const lastAction = ref<LastLoadAction | null>(null);

  let registryRequestGen = 0;
  let topicRequestGen = 0;

  const status = computed<TopicsStoreStatus>(() =>
    lastAction.value?.type === 'topic' ? topicStatus.value : registryStatus.value,
  );
  const error = computed<Error | null>(() =>
    lastAction.value?.type === 'topic' ? topicError.value : registryError.value,
  );

  function reconcileWordCount(topicId: string, actualCount: number): void {
    if (!registry.value) {
      return;
    }
    const meta = registry.value.topics.find((topic) => topic.id === topicId);
    if (meta && meta.wordCount !== actualCount) {
      meta.wordCount = actualCount;
    }
  }

  async function loadRegistry(): Promise<TopicsRegistry | null> {
    const requestGen = ++registryRequestGen;
    lastAction.value = { type: 'registry' };
    registryStatus.value = 'loading';
    registryError.value = null;

    try {
      const data = await fetchTopicsRegistry();
      if (requestGen !== registryRequestGen) {
        return null;
      }
      registry.value = data;
      registryStatus.value = data.topics.length === 0 ? 'empty' : 'ready';
      return data;
    } catch (err) {
      if (requestGen !== registryRequestGen) {
        return null;
      }
      registryError.value = toError(err);
      registryStatus.value = 'error';
      return null;
    }
  }

  async function loadTopic(topicId: string): Promise<TopicData | null> {
    const requestGen = ++topicRequestGen;
    lastAction.value = { type: 'topic', topicId };
    topicStatus.value = 'loading';
    topicError.value = null;

    const meta = registry.value?.topics.find((topic) => topic.id === topicId);
    const fileOrId = meta?.file ?? topicId;

    try {
      const data = await fetchTopicData(fileOrId);
      if (requestGen !== topicRequestGen) {
        return null;
      }
      topicsById.value[topicId] = data;
      reconcileWordCount(topicId, data.words.length);
      topicStatus.value = data.words.length === 0 ? 'empty' : 'ready';
      return data;
    } catch (err) {
      if (requestGen !== topicRequestGen) {
        return null;
      }
      topicError.value = toError(err);
      topicStatus.value = 'error';
      return null;
    }
  }

  async function fetchSingleTopicForBatch(topicId: string): Promise<string> {
    const meta = registry.value?.topics.find((topic) => topic.id === topicId);
    const fileOrId = meta?.file ?? topicId;
    const data = await fetchTopicData(fileOrId);
    topicsById.value[topicId] = data;
    reconcileWordCount(topicId, data.words.length);
    return topicId;
  }

  async function loadMultipleTopics(ids: readonly string[]): Promise<LoadMultipleTopicsResult> {
    const uniqueIds = [...new Set(ids.filter((id) => id.trim().length > 0))];
    const toFetch = uniqueIds.filter((id) => !Object.hasOwn(topicsById.value, id));
    const outcomes = await Promise.allSettled(toFetch.map(fetchSingleTopicForBatch));

    const failedSet = new Set<string>();
    let firstError: Error | null = null;
    outcomes.forEach((outcome, index) => {
      const topicId = toFetch[index];
      if (outcome.status === 'rejected' && topicId !== undefined) {
        if (failedSet.size === 0) {
          firstError = toError(outcome.reason);
        }
        failedSet.add(topicId);
        console.warn(`Failed to load topic "${topicId}":`, outcome.reason);
      }
    });

    return {
      loadedIds: uniqueIds.filter((id) => !failedSet.has(id)),
      failedIds: uniqueIds.filter((id) => failedSet.has(id)),
      firstError,
    };
  }

  async function retry(): Promise<void> {
    if (lastAction.value?.type === 'topic') {
      await loadTopic(lastAction.value.topicId);
      return;
    }
    await loadRegistry();
  }

  return {
    registry,
    topicsById,
    registryStatus,
    registryError,
    topicStatus,
    topicError,
    status,
    error,
    loadRegistry,
    loadTopic,
    loadMultipleTopics,
    retry,
    reconcileWordCount,
  };
});
