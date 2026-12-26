import { computed, nextTick, ref, toValue, watch, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { LangCode, WordEntry, WordTranslation } from '@/types/models';

export interface CardFaceDescriptor {
  lang: LangCode;
  isMissing: boolean;
  translation: WordTranslation | null;
}

export interface UseStudySessionOptions {
  /** Custom PRNG returning `[0, 1)` for deterministic shuffle testing. */
  random?: () => number;
  /** Optional scheduler used to restore `suppressFlipTransition` after DOM flush. */
  scheduleTransitionRestore?: (restore: () => void) => void;
  /** Whether to read/write sequential progress in `useProgressStore`. Defaults to `true`. */
  persistProgress?: MaybeRefOrGetter<boolean>;
}

export interface UseStudySessionReturn {
  currentWord: ComputedRef<WordEntry | null>;
  frontFace: ComputedRef<CardFaceDescriptor>;
  backFace: ComputedRef<CardFaceDescriptor>;
  currentIndex: ComputedRef<number>;
  position: ComputedRef<number>;
  total: ComputedRef<number>;
  canGoPrevious: ComputedRef<boolean>;
  isLastCard: ComputedRef<boolean>;
  isFlipped: Ref<boolean>;
  isShuffled: Ref<boolean>;
  isCompleted: Ref<boolean>;
  suppressFlipTransition: Ref<boolean>;
  flip: () => void;
  next: () => void;
  previous: () => void;
  toggleShuffle: () => void;
  restart: () => void;
}

/**
 * Returns a new array shuffled via the Fisher-Yates algorithm without mutating `items`.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const current = result[i];
    const target = result[j];
    if (current !== undefined && target !== undefined) {
      result[i] = target;
      result[j] = current;
    }
  }
  return result;
}

function resolveFace(word: WordEntry | null, lang: LangCode): CardFaceDescriptor {
  const translation = word?.translations[lang];
  if (!translation || translation.text.trim().length === 0) {
    return { lang, isMissing: true, translation: null };
  }
  return { lang, isMissing: false, translation };
}

function defaultScheduleTransitionRestore(restore: () => void): void {
  void nextTick(() => {
    setTimeout(restore, 0);
  });
}

/**
 * Manages ephemeral study-session state (flip, zero-flash card swap, Fisher-Yates shuffle,
 * completion, and missing-translation descriptors) while persisting sequential progress.
 */
export function useStudySession(
  topicId: MaybeRefOrGetter<string>,
  words: MaybeRefOrGetter<readonly WordEntry[]>,
  options: UseStudySessionOptions = {},
): UseStudySessionReturn {
  const settingsStore = useSettingsStore();
  const progressStore = useProgressStore();

  const random = options.random ?? Math.random;
  const scheduleTransitionRestore =
    options.scheduleTransitionRestore ?? defaultScheduleTransitionRestore;
  const shouldPersistProgress = (): boolean => toValue(options.persistProgress) ?? true;

  const wordsList = computed(() => toValue(words));
  const total = computed(() => wordsList.value.length);

  const sequentialIndex = ref<number>(
    shouldPersistProgress() ? progressStore.getClampedIndex(toValue(topicId), total.value) : 0,
  );
  const isFlipped = ref(false);
  const isShuffled = ref(false);
  const isCompleted = ref(false);
  const shuffledOrder = ref<number[]>([]);
  const shuffledCursor = ref(0);
  const suppressFlipTransition = ref(false);

  let restoreGeneration = 0;

  function resetFlipWithoutFlash(): void {
    if (!isFlipped.value) {
      return;
    }
    restoreGeneration += 1;
    const currentGeneration = restoreGeneration;
    suppressFlipTransition.value = true;
    isFlipped.value = false;

    scheduleTransitionRestore(() => {
      if (restoreGeneration === currentGeneration) {
        suppressFlipTransition.value = false;
      }
    });
  }

  function persistSequentialProgress(): void {
    if (!shouldPersistProgress()) {
      return;
    }
    progressStore.setTopicProgress(toValue(topicId), sequentialIndex.value);
  }

  const currentIndex = computed(() =>
    isShuffled.value ? shuffledCursor.value : sequentialIndex.value,
  );

  const position = computed(() => (total.value === 0 ? 0 : currentIndex.value + 1));

  const canGoPrevious = computed(
    () => !isCompleted.value && total.value > 0 && currentIndex.value > 0,
  );

  const isLastCard = computed(
    () => !isCompleted.value && total.value > 0 && currentIndex.value === total.value - 1,
  );

  const currentWord = computed<WordEntry | null>(() => {
    if (isCompleted.value || total.value === 0) {
      return null;
    }
    const wordIdx = isShuffled.value
      ? shuffledOrder.value[shuffledCursor.value]
      : sequentialIndex.value;
    return wordIdx === undefined ? null : (wordsList.value[wordIdx] ?? null);
  });

  const frontFace = computed<CardFaceDescriptor>(() =>
    resolveFace(currentWord.value, settingsStore.sourceLang),
  );

  const backFace = computed<CardFaceDescriptor>(() =>
    resolveFace(currentWord.value, settingsStore.targetLang),
  );

  function flip(): void {
    if (isCompleted.value || total.value === 0) {
      return;
    }
    isFlipped.value = !isFlipped.value;
  }

  function stepCard(delta: 1 | -1): void {
    if (isCompleted.value || total.value === 0) {
      return;
    }
    if (delta === -1 && currentIndex.value <= 0) {
      return;
    }
    resetFlipWithoutFlash();

    if (delta === 1 && currentIndex.value >= total.value - 1) {
      isCompleted.value = true;
      return;
    }

    if (isShuffled.value) {
      shuffledCursor.value += delta;
      return;
    }

    sequentialIndex.value += delta;
    persistSequentialProgress();
  }

  function next(): void {
    stepCard(1);
  }

  function previous(): void {
    stepCard(-1);
  }

  function toggleShuffle(): void {
    resetFlipWithoutFlash();
    isCompleted.value = false;

    if (isShuffled.value) {
      isShuffled.value = false;
      shuffledOrder.value = [];
      shuffledCursor.value = 0;
      return;
    }

    const indices = Array.from({ length: total.value }, (_, index) => index);
    shuffledOrder.value = fisherYatesShuffle(indices, random);
    shuffledCursor.value = 0;
    isShuffled.value = true;
  }

  function restart(): void {
    resetFlipWithoutFlash();
    isCompleted.value = false;

    if (isShuffled.value) {
      shuffledCursor.value = 0;
      return;
    }

    sequentialIndex.value = 0;
    if (shouldPersistProgress()) {
      progressStore.resetTopicProgress(toValue(topicId));
    }
  }

  watch(
    [() => settingsStore.sourceLang, () => settingsStore.targetLang],
    () => {
      resetFlipWithoutFlash();
    },
  );

  watch(
    [() => toValue(topicId), total],
    ([nextTopicId, nextTotal]) => {
      resetFlipWithoutFlash();
      isShuffled.value = false;
      shuffledOrder.value = [];
      shuffledCursor.value = 0;
      isCompleted.value = false;
      sequentialIndex.value = shouldPersistProgress()
        ? progressStore.getClampedIndex(nextTopicId, nextTotal)
        : 0;
    },
  );

  return {
    currentWord,
    frontFace,
    backFace,
    currentIndex,
    position,
    total,
    canGoPrevious,
    isLastCard,
    isFlipped,
    isShuffled,
    isCompleted,
    suppressFlipTransition,
    flip,
    next,
    previous,
    toggleShuffle,
    restart,
  };
}
