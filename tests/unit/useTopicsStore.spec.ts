import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RepositoryError, clearRepositoryCache } from '@/data/repository';
import { useTopicsStore } from '@/stores/useTopicsStore';
import type { TopicData, TopicsRegistry } from '@/types/models';

const sampleRegistry: TopicsRegistry = {
  schemaVersion: 1,
  defaultSourceLang: 'de',
  defaultTargetLang: 'uk',
  supportedLanguages: [
    { code: 'de', name: 'German', nativeName: 'Deutsch' },
    { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
  ],
  topics: [
    {
      id: 'everyday-objects',
      title: { de: 'Alltagsgegenstände', uk: 'Повсякденні предмети' },
      wordCount: 10,
      file: 'topics/everyday-objects.json',
    },
  ],
};

const sampleTopicData: TopicData = {
  schemaVersion: 1,
  id: 'everyday-objects',
  words: [
    {
      id: 'der-tisch',
      translations: {
        de: { text: 'Tisch', article: 'der' },
        uk: { text: 'стіл' },
      },
    },
    {
      id: 'das-buch',
      translations: {
        de: { text: 'Buch', article: 'das' },
        uk: { text: 'книга' },
      },
    },
  ],
};

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('useTopicsStore', () => {
  beforeEach(() => {
    clearRepositoryCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('starts in idle state with empty registry and topicsById', () => {
    const store = useTopicsStore();
    expect(store.status).toBe('idle');
    expect(store.registry).toBeNull();
    expect(store.topicsById).toEqual({});
    expect(store.error).toBeNull();
  });

  it('loads registry and sets ready status, or empty when topics array is empty', async () => {
    const emptyRegistry: TopicsRegistry = { ...sampleRegistry, topics: [] };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(emptyRegistry))
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();
    expect(store.status).toBe('empty');
    expect(store.registry?.topics).toEqual([]);

    clearRepositoryCache();
    await store.loadRegistry();
    expect(store.status).toBe('ready');
    expect(store.registry).toEqual(sampleRegistry);
    expect(store.error).toBeNull();
  });

  it('reconciles TopicMeta.wordCount when loaded words.length differs from manifest hint', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry))
      .mockResolvedValueOnce(createJsonResponse(sampleTopicData));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();
    expect(store.registry?.topics[0]?.wordCount).toBe(10);

    const loaded = await store.loadTopic('everyday-objects');
    expect(loaded).toEqual(sampleTopicData);
    expect(store.topicsById['everyday-objects']).toEqual(sampleTopicData);
    expect(store.registry?.topics[0]?.wordCount).toBe(2);
    expect(store.status).toBe('ready');
  });

  it('reconcileWordCount updates matching topic and ignores unknown topicId', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();

    store.reconcileWordCount('everyday-objects', 42);
    expect(store.registry?.topics[0]?.wordCount).toBe(42);

    expect(() => store.reconcileWordCount('non-existent', 5)).not.toThrow();
  });

  it('sets error state on HTTP 404, HTTP 500, network rejection, and invalid JSON', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(new Response('Server Error', { status: 500 }))
      .mockRejectedValueOnce(new TypeError('Network down'))
      .mockResolvedValueOnce(new Response('{bad-json', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();

    await store.loadRegistry();
    expect(store.status).toBe('error');
    expect(store.error).toBeInstanceOf(RepositoryError);
    expect((store.error as RepositoryError).code).toBe('NOT_FOUND');

    await store.loadTopic('missing');
    expect(store.status).toBe('error');
    expect(store.error).toBeInstanceOf(RepositoryError);
    expect((store.error as RepositoryError).code).toBe('HTTP_ERROR');

    await store.loadRegistry();
    expect(store.status).toBe('error');
    expect((store.error as RepositoryError).code).toBe('NETWORK_ERROR');

    await store.loadRegistry();
    expect(store.status).toBe('error');
    expect((store.error as RepositoryError).code).toBe('INVALID_JSON');
  });

  it('clears error state and re-fetches cleanly when retry() is called', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Server Error', { status: 500 }))
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry))
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(createJsonResponse(sampleTopicData));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();

    await store.loadRegistry();
    expect(store.status).toBe('error');
    expect(store.error).not.toBeNull();

    await store.retry();
    expect(store.status).toBe('ready');
    expect(store.error).toBeNull();
    expect(store.registry).toEqual(sampleRegistry);

    await store.loadTopic('everyday-objects');
    expect(store.status).toBe('error');
    expect(store.error).not.toBeNull();

    await store.retry();
    expect(store.status).toBe('ready');
    expect(store.error).toBeNull();
    expect(store.topicsById['everyday-objects']).toEqual(sampleTopicData);
    expect(store.registry?.topics[0]?.wordCount).toBe(2);
  });

  it('keeps registryStatus/registryError isolated from loadTopic() errors', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry))
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();
    expect(store.registryStatus).toBe('ready');
    expect(store.registryError).toBeNull();

    await store.loadTopic('missing-topic');
    expect(store.topicStatus).toBe('error');
    expect(store.topicError).toBeInstanceOf(RepositoryError);
    expect(store.registryStatus).toBe('ready');
    expect(store.registryError).toBeNull();
  });

  it('ignores stale out-of-order responses using request generation counters', async () => {
    let resolveFirstTopic!: (res: Response) => void;
    let resolveSecondTopic!: (res: Response) => void;

    const secondTopicData: TopicData = {
      schemaVersion: 1,
      id: 'second-topic',
      words: [
        {
          id: 'word-2',
          translations: {
            de: { text: 'Stuhl', article: 'der' },
            uk: { text: 'стілець' },
          },
        },
      ],
    };

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolveFirstTopic = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolveSecondTopic = resolve;
          }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    const firstPromise = store.loadTopic('everyday-objects');
    const secondPromise = store.loadTopic('second-topic');

    resolveSecondTopic(createJsonResponse(secondTopicData));
    await secondPromise;
    expect(store.topicStatus).toBe('ready');
    expect(store.topicsById['second-topic']).toEqual(secondTopicData);

    // Late failure from the superseded first request must not overwrite newer state
    resolveFirstTopic(new Response('Server Error', { status: 500 }));
    await firstPromise;
    expect(store.topicStatus).toBe('ready');
    expect(store.topicError).toBeNull();
    expect(store.topicsById['everyday-objects']).toBeUndefined();
  });
});
