import { ref } from 'vue';
import { defineStore } from 'pinia';
import { fetchTopicData, fetchTopicsRegistry } from '@/data/repository';
import type { TopicData, TopicsRegistry } from '@/types/models';

export type TopicsStoreStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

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
  const status = ref<TopicsStoreStatus>('idle');
  const error = ref<Error | null>(null);
  const lastAction = ref<LastLoadAction | null>(null);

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
    lastAction.value = { type: 'registry' };
    status.value = 'loading';
    error.value = null;

    try {
      const data = await fetchTopicsRegistry();
      registry.value = data;
      status.value = data.topics.length === 0 ? 'empty' : 'ready';
      return data;
    } catch (err) {
      error.value = toError(err);
      status.value = 'error';
      return null;
    }
  }

  async function loadTopic(topicId: string): Promise<TopicData | null> {
    lastAction.value = { type: 'topic', topicId };
    status.value = 'loading';
    error.value = null;

    const meta = registry.value?.topics.find((topic) => topic.id === topicId);
    const fileOrId = meta?.file ?? topicId;

    try {
      const data = await fetchTopicData(fileOrId);
      topicsById.value[topicId] = data;
      reconcileWordCount(topicId, data.words.length);
      status.value = data.words.length === 0 ? 'empty' : 'ready';
      return data;
    } catch (err) {
      error.value = toError(err);
      status.value = 'error';
      return null;
    }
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
    status,
    error,
    loadRegistry,
    loadTopic,
    retry,
    reconcileWordCount,
  };
});
