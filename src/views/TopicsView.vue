<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EmptyState from '@/components/feedback/EmptyState.vue';
import ErrorState from '@/components/feedback/ErrorState.vue';
import LoadingState from '@/components/feedback/LoadingState.vue';
import TopicCard from '@/components/topics/TopicCard.vue';
import { MESSAGES, useI18n } from '@/i18n/messages';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import { FAVORITES_TOPIC_ID, type TopicMeta } from '@/types/models';

const router = useRouter();
const topicsStore = useTopicsStore();
const favoritesStore = useFavoritesStore();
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

const favoritesTopic = computed<TopicMeta>(() => ({
  id: FAVORITES_TOPIC_ID,
  title: {
    uk: MESSAGES.uk['favorites.title'],
    en: MESSAGES.en['favorites.title'],
    de: MESSAGES.de['favorites.title'],
  },
  description: {
    uk: MESSAGES.uk['favorites.subtitle'],
    en: MESSAGES.en['favorites.subtitle'],
    de: MESSAGES.de['favorites.subtitle'],
  },
  wordCount: favoritesStore.favoriteCount,
  file: '',
}));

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
        :topic="favoritesTopic"
        :saved-index="0"
        :default-lang="defaultLang"
        @select="handleSelectTopic"
      />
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

@media (min-width: 1200px) {
  .topics-view__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
