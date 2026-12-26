import { nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/data/storage';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { fisherYatesShuffle, useStudySession } from '@/composables/useStudySession';
import type { WordEntry } from '@/types/models';

function makeWords(count: number): WordEntry[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `word-${idx + 1}`,
    translations: {
      de: { text: `Deutsch-${idx + 1}`, article: 'der' },
      uk: { text: `Українська-${idx + 1}` },
      en: { text: `English-${idx + 1}` },
    },
  }));
}

describe('fisherYatesShuffle', () => {
  it('returns a new permutation with the same elements without mutating input', () => {
    const input = [0, 1, 2, 3, 4];
    const result = fisherYatesShuffle(input, () => 0);

    expect(input).toEqual([0, 1, 2, 3, 4]);
    expect(result).not.toBe(input);
    expect(result).toHaveLength(5);
    expect([...result].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('useStudySession', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes at the clamped saved sequential index with isFlipped === false and isCompleted === false', () => {
    localStorage.setItem(
      STORAGE_KEYS.PROGRESS,
      JSON.stringify({
        'everyday-objects': { currentIndex: 99, updatedAt: 1700000000000 },
      }),
    );

    const words = makeWords(4);
    const session = useStudySession('everyday-objects', words);

    expect(session.currentIndex.value).toBe(3);
    expect(session.position.value).toBe(4);
    expect(session.total.value).toBe(4);
    expect(session.isFlipped.value).toBe(false);
    expect(session.isCompleted.value).toBe(false);
    expect(session.isShuffled.value).toBe(false);
    expect(session.currentWord.value?.id).toBe('word-4');
    expect(session.isLastCard.value).toBe(true);
    expect(session.canGoPrevious.value).toBe(true);
  });

  it('handles an empty deck safely', () => {
    const session = useStudySession('empty-topic', []);

    expect(session.total.value).toBe(0);
    expect(session.position.value).toBe(0);
    expect(session.currentWord.value).toBeNull();
    expect(session.canGoPrevious.value).toBe(false);
    expect(session.isLastCard.value).toBe(false);
    expect(session.frontFace.value.isMissing).toBe(true);
    expect(session.backFace.value.isMissing).toBe(true);

    session.flip();
    session.next();
    session.previous();
    expect(session.isFlipped.value).toBe(false);
    expect(session.isCompleted.value).toBe(false);
  });

  it('flip() toggles isFlipped cleanly', () => {
    const session = useStudySession('everyday-objects', makeWords(3));

    expect(session.isFlipped.value).toBe(false);
    session.flip();
    expect(session.isFlipped.value).toBe(true);
    session.flip();
    expect(session.isFlipped.value).toBe(false);
  });

  it('next() and previous() reset isFlipped before moving, no-op previous() at 0, and complete past total - 1', async () => {
    vi.useFakeTimers();
    const session = useStudySession('everyday-objects', makeWords(3));

    expect(session.canGoPrevious.value).toBe(false);
    session.previous();
    expect(session.currentIndex.value).toBe(0);

    session.flip();
    expect(session.isFlipped.value).toBe(true);

    session.next();
    expect(session.isFlipped.value).toBe(false);
    expect(session.suppressFlipTransition.value).toBe(true);
    expect(session.currentIndex.value).toBe(1);
    expect(session.position.value).toBe(2);
    expect(session.canGoPrevious.value).toBe(true);

    await nextTick();
    vi.runAllTimers();
    expect(session.suppressFlipTransition.value).toBe(false);

    session.flip();
    session.previous();
    expect(session.isFlipped.value).toBe(false);
    expect(session.suppressFlipTransition.value).toBe(true);
    expect(session.currentIndex.value).toBe(0);

    session.next();
    session.next();
    expect(session.isLastCard.value).toBe(true);

    session.next();
    expect(session.isCompleted.value).toBe(true);
    expect(session.currentWord.value).toBeNull();
  });

  it('persists currentIndex to useProgressStore on sequential navigation', () => {
    const progressStore = useProgressStore();
    const session = useStudySession('common-verbs', makeWords(4));

    session.next();
    expect(progressStore.getClampedIndex('common-verbs', 4)).toBe(1);

    session.next();
    expect(progressStore.getClampedIndex('common-verbs', 4)).toBe(2);

    session.previous();
    expect(progressStore.getClampedIndex('common-verbs', 4)).toBe(1);
  });

  it('enabling toggleShuffle() creates an in-memory Fisher-Yates permutation, resets flip, starts at 0, and does not overwrite persisted progress', () => {
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('everyday-objects', 2);

    const session = useStudySession('everyday-objects', makeWords(4), {
      random: () => 0,
    });

    expect(session.currentIndex.value).toBe(2);
    session.flip();

    session.toggleShuffle();

    expect(session.isShuffled.value).toBe(true);
    expect(session.isFlipped.value).toBe(false);
    expect(session.currentIndex.value).toBe(0);
    expect(session.position.value).toBe(1);

    const seenIds: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      expect(session.currentWord.value).not.toBeNull();
      seenIds.push(session.currentWord.value!.id);
      session.next();
    }

    expect(session.isCompleted.value).toBe(true);
    expect([...seenIds].sort()).toEqual(['word-1', 'word-2', 'word-3', 'word-4']);
    expect(progressStore.getClampedIndex('everyday-objects', 4)).toBe(2);
  });

  it('disabling toggleShuffle() restores canonical order, resets flip, and resumes at the preserved sequential index', () => {
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('everyday-objects', 2);

    const session = useStudySession('everyday-objects', makeWords(4));
    session.toggleShuffle();
    session.next();
    session.flip();

    expect(session.isShuffled.value).toBe(true);
    expect(session.isFlipped.value).toBe(true);

    session.toggleShuffle();

    expect(session.isShuffled.value).toBe(false);
    expect(session.isFlipped.value).toBe(false);
    expect(session.currentIndex.value).toBe(2);
    expect(session.currentWord.value?.id).toBe('word-3');
  });

  it('restart() resets completion, flip, cursor to 0, and persisted progress to 0 only when not shuffled', () => {
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('everyday-objects', 2);

    const session = useStudySession('everyday-objects', makeWords(3));
    session.next(); // past total - 1 -> completed
    expect(session.isCompleted.value).toBe(true);

    session.restart();
    expect(session.isCompleted.value).toBe(false);
    expect(session.isFlipped.value).toBe(false);
    expect(session.currentIndex.value).toBe(0);
    expect(progressStore.getClampedIndex('everyday-objects', 3)).toBe(0);

    // Move to index 1, then shuffle and restart: sequential progress must stay at 1
    session.next();
    expect(progressStore.getClampedIndex('everyday-objects', 3)).toBe(1);

    session.toggleShuffle();
    session.next();
    session.flip();
    session.restart();

    expect(session.isShuffled.value).toBe(true);
    expect(session.isFlipped.value).toBe(false);
    expect(session.isCompleted.value).toBe(false);
    expect(session.currentIndex.value).toBe(0);
    expect(progressStore.getClampedIndex('everyday-objects', 3)).toBe(1);
  });

  it('changing study direction resets isFlipped = false while keeping the current card index', async () => {
    const settingsStore = useSettingsStore();
    const session = useStudySession('everyday-objects', makeWords(4));

    session.next();
    session.flip();
    expect(session.currentIndex.value).toBe(1);
    expect(session.isFlipped.value).toBe(true);
    expect(session.frontFace.value.lang).toBe('de');
    expect(session.backFace.value.lang).toBe('uk');

    settingsStore.swapDirection();
    await nextTick();

    expect(session.isFlipped.value).toBe(false);
    expect(session.currentIndex.value).toBe(1);
    expect(session.frontFace.value.lang).toBe('uk');
    expect(session.backFace.value.lang).toBe('de');
  });

  it('returns an explicit { isMissing: true } descriptor without throwing when translation is missing', () => {
    const settingsStore = useSettingsStore();
    settingsStore.setSourceLang('de');
    settingsStore.setTargetLang('en');

    const words = ref<WordEntry[]>([
      {
        id: 'partial-word',
        translations: {
          de: { text: 'Haus', article: 'das' },
        },
      },
    ]);

    const session = useStudySession('partial-topic', words);

    expect(session.frontFace.value).toEqual({
      lang: 'de',
      isMissing: false,
      translation: { text: 'Haus', article: 'das' },
    });
    expect(session.backFace.value).toEqual({
      lang: 'en',
      isMissing: true,
      translation: null,
    });
  });

  it('treats whitespace-only translation.text as missing translation', () => {
    const settingsStore = useSettingsStore();
    settingsStore.setSourceLang('de');
    settingsStore.setTargetLang('en');

    const words = ref<WordEntry[]>([
      {
        id: 'blank-translation',
        translations: {
          de: { text: 'Baum', article: 'der' },
          en: { text: '   ' },
        },
      },
    ]);

    const session = useStudySession('blank-topic', words);

    expect(session.frontFace.value.isMissing).toBe(false);
    expect(session.backFace.value).toEqual({
      lang: 'en',
      isMissing: true,
      translation: null,
    });
  });

  it('resets shuffle, completion, flip, and loads new clamped index when topicId or words change', async () => {
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('topic-b', 1);

    const topicId = ref('topic-a');
    const words = ref<WordEntry[]>(makeWords(2));
    const session = useStudySession(topicId, words);

    session.toggleShuffle();
    session.flip();
    session.next();
    session.next();
    expect(session.isShuffled.value).toBe(true);
    expect(session.isCompleted.value).toBe(true);

    topicId.value = 'topic-b';
    words.value = makeWords(3);
    await nextTick();

    expect(session.isShuffled.value).toBe(false);
    expect(session.isCompleted.value).toBe(false);
    expect(session.isFlipped.value).toBe(false);
    expect(session.currentIndex.value).toBe(1);
    expect(session.currentWord.value?.id).toBe('word-2');
  });

  it('when persistProgress is false, always starts at index 0 and never reads or writes flashcards:v1:progress', () => {
    localStorage.setItem(
      STORAGE_KEYS.PROGRESS,
      JSON.stringify({
        favorites: { currentIndex: 2, updatedAt: 1700000000000 },
      }),
    );

    const words = makeWords(4);
    const session = useStudySession('favorites', words, { persistProgress: false });

    expect(session.currentIndex.value).toBe(0);
    expect(session.position.value).toBe(1);

    session.next();
    session.next();
    expect(session.currentIndex.value).toBe(2);

    session.restart();
    expect(session.currentIndex.value).toBe(0);

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) ?? '{}');
    expect(persisted.favorites).toEqual({ currentIndex: 2, updatedAt: 1700000000000 });
  });

  it('supports reactive persistProgress MaybeRefOrGetter across route reuse', async () => {
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('topic-a', 2);
    progressStore.setTopicProgress('favorites', 3);

    const topicId = ref('topic-a');
    const words = ref<WordEntry[]>(makeWords(4));
    const session = useStudySession(topicId, words, {
      persistProgress: () => topicId.value !== 'favorites',
    });

    expect(session.currentIndex.value).toBe(2);

    // Switch to favorites: should start at 0 and not write to progressStore
    topicId.value = 'favorites';
    await nextTick();
    expect(session.currentIndex.value).toBe(0);
    session.next();
    expect(session.currentIndex.value).toBe(1);
    expect(progressStore.getTopicProgress('favorites')?.currentIndex).toBe(3);

    // Switch back to topic-a: should resume at 2 and persist navigation
    topicId.value = 'topic-a';
    await nextTick();
    expect(session.currentIndex.value).toBe(2);
    session.next();
    expect(progressStore.getTopicProgress('topic-a')?.currentIndex).toBe(3);
  });
});
