import { describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/data/storage';
import { clampIndex, useProgressStore } from '@/stores/useProgressStore';

describe('clampIndex', () => {
  it('clamps savedIndex >= totalWords to totalWords - 1', () => {
    expect(clampIndex(5, 5)).toBe(4);
    expect(clampIndex(99, 8)).toBe(7);
  });

  it('normalizes negative or NaN savedIndex to 0', () => {
    expect(clampIndex(-1, 5)).toBe(0);
    expect(clampIndex(-10, 5)).toBe(0);
    expect(clampIndex(Number.NaN, 5)).toBe(0);
    expect(clampIndex(Number.POSITIVE_INFINITY, 5)).toBe(0);
  });

  it('returns 0 for empty or invalid decks', () => {
    expect(clampIndex(3, 0)).toBe(0);
    expect(clampIndex(0, 0)).toBe(0);
    expect(clampIndex(2, -4)).toBe(0);
    expect(clampIndex(2, Number.NaN)).toBe(0);
  });

  it('preserves valid in-range indices', () => {
    expect(clampIndex(0, 5)).toBe(0);
    expect(clampIndex(3, 5)).toBe(3);
    expect(clampIndex(4, 5)).toBe(4);
  });
});

describe('useProgressStore', () => {
  it('restores saved indices from flashcards:v1:progress and ignores orphaned topic IDs', () => {
    localStorage.setItem(
      STORAGE_KEYS.PROGRESS,
      JSON.stringify({
        'everyday-objects': { currentIndex: 4, updatedAt: 1700000000000 },
        'orphaned-topic': { currentIndex: 12, updatedAt: 1700000000001 },
      }),
    );

    const store = useProgressStore();

    expect(store.getClampedIndex('everyday-objects', 8)).toBe(4);
    expect(store.getClampedIndex('unknown-topic', 8)).toBe(0);
  });

  it('clamps restored out-of-bounds indices via getClampedIndex', () => {
    localStorage.setItem(
      STORAGE_KEYS.PROGRESS,
      JSON.stringify({
        'too-high': { currentIndex: 20, updatedAt: 1700000000000 },
        'negative': { currentIndex: -3, updatedAt: 1700000000000 },
      }),
    );

    const store = useProgressStore();

    expect(store.getClampedIndex('too-high', 6)).toBe(5);
    expect(store.getClampedIndex('negative', 6)).toBe(0);
    expect(store.getClampedIndex('too-high', 0)).toBe(0);
  });

  it('persists { currentIndex, updatedAt } under flashcards:v1:progress', () => {
    const store = useProgressStore();

    store.setTopicProgress('common-verbs', 3, 1700000005000);

    expect(store.getClampedIndex('common-verbs', 8)).toBe(3);

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) ?? '{}');
    expect(persisted['common-verbs']).toEqual({
      currentIndex: 3,
      updatedAt: 1700000005000,
    });
  });

  it('resets currentIndex to 0 and persists on resetTopicProgress()', () => {
    localStorage.setItem(
      STORAGE_KEYS.PROGRESS,
      JSON.stringify({
        'everyday-objects': { currentIndex: 6, updatedAt: 1700000000000 },
      }),
    );

    const store = useProgressStore();
    expect(store.getClampedIndex('everyday-objects', 8)).toBe(6);

    store.resetTopicProgress('everyday-objects');
    expect(store.getClampedIndex('everyday-objects', 8)).toBe(0);

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) ?? '{}');
    expect(persisted['everyday-objects'].currentIndex).toBe(0);
    expect(typeof persisted['everyday-objects'].updatedAt).toBe('number');
  });

  it('ignores empty or whitespace-only topicId in setTopicProgress and resetTopicProgress', () => {
    const store = useProgressStore();

    store.setTopicProgress('', 3);
    store.setTopicProgress('   ', 2);
    store.resetTopicProgress('');

    expect(store.progressByTopic).toEqual({});
    expect(localStorage.getItem(STORAGE_KEYS.PROGRESS)).toBeNull();
  });
});
