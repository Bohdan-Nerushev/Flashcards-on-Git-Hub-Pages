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

  it('loadMultipleTopics loads multiple topics concurrently without topicRequestGen cancellation, skips cached topics, and handles partial failures', async () => {
    const topicA: TopicData = {
      schemaVersion: 1,
      id: 'topic-a',
      words: [{ id: 'w-a', translations: { de: { text: 'Apfel' }, uk: { text: 'яблуко' } } }],
    };
    const topicC: TopicData = {
      schemaVersion: 1,
      id: 'topic-c',
      words: [{ id: 'w-c', translations: { de: { text: 'Cola' }, uk: { text: 'кола' } } }],
    };
    const multiRegistry: TopicsRegistry = {
      ...sampleRegistry,
      topics: [
        { id: 'topic-a', title: { en: 'A' }, wordCount: 1, file: 'topics/topic-a.json' },
        { id: 'topic-b', title: { en: 'B' }, wordCount: 1, file: 'topics/topic-b.json' },
        { id: 'topic-c', title: { en: 'C' }, wordCount: 1, file: 'topics/topic-c.json' },
      ],
    };

    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('topics.json')) {
        return Promise.resolve(createJsonResponse(multiRegistry));
      }
      if (url.endsWith('topic-a.json')) {
        return Promise.resolve(createJsonResponse(topicA));
      }
      if (url.endsWith('topic-b.json')) {
        return Promise.resolve(new Response('Not Found', { status: 404 }));
      }
      if (url.endsWith('topic-c.json')) {
        return Promise.resolve(createJsonResponse(topicC));
      }
      return Promise.resolve(new Response('Unexpected', { status: 500 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();
    // Pre-cache topic-c so loadMultipleTopics skips fetching it
    store.topicsById['topic-c'] = topicC;

    const result = await store.loadMultipleTopics(['topic-a', 'topic-b', 'topic-c', 'topic-a']);

    expect(result.loadedIds).toEqual(['topic-a', 'topic-c']);
    expect(result.failedIds).toEqual(['topic-b']);
    expect(result.firstError).toBeInstanceOf(RepositoryError);
    expect(store.topicsById['topic-a']).toEqual(topicA);
    expect(store.topicsById['topic-b']).toBeUndefined();
    expect(store.topicsById['topic-c']).toEqual(topicC);
    // Only topics.json and topic-a.json + topic-b.json should have been fetched (topic-c was cached, duplicate topic-a deduped)
    const fetchedUrls = fetchMock.mock.calls.map(([req]) =>
      typeof req === 'string' ? req : req.toString(),
    );
    expect(fetchedUrls.filter((u) => u.endsWith('topic-c.json'))).toHaveLength(0);
    expect(fetchedUrls.filter((u) => u.endsWith('topic-a.json'))).toHaveLength(1);
  });

  it('loadMultipleTopics handles empty input and all-requests-fail gracefully while logging warnings', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response('Server Error', { status: 500 })),
    );
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    expect(await store.loadMultipleTopics([])).toEqual({
      loadedIds: [],
      failedIds: [],
      firstError: null,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    const failedResult = await store.loadMultipleTopics(['topic-x', 'topic-y']);
    expect(failedResult.loadedIds).toEqual([]);
    expect(failedResult.failedIds).toEqual(['topic-x', 'topic-y']);
    expect(failedResult.firstError).toBeInstanceOf(RepositoryError);
    expect((failedResult.firstError as RepositoryError).code).toBe('HTTP_ERROR');
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });

  it('loadMultipleTopics does not cancel or get cancelled by concurrent loadTopic calls', async () => {
    let resolveBatchA!: (res: Response) => void;
    let resolveSingleB!: (res: Response) => void;

    const topicA: TopicData = {
      schemaVersion: 1,
      id: 'topic-a',
      words: [{ id: 'w-a', translations: { de: { text: 'Apfel' }, uk: { text: 'яблуко' } } }],
    };
    const topicB: TopicData = {
      schemaVersion: 1,
      id: 'topic-b',
      words: [{ id: 'w-b', translations: { de: { text: 'Birne' }, uk: { text: 'груша' } } }],
    };

    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('topic-a.json')) {
        return new Promise<Response>((resolve) => {
          resolveBatchA = resolve;
        });
      }
      return new Promise<Response>((resolve) => {
        resolveSingleB = resolve;
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    const batchPromise = store.loadMultipleTopics(['topic-a']);
    const singlePromise = store.loadTopic('topic-b');

    resolveSingleB(createJsonResponse(topicB));
    await singlePromise;
    expect(store.topicStatus).toBe('ready');
    expect(store.topicsById['topic-b']).toEqual(topicB);

    resolveBatchA(createJsonResponse(topicA));
    const batchResult = await batchPromise;
    expect(batchResult).toEqual({ loadedIds: ['topic-a'], failedIds: [], firstError: null });
    expect(store.topicsById['topic-a']).toEqual(topicA);
    expect(store.topicStatus).toBe('ready');
  });

  it('loadMultipleTopics reconciles TopicMeta.wordCount when loaded words.length differs from manifest wordCount', async () => {
    const mismatchedRegistry: TopicsRegistry = {
      ...sampleRegistry,
      topics: [
        {
          id: 'everyday-objects',
          title: { de: 'Alltagsgegenstände', uk: 'Повсякденні предмети' },
          wordCount: 99,
          file: 'topics/everyday-objects.json',
        },
      ],
    };

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(mismatchedRegistry))
      .mockResolvedValueOnce(createJsonResponse(sampleTopicData));
    vi.stubGlobal('fetch', fetchMock);

    const store = useTopicsStore();
    await store.loadRegistry();
    expect(store.registry?.topics[0]?.wordCount).toBe(99);

    const result = await store.loadMultipleTopics(['everyday-objects']);
    expect(result).toEqual({ loadedIds: ['everyday-objects'], failedIds: [], firstError: null });
    expect(store.registry?.topics[0]?.wordCount).toBe(2);
  });
});
