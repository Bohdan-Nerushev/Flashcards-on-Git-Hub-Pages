import { describe, expect, it, vi } from 'vitest';
import {
  ValidationError,
  validateTopicData,
  validateTopicsRegistry,
} from '@/data/validators';

describe('validateTopicsRegistry', () => {
  const validRegistry = {
    schemaVersion: 1,
    defaultSourceLang: 'de',
    defaultTargetLang: 'uk',
    supportedLanguages: [
      { code: 'de', name: 'German', nativeName: 'Deutsch' },
      { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
      { code: 'en', name: 'English', nativeName: 'English' },
    ],
    topics: [
      {
        id: 'everyday-objects',
        title: {
          de: 'Alltagsgegenstände',
          uk: 'Повсякденні предмети',
          en: 'Everyday Objects',
        },
        description: {
          de: 'Wichtige Nomen aus dem Alltag.',
          uk: 'Базові іменники з повсякденного життя.',
          en: 'Essential everyday nouns.',
        },
        wordCount: 8,
        file: 'topics/everyday-objects.json',
      },
      {
        id: 'minimal-topic',
        title: { en: 'Minimal' },
        wordCount: 0,
        file: 'topics/minimal-topic.json',
      },
    ],
  };

  it('passes validation for a valid TopicsRegistry and preserves required and optional fields', () => {
    const result = validateTopicsRegistry(validRegistry);

    expect(result.schemaVersion).toBe(1);
    expect(result.defaultSourceLang).toBe('de');
    expect(result.defaultTargetLang).toBe('uk');
    expect(result.supportedLanguages).toHaveLength(3);
    expect(result.topics).toHaveLength(2);
    expect(result.topics[0]).toEqual(validRegistry.topics[0]);
    expect(result.topics[1]).toEqual({
      id: 'minimal-topic',
      title: { en: 'Minimal' },
      wordCount: 0,
      file: 'topics/minimal-topic.json',
    });
  });

  it('rejects TopicsRegistry with missing or unsupported schemaVersion', () => {
    expect(() =>
      validateTopicsRegistry({ ...validRegistry, schemaVersion: undefined }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicsRegistry({ ...validRegistry, schemaVersion: 2 }),
    ).toThrowError(ValidationError);
  });

  it('rejects TopicsRegistry with missing or invalid supportedLanguages', () => {
    expect(() =>
      validateTopicsRegistry({ ...validRegistry, supportedLanguages: undefined }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicsRegistry({ ...validRegistry, supportedLanguages: [] }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicsRegistry({
        ...validRegistry,
        supportedLanguages: [{ code: 'de', name: 'German' }],
      }),
    ).toThrowError(ValidationError);
  });

  it('rejects TopicsRegistry with non-array topics', () => {
    expect(() =>
      validateTopicsRegistry({ ...validRegistry, topics: {} }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicsRegistry({ ...validRegistry, topics: null }),
    ).toThrowError(ValidationError);
  });

  it('rejects non-object, null, array, and primitive payloads with ValidationError', () => {
    for (const payload of [null, undefined, 'string', 42, true, []]) {
      expect(() => validateTopicsRegistry(payload)).toThrowError(ValidationError);
    }
  });
});

describe('validateTopicData', () => {
  it('passes validation for valid TopicData including optional article, plural, example, and notes', () => {
    const payload = {
      schemaVersion: 1,
      id: 'everyday-objects',
      words: [
        {
          id: 'obj-table',
          translations: {
            de: {
              text: 'Tisch',
              article: 'der',
              plural: 'Tische',
              example: 'Das Buch liegt auf dem Tisch.',
              notes: 'Masculine noun',
            },
            uk: {
              text: 'стіл',
            },
          },
        },
      ],
    };

    const result = validateTopicData(payload);

    expect(result.schemaVersion).toBe(1);
    expect(result.id).toBe('everyday-objects');
    expect(result.words).toHaveLength(1);
    expect(result.words[0]).toEqual(payload.words[0]);
  });

  it('skips individual malformed word entries with a console.warn while keeping valid words', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const payload = {
      schemaVersion: 1,
      id: 'mixed-topic',
      words: [
        {
          id: 'valid-1',
          translations: {
            de: { text: 'Haus', article: 'das' },
          },
        },
        {
          // missing id
          translations: { de: { text: 'Baum' } },
        },
        {
          id: 'missing-translations',
        },
        {
          id: 'empty-translations',
          translations: {},
        },
        null,
        {
          id: 'valid-2',
          translations: {
            uk: { text: 'книга' },
          },
        },
      ],
    };

    const result = validateTopicData(payload);

    expect(result.words).toHaveLength(2);
    expect(result.words.map((word) => word.id)).toEqual(['valid-1', 'valid-2']);
    expect(warnSpy).toHaveBeenCalledTimes(4);

    warnSpy.mockRestore();
  });

  it('returns empty valid words array when all entries are malformed or input words is empty', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const allMalformed = validateTopicData({
      schemaVersion: 1,
      id: 'broken-words',
      words: [{ id: '' }, { translations: {} }],
    });
    expect(allMalformed.words).toEqual([]);
    expect(warnSpy).toHaveBeenCalledTimes(2);

    const emptyInput = validateTopicData({
      schemaVersion: 1,
      id: 'empty-topic',
      words: [],
    });
    expect(emptyInput.words).toEqual([]);

    warnSpy.mockRestore();
  });

  it('rejects non-object, null, array, primitive, or invalid header payloads with ValidationError', () => {
    for (const payload of [null, undefined, 'text', 123, false, []]) {
      expect(() => validateTopicData(payload)).toThrowError(ValidationError);
    }

    expect(() =>
      validateTopicData({ schemaVersion: 2, id: 't1', words: [] }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicData({ schemaVersion: 1, id: '', words: [] }),
    ).toThrowError(ValidationError);

    expect(() =>
      validateTopicData({ schemaVersion: 1, id: 't1', words: 'not-an-array' }),
    ).toThrowError(ValidationError);
  });
});
