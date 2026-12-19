import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RepositoryError,
  buildDataUrl,
  clearRepositoryCache,
  fetchTopicData,
  fetchTopicsRegistry,
} from '@/data/repository';
import { ValidationError } from '@/data/validators';
import type { TopicData, TopicsRegistry } from '@/types/models';

const validRegistry: TopicsRegistry = {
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
      wordCount: 2,
      file: 'topics/everyday-objects.json',
    },
  ],
};

const validTopicData: TopicData = {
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

describe('buildDataUrl', () => {
  it('joins relative paths under root base path /', () => {
    expect(buildDataUrl('topics.json', '/')).toBe('/data/topics.json');
    expect(buildDataUrl('/topics/everyday-objects.json', '/')).toBe(
      '/data/topics/everyday-objects.json',
    );
  });

  it('joins relative paths under subpath /<repo>/', () => {
    expect(buildDataUrl('topics.json', '/Flashcards-on-Git-Hub-Pages/')).toBe(
      '/Flashcards-on-Git-Hub-Pages/data/topics.json',
    );
    expect(
      buildDataUrl('topics/everyday-objects.json', '/Flashcards-on-Git-Hub-Pages'),
    ).toBe('/Flashcards-on-Git-Hub-Pages/data/topics/everyday-objects.json');
  });
});

describe('repository', () => {
  beforeEach(() => {
    clearRepositoryCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('fetches topics.json with no-cache under / and /<repo>/ base paths', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(validRegistry))
      .mockResolvedValueOnce(createJsonResponse(validRegistry));
    vi.stubGlobal('fetch', fetchMock);

    vi.stubEnv('BASE_URL', '/');
    const rootResult = await fetchTopicsRegistry();
    expect(rootResult).toEqual(validRegistry);
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/data/topics.json', {
      cache: 'no-cache',
    });

    clearRepositoryCache();
    vi.stubEnv('BASE_URL', '/Flashcards-on-Git-Hub-Pages/');
    const subpathResult = await fetchTopicsRegistry();
    expect(subpathResult).toEqual(validRegistry);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/Flashcards-on-Git-Hub-Pages/data/topics.json',
      { cache: 'no-cache' },
    );
  });

  it('fetches topic data with no-cache under / and /<repo>/ base paths', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(validTopicData))
      .mockResolvedValueOnce(createJsonResponse(validTopicData));
    vi.stubGlobal('fetch', fetchMock);

    vi.stubEnv('BASE_URL', '/');
    const rootTopic = await fetchTopicData('topics/everyday-objects.json');
    expect(rootTopic).toEqual(validTopicData);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/data/topics/everyday-objects.json',
      { cache: 'no-cache' },
    );

    clearRepositoryCache();
    vi.stubEnv('BASE_URL', '/Flashcards-on-Git-Hub-Pages/');
    const subpathTopic = await fetchTopicData('everyday-objects');
    expect(subpathTopic).toEqual(validTopicData);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/Flashcards-on-Git-Hub-Pages/data/topics/everyday-objects.json',
      { cache: 'no-cache' },
    );
  });

  it('caches validated TopicsRegistry and TopicData in memory so repeat calls do not re-fetch', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(validRegistry))
      .mockResolvedValueOnce(createJsonResponse(validTopicData));
    vi.stubGlobal('fetch', fetchMock);

    const reg1 = await fetchTopicsRegistry();
    const reg2 = await fetchTopicsRegistry();
    expect(reg1).toEqual(validRegistry);
    expect(reg2).toBe(reg1);

    const topic1 = await fetchTopicData('topics/everyday-objects.json');
    const topic2 = await fetchTopicData('everyday-objects');
    expect(topic1).toEqual(validTopicData);
    expect(topic2).toBe(topic1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('throws typed RepositoryError on HTTP 404 and HTTP 500', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(new Response('Server Error', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTopicsRegistry()).rejects.toMatchObject({
      name: 'RepositoryError',
      code: 'NOT_FOUND',
      status: 404,
    });

    await expect(fetchTopicData('missing-topic')).rejects.toMatchObject({
      name: 'RepositoryError',
      code: 'HTTP_ERROR',
      status: 500,
    });
  });

  it('throws typed RepositoryError on network rejection', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    const err = await fetchTopicsRegistry().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RepositoryError);
    expect(err).toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('throws typed RepositoryError on invalid JSON syntax', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response('{ invalid json', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const err = await fetchTopicsRegistry().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RepositoryError);
    expect(err).toMatchObject({
      code: 'INVALID_JSON',
    });
  });

  it('propagates ValidationError when JSON structure is invalid', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse({ schemaVersion: 999 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchTopicsRegistry()).rejects.toBeInstanceOf(ValidationError);
  });
});
