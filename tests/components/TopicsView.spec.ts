import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
import { clearRepositoryCache } from '@/data/repository';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import { FAVORITES_TOPIC_ID, type TopicData, type TopicsRegistry } from '@/types/models';
import TopicsView from '@/views/TopicsView.vue';

const sampleRegistry: TopicsRegistry = {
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
      id: 'greetings',
      title: { uk: 'Вітання', en: 'Greetings', de: 'Begrüßungen' },
      description: { uk: 'Базові фрази', en: 'Basic phrases', de: 'Grundlagen' },
      wordCount: 8,
      file: 'topics/greetings.json',
    },
    {
      id: 'food',
      title: { uk: 'Їжа та напої', en: 'Food & Drinks', de: 'Essen & Trinken' },
      description: { uk: 'У кафе', en: 'At the cafe', de: 'Im Café' },
      wordCount: 15,
      file: 'topics/food.json',
    },
    {
      id: 'travel',
      title: { uk: 'Подорожі', en: 'Travel', de: 'Reisen' },
      wordCount: 10,
      file: 'topics/travel.json',
    },
  ],
};

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createTestRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'topics', component: TopicsView },
      { path: '/topics/:topicId', name: 'study', component: { template: '<div />' } },
    ],
  });
}

async function mountTopicsView(router: Router = createTestRouter()) {
  await router.push('/');
  await router.isReady();
  const wrapper = mount(TopicsView, {
    global: {
      plugins: [router],
    },
  });
  return { wrapper, router };
}

describe('TopicsView', () => {
  beforeEach(() => {
    clearRepositoryCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('displays LoadingState while topics.json is pending, then renders TopicCard list in manifest order', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    let resolveFetch!: (value: Response) => void;
    const pendingFetch = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn<typeof fetch>().mockReturnValueOnce(pendingFetch);
    vi.stubGlobal('fetch', fetchMock);

    const { wrapper } = await mountTopicsView();

    expect(wrapper.find('.feedback-state--loading').exists()).toBe(true);
    expect(wrapper.findAll('.topic-card')).toHaveLength(0);

    resolveFetch(createJsonResponse(sampleRegistry));
    await flushPromises();

    expect(wrapper.find('.feedback-state--loading').exists()).toBe(false);
    const cards = wrapper.findAll('.topics-view__grid > .topic-card');
    expect(cards).toHaveLength(4);
    expect(cards[0]?.text()).toContain('Favorites');
    expect(cards[0]?.text()).toContain('0 cards');
    expect(cards[0]?.find('[data-testid="resume-badge"]').exists()).toBe(false);
    expect(cards[1]?.text()).toContain('Greetings');
    expect(cards[2]?.text()).toContain('Food & Drinks');
    expect(cards[3]?.text()).toContain('Travel');
    expect(useTopicsStore().registry?.topics).toHaveLength(3);

    const favoritesStore = useFavoritesStore();
    favoritesStore.toggleFavorite('greetings', 'hallo');
    favoritesStore.toggleFavorite('food', 'kaffee');
    await nextTick();
    expect(cards[0]?.text()).toContain('2 cards');
    expect(cards[0]?.find('[data-testid="resume-badge"]').exists()).toBe(false);
  });

  it('shows EmptyState when topics array is empty', async () => {
    const emptyRegistry: TopicsRegistry = { ...sampleRegistry, topics: [] };
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(createJsonResponse(emptyRegistry)),
    );

    const { wrapper } = await mountTopicsView();
    await flushPromises();

    expect(wrapper.find('.feedback-state--empty').exists()).toBe(true);
    expect(wrapper.findAll('.topic-card')).toHaveLength(0);
  });

  it('shows ErrorState on fetch or validation failure and re-fetches when Retry is activated', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse({ invalid: true }, 200))
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry));
    vi.stubGlobal('fetch', fetchMock);

    const settings = useSettingsStore();
    settings.setUiLang('en');

    const { wrapper } = await mountTopicsView();
    await flushPromises();

    const errorState = wrapper.find('.feedback-state--error');
    expect(errorState.exists()).toBe(true);
    expect(wrapper.findAll('.topic-card')).toHaveLength(0);

    const retryButton = errorState.find('button');
    expect(retryButton.exists()).toBe(true);
    await retryButton.trigger('click');
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.find('.feedback-state--error').exists()).toBe(false);
    expect(wrapper.findAll('.topic-card')).toHaveLength(4);
  });

  it('navigates to #/topics/<topicId> when clicking or keyboard-activating a TopicCard', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(createJsonResponse(sampleRegistry)),
    );

    const router = createTestRouter();
    const pushSpy = vi.spyOn(router, 'push');
    const { wrapper } = await mountTopicsView(router);
    await flushPromises();

    const cards = wrapper.findAll('.topic-card');
    expect(cards.length).toBeGreaterThan(2);

    await cards[0]?.trigger('click');
    await flushPromises();
    expect(pushSpy).toHaveBeenCalledWith(`/topics/${FAVORITES_TOPIC_ID}`);

    await router.push('/');
    await flushPromises();
    await cards[2]?.trigger('click');
    await flushPromises();
    expect(pushSpy).toHaveBeenCalledWith('/topics/food');

    await router.push('/');
    await flushPromises();
    await cards[1]?.trigger('keydown.enter');
    await flushPromises();
    expect(pushSpy).toHaveBeenCalledWith('/topics/greetings');
  });

  it('displays reconciled word count after returning from a study session whose actual words.length differed from topics.json', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const topicDataWithDifferentCount: TopicData = {
      schemaVersion: 1,
      id: 'greetings',
      words: [
        {
          id: 'hallo',
          translations: {
            de: { text: 'Hallo' },
            uk: { text: 'Привіт' },
            en: { text: 'Hello' },
          },
        },
        {
          id: 'tschuss',
          translations: {
            de: { text: 'Tschüss' },
            uk: { text: 'Бувай' },
            en: { text: 'Bye' },
          },
        },
      ],
    };

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(createJsonResponse(sampleRegistry))
      .mockResolvedValueOnce(createJsonResponse(topicDataWithDifferentCount));
    vi.stubGlobal('fetch', fetchMock);

    const topicsStore = useTopicsStore();
    const progressStore = useProgressStore();
    progressStore.setTopicProgress('greetings', 1);

    await topicsStore.loadRegistry();
    await topicsStore.loadTopic('greetings');

    const { wrapper } = await mountTopicsView();
    await flushPromises();

    const greetingsCard = wrapper.findAll('.topic-card')[1];
    expect(greetingsCard).toBeDefined();
    expect(greetingsCard?.text()).toContain('2 cards');
    expect(greetingsCard?.text()).not.toContain('8 cards');
    expect(greetingsCard?.find('[data-testid="resume-badge"]').text()).toContain('2 / 2');
  });
});
