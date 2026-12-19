<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import DirectionToggle from '@/components/study/DirectionToggle.vue';
import FlashcardItem from '@/components/study/FlashcardItem.vue';
import ProgressBar from '@/components/study/ProgressBar.vue';
import SessionComplete from '@/components/study/SessionComplete.vue';
import StudyControls from '@/components/study/StudyControls.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import ErrorState from '@/components/feedback/ErrorState.vue';
import LoadingState from '@/components/feedback/LoadingState.vue';
import { useStudySession, type CardFaceDescriptor } from '@/composables/useStudySession';
import { resolveLocalizedText, useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';

const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [contenteditable="true"]';
const EDITABLE_SELECTOR = 'input, select, textarea, [contenteditable="true"]';

const route = useRoute();
const router = useRouter();
const topicsStore = useTopicsStore();
const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const topicId = computed(() => {
  const raw = route.params.topicId;
  return Array.isArray(raw) ? (raw[0] ?? '') : String(raw ?? '');
});

const topicMeta = computed(() =>
  topicsStore.registry?.topics.find((topic) => topic.id === topicId.value),
);

const topicTitle = computed(() =>
  resolveLocalizedText(
    topicMeta.value?.title,
    settingsStore.uiLang,
    topicsStore.registry?.defaultSourceLang ?? settingsStore.sourceLang,
    topicId.value,
  ),
);

const currentTopic = computed(() => topicsStore.topicsById[topicId.value] ?? null);
const words = computed(() => currentTopic.value?.words ?? []);

function scheduleTransitionRestore(restore: () => void): void {
  void nextTick(() => {
    window.requestAnimationFrame(() => {
      restore();
    });
  });
}

const session = useStudySession(topicId, words, { scheduleTransitionRestore });

const isLoading = computed(
  () => topicsStore.status === 'loading' || topicsStore.status === 'idle',
);
const isError = computed(() => topicsStore.status === 'error');
const isEmpty = computed(
  () =>
    topicsStore.status === 'empty' ||
    (topicsStore.status === 'ready' && words.value.length === 0),
);
const isReady = computed(() => topicsStore.status === 'ready' && words.value.length > 0);

function formatFaceAnnouncement(face: CardFaceDescriptor): string {
  if (face.isMissing || !face.translation) {
    return t('study.missingTranslation', { lang: face.lang.toUpperCase() });
  }
  return [face.translation.article, face.translation.text].filter(Boolean).join(' ');
}

const liveAnnouncement = computed(() => {
  if (!isReady.value) {
    return '';
  }
  if (session.isCompleted.value) {
    return `${t('study.completedTitle')} ${t('study.completedMessage', { total: session.total.value })}`;
  }
  const activeFace = session.isFlipped.value ? session.backFace.value : session.frontFace.value;
  const progress = t('study.progress', {
    current: session.position.value,
    total: session.total.value,
  });
  return `${progress}, ${activeFace.lang.toUpperCase()}: ${formatFaceAnnouncement(activeFace)}`;
});

function goToTopics(): void {
  void router.push('/');
}

function handleRetry(): void {
  void topicsStore.retry();
}

function isDialogOpen(): boolean {
  return document.querySelector('[role="dialog"]') !== null;
}

function matchesSelector(target: EventTarget | null, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null;
}

function handleKeydown(event: KeyboardEvent): void {
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isDialogOpen() ||
    !isReady.value ||
    session.isCompleted.value
  ) {
    return;
  }

  if (event.key === ' ' || event.key === 'Enter') {
    if (matchesSelector(event.target, INTERACTIVE_SELECTOR)) {
      return;
    }
    event.preventDefault();
    session.flip();
    return;
  }

  if (matchesSelector(event.target, EDITABLE_SELECTOR)) {
    return;
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    session.next();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    session.previous();
  }
}

watch(
  topicId,
  (nextTopicId) => {
    if (nextTopicId) {
      void topicsStore.loadTopic(nextTopicId);
    }
  },
  { immediate: true },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <section class="study-view">
    <header class="study-view__header">
      <RouterLink
        to="/"
        class="study-view__back touch-target"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M15 18l-6-6 6-6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ t('study.back') }}</span>
      </RouterLink>

      <h1 class="study-view__title">
        {{ topicTitle }}
      </h1>

      <DirectionToggle
        v-if="isReady && !session.isCompleted.value"
        :source-lang="settingsStore.sourceLang"
        :target-lang="settingsStore.targetLang"
        @swap="settingsStore.swapDirection()"
      />
    </header>

    <LoadingState v-if="isLoading" />

    <ErrorState
      v-else-if="isError"
      :message="topicsStore.error?.message"
      :show-back="true"
      @retry="handleRetry"
      @back="goToTopics"
    />

    <EmptyState
      v-else-if="isEmpty"
      :action-label="t('study.back')"
      @action="goToTopics"
    />

    <div
      v-else-if="session.isCompleted.value"
      class="study-view__stage"
    >
      <SessionComplete
        :topic-title="topicTitle"
        :total-cards="session.total.value"
        @restart="session.restart()"
      />
    </div>

    <div
      v-else
      class="study-view__stage"
    >
      <ProgressBar
        :current="session.position.value"
        :total="session.total.value"
      />

      <FlashcardItem
        :front="session.frontFace.value"
        :back="session.backFace.value"
        :is-flipped="session.isFlipped.value"
        :suppress-transition="session.suppressFlipTransition.value"
        @flip="session.flip()"
      />

      <StudyControls
        :can-go-previous="session.canGoPrevious.value"
        :is-shuffled="session.isShuffled.value"
        :is-last-card="session.isLastCard.value"
        @previous="session.previous()"
        @next="session.next()"
        @toggle-shuffle="session.toggleShuffle()"
      />
    </div>

    <div
      class="sr-only"
      aria-live="polite"
      aria-atomic="true"
    >
      {{ liveAnnouncement }}
    </div>
  </section>
</template>

<style scoped>
.study-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  max-width: var(--card-max-width);
  margin-inline: auto;
}

.study-view__header {
  display: grid;
  grid-template-columns: auto auto;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.study-view__back {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.study-view__back:hover {
  color: var(--color-text);
  background-color: var(--color-surface-muted);
}

.study-view__back:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.study-view__title {
  grid-column: 1 / -1;
  order: 3;
  margin: 0;
  color: var(--color-text);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  text-align: center;
}

@media (min-width: 640px) {
  .study-view__header {
    display: flex;
    flex-wrap: nowrap;
  }

  .study-view__title {
    order: 0;
    flex: 1 1 auto;
  }
}

.study-view__stage {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
