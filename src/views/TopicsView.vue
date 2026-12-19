<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EmptyState from '@/components/feedback/EmptyState.vue';
import ErrorState from '@/components/feedback/ErrorState.vue';
import LoadingState from '@/components/feedback/LoadingState.vue';
import TopicCard from '@/components/topics/TopicCard.vue';
import { useI18n } from '@/i18n/messages';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';

const router = useRouter();
const topicsStore = useTopicsStore();
const progressStore = useProgressStore();
const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const isLoading = computed(
  () => topicsStore.status === 'loading' || (!topicsStore.registry && topicsStore.status === 'idle'),
);

const hasError = computed(
  () => !topicsStore.registry && topicsStore.status === 'error',
);

const topics = computed(() => topicsStore.registry?.topics ?? []);

const isEmpty = computed(
  () => topicsStore.registry !== null && topics.value.length === 0,
);

const defaultLang = computed(() => topicsStore.registry?.defaultSourceLang ?? 'en');

onMounted(() => {
  if (!topicsStore.registry) {
    void topicsStore.loadRegistry();
  }
});

function handleRetry(): void {
  void topicsStore.loadRegistry();
}

function handleSelectTopic(topicId: string): void {
  void router.push(`/topics/${topicId}`);
}
</script>

<template>
  <section
    class="topics-view"
    aria-labelledby="topics-view-heading"
  >
    <header class="topics-view__header">
      <h1
        id="topics-view-heading"
        class="topics-view__title"
      >
        {{ t('topics.title') }}
      </h1>
      <p class="topics-view__subtitle">
        {{ t('topics.subtitle') }}
      </p>
    </header>

    <LoadingState v-if="isLoading" />

    <ErrorState
      v-else-if="hasError"
      :message="topicsStore.error?.message"
      @retry="handleRetry"
    />

    <EmptyState v-else-if="isEmpty" />

    <div
      v-else
      class="topics-view__grid"
    >
      <TopicCard
        v-for="topic in topics"
        :key="topic.id"
        :topic="topic"
        :saved-index="progressStore.getClampedIndex(topic.id, topic.wordCount)"
        :default-lang="defaultLang"
        @select="handleSelectTopic"
      />
    </div>
  </section>
</template>

<style scoped>
.topics-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  min-width: 0;
}

.topics-view__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.topics-view__title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  color: var(--color-text);
}

.topics-view__subtitle {
  margin: 0;
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  color: var(--color-text-muted);
}

.topics-view__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  width: 100%;
}

@media (min-width: 640px) {
  .topics-view__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }
}

@media (min-width: 1024px) {
  .topics-view__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
