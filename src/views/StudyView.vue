<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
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
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore, type TopicsStoreStatus } from '@/stores/useTopicsStore';
import { FAVORITES_TOPIC_ID, type WordEntry } from '@/types/models';

const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [contenteditable="true"]';
const EDITABLE_SELECTOR = 'input, select, textarea, [contenteditable="true"]';

const route = useRoute();
const router = useRouter();
const topicsStore = useTopicsStore();
const favoritesStore = useFavoritesStore();
const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);
const openSettings = inject<(() => void) | null>('openSettings', null);

function handleOpenSettings(): void {
  openSettings?.();
}

const topicId = computed(() => {
  const raw = route.params.topicId;
  return Array.isArray(raw) ? (raw[0] ?? '') : String(raw ?? '');
});

const isFavoritesMode = computed(() => topicId.value === FAVORITES_TOPIC_ID);

interface FavoriteSnapshotItem {
  word: WordEntry;
  originTopicId: string;
}

const favoritesStatus = ref<TopicsStoreStatus>('idle');
const favoritesError = ref<Error | null>(null);
const favoritesSnapshotItems = ref<FavoriteSnapshotItem[]>([]);
let favoritesRequestGen = 0;

const topicMeta = computed(() =>
  topicsStore.registry?.topics.find((topic) => topic.id === topicId.value),
);

const topicTitle = computed(() => {
  if (isFavoritesMode.value) {
    return t('favorites.title');
  }
  return resolveLocalizedText(
    topicMeta.value?.title,
    settingsStore.uiLang,
    topicsStore.registry?.defaultSourceLang ?? settingsStore.sourceLang,
    topicId.value,
  );
});

const currentTopic = computed(() => topicsStore.topicsById[topicId.value] ?? null);
const words = computed(() =>
  isFavoritesMode.value
    ? favoritesSnapshotItems.value.map((item) => item.word)
    : (currentTopic.value?.words ?? []),
);

let rafIds: number[] = [];
let isUnmounted = false;

function clearPendingAnimationFrames(): void {
  for (const id of rafIds) {
    window.cancelAnimationFrame(id);
  }
  rafIds = [];
}

function scheduleTransitionRestore(restore: () => void): void {
  clearPendingAnimationFrames();
  void nextTick(() => {
    if (isUnmounted) {
      return;
    }
    const outerId = window.requestAnimationFrame(() => {
      if (isUnmounted) {
        return;
      }
      const innerId = window.requestAnimationFrame(() => {
        rafIds = [];
        if (!isUnmounted) {
          restore();
        }
      });
      rafIds = [innerId];
    });
    rafIds = [outerId];
  });
}

const session = useStudySession(topicId, words, {
  scheduleTransitionRestore,
  persistProgress: () => !isFavoritesMode.value,
});

const activeStatus = computed<TopicsStoreStatus>(() =>
  isFavoritesMode.value ? favoritesStatus.value : topicsStore.status,
);
const activeError = computed<Error | null>(() =>
  isFavoritesMode.value ? favoritesError.value : topicsStore.error,
);

const isLoading = computed(
  () => activeStatus.value === 'loading' || activeStatus.value === 'idle',
);
const isError = computed(() => activeStatus.value === 'error');
const isEmpty = computed(
  () =>
    activeStatus.value === 'empty' ||
    (activeStatus.value === 'ready' && words.value.length === 0),
);
const isReady = computed(() => activeStatus.value === 'ready' && words.value.length > 0);

const favoritesOriginByWord = computed(
  () =>
    new Map<WordEntry, string>(
      favoritesSnapshotItems.value.map((item) => [toRaw(item.word), item.originTopicId]),
    ),
);

const currentOriginTopicId = computed(() => {
  const word = session.currentWord.value;
  if (!word) {
    return '';
  }
  return isFavoritesMode.value
    ? (favoritesOriginByWord.value.get(toRaw(word)) ?? '')
    : topicId.value;
});

const currentFavoriteRef = computed(() => {
  const word = session.currentWord.value;
  const origin = currentOriginTopicId.value;
  return word && origin ? { origin, wordId: word.id } : null;
});

const isCurrentFavorite = computed(() =>
  currentFavoriteRef.value
    ? favoritesStore.isFavorite(currentFavoriteRef.value.origin, currentFavoriteRef.value.wordId)
    : false,
);

function handleToggleFavorite(): void {
  if (!currentFavoriteRef.value) {
    return;
  }
  favoritesStore.toggleFavorite(
    currentFavoriteRef.value.origin,
    currentFavoriteRef.value.wordId,
  );
}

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

async function loadTopicWithRegistry(nextTopicId: string): Promise<void> {
  if (!topicsStore.registry) {
    const registry = await topicsStore.loadRegistry();
    if (!registry || topicId.value !== nextTopicId) {
      return;
    }
  }
  await topicsStore.loadTopic(nextTopicId);
}

function failOrEmptyFavorites(status: 'empty' | 'error', err: Error | null = null): void {
  favoritesSnapshotItems.value = [];
  favoritesError.value = err;
  favoritesStatus.value = status;
}

function isStaleFavoritesRequest(requestGen: number, nextTopicId: string): boolean {
  return isUnmounted || requestGen !== favoritesRequestGen || topicId.value !== nextTopicId;
}

function assembleFavoritesDeck(favoriteTopicIds: readonly string[]): FavoriteSnapshotItem[] {
  const assembled: FavoriteSnapshotItem[] = [];

  for (const originTopicId of favoriteTopicIds) {
    const deck = topicsStore.topicsById[originTopicId];
    if (!deck) {
      continue;
    }
    const wordById = new Map<string, WordEntry>(deck.words.map((word) => [word.id, word]));
    for (const favWordId of favoritesStore.getTopicFavoriteIds(originTopicId)) {
      const word = wordById.get(favWordId);
      if (word) {
        assembled.push({ word, originTopicId });
      }
    }
  }

  return assembled;
}

async function loadFavoritesDeck(nextTopicId: string): Promise<void> {
  const requestGen = ++favoritesRequestGen;
  const favoriteTopicIds = favoritesStore.favoriteTopicIds;
  if (favoriteTopicIds.length === 0) {
    failOrEmptyFavorites('empty');
    return;
  }

  favoritesStatus.value = 'loading';
  favoritesError.value = null;

  if (!topicsStore.registry) {
    const registry = await topicsStore.loadRegistry();
    if (isStaleFavoritesRequest(requestGen, nextTopicId)) {
      return;
    }
    if (!registry) {
      failOrEmptyFavorites('error', topicsStore.registryError ?? new Error(t('state.errorGeneric')));
      return;
    }
  }

  const knownIds = new Set((topicsStore.registry?.topics ?? []).map((topic) => topic.id));
  const validFavoriteTopicIds = favoriteTopicIds.filter((id) => knownIds.has(id));
  if (validFavoriteTopicIds.length === 0) {
    failOrEmptyFavorites('empty');
    return;
  }

  const result = await topicsStore.loadMultipleTopics(validFavoriteTopicIds);
  if (isStaleFavoritesRequest(requestGen, nextTopicId)) {
    return;
  }

  const assembled = assembleFavoritesDeck(validFavoriteTopicIds);
  if (result.loadedIds.length === 0 || (assembled.length === 0 && result.failedIds.length > 0)) {
    const resolvedError =
      result.firstError instanceof Error
        ? result.firstError
        : new Error(result.firstError ? String(result.firstError) : t('state.errorGeneric'));
    failOrEmptyFavorites('error', resolvedError);
    return;
  }

  favoritesSnapshotItems.value = assembled;
  favoritesStatus.value = assembled.length === 0 ? 'empty' : 'ready';
}

async function handleRetry(): Promise<void> {
  if (isFavoritesMode.value) {
    await loadFavoritesDeck(topicId.value);
    return;
  }
  if (!topicsStore.registry && topicId.value) {
    await loadTopicWithRegistry(topicId.value);
    return;
  }
  await topicsStore.retry();
}

function isDialogOpen(): boolean {
  return document.querySelector('[role="dialog"]') !== null;
}

function matchesSelector(target: EventTarget | null, selector: string): boolean {
  return target instanceof Element && target.closest(selector) !== null;
}

function hasModifierKey(event: KeyboardEvent): boolean {
  return event.metaKey || event.ctrlKey || event.altKey;
}

function shouldIgnoreKeydown(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || hasModifierKey(event)) {
    return true;
  }
  if (isDialogOpen() || !isReady.value) {
    return true;
  }
  return session.isCompleted.value;
}

function handleKeydown(event: KeyboardEvent): void {
  if (shouldIgnoreKeydown(event)) {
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
    if (nextTopicId === FAVORITES_TOPIC_ID) {
      void loadFavoritesDeck(nextTopicId);
    } else if (nextTopicId) {
      void loadTopicWithRegistry(nextTopicId);
    }
  },
  { immediate: true },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  isUnmounted = true;
  clearPendingAnimationFrames();
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <section class="study-view">
    <header class="study-view__header">
      <RouterLink
        to="/"
        class="study-view__back touch-target"
        :aria-label="t('study.back')"
      >
        <svg
          width="20"
          height="20"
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
        <span class="study-view__back-label">{{ t('study.back') }}</span>
      </RouterLink>

      <h1
        v-if="!session.isCompleted.value"
        class="study-view__title"
      >
        {{ topicTitle }}
      </h1>

      <DirectionToggle
        v-if="isReady && !session.isCompleted.value"
        class="study-view__direction"
        :source-lang="settingsStore.sourceLang"
        :target-lang="settingsStore.targetLang"
        @swap="settingsStore.swapDirection()"
      />

      <button
        type="button"
        class="study-view__settings-btn touch-target"
        data-testid="study-mobile-settings-btn"
        :aria-label="t('settings.title')"
        @click="handleOpenSettings"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </header>

    <LoadingState v-if="isLoading" />

    <ErrorState
      v-else-if="isError"
      :message="activeError?.message"
      :show-back="true"
      @retry="handleRetry"
      @back="goToTopics"
    />

    <EmptyState
      v-else-if="isEmpty"
      :message="isFavoritesMode ? t('favorites.empty') : undefined"
      :action-label="t('study.back')"
      @action="goToTopics"
    />

    <div
      v-else-if="session.isCompleted.value"
      class="study-view__stage study-view__stage--complete"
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

      <div class="study-view__card-slot">
        <FlashcardItem
          :front="session.frontFace.value"
          :back="session.backFace.value"
          :is-flipped="session.isFlipped.value"
          :suppress-transition="session.suppressFlipTransition.value"
          :is-favorite="isCurrentFavorite"
          @flip="session.flip()"
          @toggle-favorite="handleToggleFavorite"
          @swipe-left="session.next()"
          @swipe-right="session.previous()"
        />
      </div>

      <StudyControls
        class="study-view__controls"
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
  flex: 1;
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
    font-size: var(--text-xl);
    text-align: center;
  }

  .study-view__back-label {
    display: inline;
  }

  .study-view__settings-btn {
    display: none;
  }
}

.study-view__stage {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: var(--space-4);
  width: 100%;
  padding: var(--space-1);
  overflow-x: clip;
}

.study-view__stage--complete {
  justify-content: center;
  align-items: center;
}

@media (max-width: 639px) {
  .study-view {
    flex: none;
    height: 100vh;
    height: 100dvh;
    max-height: 100vh;
    max-height: 100dvh;
    min-height: 0;
    padding: 12px 14px 14px;
    gap: 10px;
  }

  .study-view__header {
    grid-template-columns: 1fr auto 1fr;
    gap: 10px var(--space-2);
  }

  .study-view__back {
    grid-column: 1;
    justify-self: start;
    width: var(--touch-target-min);
    height: var(--touch-target-min);
    padding: 0;
    justify-content: center;
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background-color: var(--color-surface);
    color: var(--color-text);
  }

  .study-view__back-label {
    display: none;
  }

  .study-view__direction {
    grid-column: 2;
    justify-self: center;
  }

  .study-view__settings-btn {
    grid-column: 3;
    justify-self: end;
    width: var(--touch-target-min);
    height: var(--touch-target-min);
    padding: 0;
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background-color: var(--color-surface);
    color: var(--color-text);
    cursor: pointer;
    transition: background-color var(--transition-fast);
  }

  .study-view__settings-btn:hover {
    background-color: var(--color-surface-muted);
  }

  .study-view__settings-btn:focus-visible {
    outline: 2px solid var(--color-focus-ring);
    outline-offset: 2px;
  }

  .study-view__title {
    grid-column: 1 / -1;
    order: 4;
    text-align: left;
    font-size: var(--text-base);
    font-weight: var(--weight-bold);
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .study-view__stage {
    min-height: 0;
    gap: 10px;
    padding: 0;
  }

  .study-view__card-slot {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    padding: 2px;
    overflow-y: auto;
    overflow-x: clip;
  }

  .study-view__card-slot > :deep(.flashcard) {
    margin-block: auto;
  }

  .study-view__controls {
    flex-shrink: 0;
  }
}

@media (min-width: 640px) {
  .study-view__stage {
    gap: var(--space-5);
  }
}
</style>
