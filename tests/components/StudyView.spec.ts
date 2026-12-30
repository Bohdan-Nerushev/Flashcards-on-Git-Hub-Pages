import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import StudyView from '@/views/StudyView.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import { createAppRouter } from '@/router';
import { clearRepositoryCache } from '@/data/repository';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import { useFavoritesStore } from '@/stores/useFavoritesStore';
import { STORAGE_KEYS } from '@/data/storage';
import type { TopicData, TopicsRegistry } from '@/types/models';

const SAMPLE_REGISTRY: TopicsRegistry = {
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
      title: { uk: 'Повсякденні речі', en: 'Everyday Objects', de: 'Alltagsgegenstände' },
      wordCount: 3,
      file: 'topics/everyday-objects.json',
    },
  ],
};

const SAMPLE_TOPIC: TopicData = {
  schemaVersion: 1,
  id: 'everyday-objects',
  words: [
    {
      id: 'chair',
      translations: {
        de: { text: 'Stuhl', article: 'der', plural: 'Stühle' },
        uk: { text: 'стілець' },
        en: { text: 'chair' },
      },
    },
    {
      id: 'table',
      translations: {
        de: { text: 'Tisch', article: 'der', plural: 'Tische' },
        uk: { text: 'стіл' },
        en: { text: 'table' },
      },
    },
    {
      id: 'book',
      translations: {
        de: { text: 'Buch', article: 'das', plural: 'Bücher' },
        uk: { text: 'книга' },
        en: { text: 'book' },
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

function findButtonByText(
  wrapper: { findAll(selector: string): ReturnType<ReturnType<typeof mount>['findAll']> },
  text: string,
) {
  const match = wrapper.findAll('button').find((btn) => btn.text().includes(text));
  if (!match) {
    throw new Error(`Button containing "${text}" not found`);
  }
  return match;
}

function findNextOrFinishButton(wrapper: ReturnType<typeof mount>) {
  const match = wrapper
    .findAll('.study-controls button')
    .find(
      (btn) =>
        btn.text().includes(MESSAGES.en['study.next']) ||
        btn.text().includes(MESSAGES.en['study.finish']),
    );
  if (!match) {
    throw new Error('Next/Finish button not found');
  }
  return match;
}

function findShuffleButton(wrapper: ReturnType<typeof mount>) {
  const match = wrapper.find('.study-controls button[aria-pressed]');
  if (!match.exists()) {
    throw new Error('Shuffle button not found');
  }
  return match;
}

async function mountStudyView(topicId = 'everyday-objects') {
  const router = createAppRouter();
  await router.push(`/topics/${topicId}`);
  await router.isReady();

  const wrapper = mount(StudyView, {
    attachTo: document.body,
    global: {
      plugins: [router],
    },
  });

  return { wrapper, router };
}

describe('StudyView', () => {
  let originalRaf: typeof window.requestAnimationFrame;
  let originalCancelRaf: typeof window.cancelAnimationFrame;

  beforeEach(() => {
    localStorage.clear();
    clearRepositoryCache();
    setActivePinia(createPinia());
    const settings = useSettingsStore();
    settings.setUiLang('en');
    settings.setSourceLang('de');
    settings.setTargetLang('uk');
    originalRaf = window.requestAnimationFrame;
    originalCancelRaf = window.cancelAnimationFrame;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
    document.body.innerHTML = '';
  });

  it('loads topic JSON on route entry, shows LoadingState, then renders FlashcardItem, DirectionToggle, ProgressBar, counter, and StudyControls', async () => {
    let resolveTopicFetch!: (res: Response) => void;
    const topicFetchPromise = new Promise<Response>((resolve) => {
      resolveTopicFetch = resolve;
    });

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('topics.json')) {
          return Promise.resolve(createJsonResponse(SAMPLE_REGISTRY));
        }
        return topicFetchPromise;
      }),
    );

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    expect(wrapper.find('[role="status"][aria-busy="true"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(MESSAGES.en['state.loading']);

    resolveTopicFetch(createJsonResponse(SAMPLE_TOPIC));
    await flushPromises();
    await nextTick();

    expect(wrapper.find('[role="status"][aria-busy="true"]').exists()).toBe(false);
    expect(wrapper.find('.study-view__stage .study-view__card-slot .flashcard').exists()).toBe(true);
    expect(wrapper.find('.study-view__card-slot .study-controls').exists()).toBe(false);
    expect(wrapper.find('.study-view__stage > .study-controls').exists()).toBe(true);
    expect(wrapper.find('[data-testid="direction-toggle"]').exists()).toBe(true);
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(true);
    expect(wrapper.find('.study-controls').exists()).toBe(true);
    expect(wrapper.text()).toContain('1 / 3');
    expect(wrapper.text()).toContain('Stuhl');

    wrapper.unmount();
  });

  it('loads registry on deep-link when registry is null, resolving custom meta.file, localized title, and supportedLanguages', async () => {
    const customRegistry: TopicsRegistry = {
      ...SAMPLE_REGISTRY,
      topics: [
        {
          id: 'custom-slug',
          title: { uk: 'Власна тема', en: 'Custom Topic Title', de: 'Benutzerdefiniertes Thema' },
          wordCount: 3,
          file: 'topics/custom-path.json',
        },
      ],
    };

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('topics.json')) {
        return Promise.resolve(createJsonResponse(customRegistry));
      }
      if (url.endsWith('topics/custom-path.json')) {
        return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const topicsStore = useTopicsStore();
    expect(topicsStore.registry).toBeNull();

    const { wrapper } = await mountStudyView('custom-slug');
    await flushPromises();
    await nextTick();

    expect(topicsStore.registry).not.toBeNull();
    expect(topicsStore.registry?.supportedLanguages).toHaveLength(3);
    expect(wrapper.find('h1').text()).toBe('Custom Topic Title');
    expect(wrapper.text()).toContain('Stuhl');
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('topics.json'), expect.any(Object));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('topics/custom-path.json'),
      expect.any(Object),
    );

    wrapper.unmount();
  });

  it('supports keyboard shortcuts (Space/Enter flip, ArrowLeft/ArrowRight navigate) outside modal/buttons and ignores them when dialog is open', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    const flashcard = () => wrapper.find('.flashcard');
    expect(flashcard().classes()).not.toContain('is-flipped');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await nextTick();
    expect(flashcard().classes()).toContain('is-flipped');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await nextTick();
    expect(flashcard().classes()).not.toContain('is-flipped');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await nextTick();
    expect(wrapper.text()).toContain('2 / 3');
    expect(wrapper.text()).toContain('Tisch');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await nextTick();
    expect(wrapper.text()).toContain('1 / 3');
    expect(wrapper.text()).toContain('Stuhl');

    // Focus on a button: Space/Enter must NOT flip via global shortcut
    const directionBtn = wrapper.find('[data-testid="direction-toggle"]').element as HTMLButtonElement;
    directionBtn.focus();
    directionBtn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await nextTick();
    expect(flashcard().classes()).not.toContain('is-flipped');

    // Open dialog: all keyboard shortcuts must be ignored
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await nextTick();
    expect(flashcard().classes()).not.toContain('is-flipped');
    expect(wrapper.text()).toContain('1 / 3');

    wrapper.unmount();
  });

  it('resets flip state with zero transition flash (no-transition + double requestAnimationFrame) and cancels pending rAF on unmount', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const rafCallbacks: FrameRequestCallback[] = [];
    let nextRafId = 1;
    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return nextRafId++;
    });
    const cancelRafSpy = vi.fn();
    window.cancelAnimationFrame = cancelRafSpy;

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    // Flip card 1
    await wrapper.find('.flashcard').trigger('click');
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('is-flipped');

    // Advance to card 2 while flipped
    await findNextOrFinishButton(wrapper).trigger('click');
    await nextTick();

    expect(wrapper.find('.flashcard').classes()).not.toContain('is-flipped');
    expect(wrapper.find('.flashcard').classes()).toContain('no-transition');
    expect(rafCallbacks.length).toBe(1);

    // Flush 1st rAF -> schedules 2nd rAF, no-transition still active
    rafCallbacks.splice(0).forEach((cb) => cb(16));
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('no-transition');
    expect(rafCallbacks.length).toBe(1);

    // Flush 2nd rAF -> restores transition
    rafCallbacks.splice(0).forEach((cb) => cb(32));
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).not.toContain('no-transition');

    // Flip card 2 and toggle direction, then unmount before rAF completes
    await wrapper.find('.flashcard').trigger('click');
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('is-flipped');

    await wrapper.find('[data-testid="direction-toggle"]').trigger('click');
    await nextTick();

    expect(wrapper.find('.flashcard').classes()).not.toContain('is-flipped');
    expect(wrapper.find('.flashcard').classes()).toContain('no-transition');
    expect(rafCallbacks.length).toBe(1);

    wrapper.unmount();
    expect(cancelRafSpy).toHaveBeenCalled();
  });

  it('renders SessionComplete when advancing past the last card and resets to card 1 on Restart', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    const clickNext = async () => {
      await findNextOrFinishButton(wrapper).trigger('click');
      await nextTick();
    };

    await clickNext(); // card 2
    await clickNext(); // card 3
    await clickNext(); // past last card -> complete

    expect(wrapper.find('.session-complete').exists()).toBe(true);
    expect(wrapper.find('.study-view__stage--complete').exists()).toBe(true);
    expect(wrapper.find('.study-view__title').exists()).toBe(false);
    expect(wrapper.find('.session-complete__stat').text()).toBe('3 / 3');
    expect(wrapper.text()).toContain(MESSAGES.en['study.completedTitle']);
    expect(wrapper.find('[aria-live="polite"]').text()).toContain(MESSAGES.en['study.completedTitle']);

    const restartBtn = findButtonByText(wrapper, MESSAGES.en['study.restart']);
    await restartBtn.trigger('click');
    await nextTick();

    expect(wrapper.find('.session-complete').exists()).toBe(false);
    expect(wrapper.find('.study-view__title').exists()).toBe(true);
    expect(wrapper.find('.flashcard').exists()).toBe(true);
    expect(wrapper.text()).toContain('1 / 3');
    expect(useProgressStore().getTopicProgress('everyday-objects')?.currentIndex).toBe(0);

    wrapper.unmount();
  });

  it('toggles Shuffle in memory without overwriting persisted sequential currentIndex', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const progressStore = useProgressStore();
    progressStore.setTopicProgress('everyday-objects', 1, 1000);

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    expect(wrapper.text()).toContain('2 / 3');

    const shuffleBtn = findShuffleButton(wrapper);
    await shuffleBtn.trigger('click');
    await nextTick();

    expect(shuffleBtn.attributes('aria-pressed')).toBe('true');
    // Navigating while shuffled must not overwrite sequential progress index (1)
    await findNextOrFinishButton(wrapper).trigger('click');
    await nextTick();

    expect(progressStore.getTopicProgress('everyday-objects')?.currentIndex).toBe(1);

    // Toggling shuffle off restores sequential position
    await shuffleBtn.trigger('click');
    await nextTick();
    expect(shuffleBtn.attributes('aria-pressed')).toBe('false');
    expect(wrapper.text()).toContain('2 / 3');

    wrapper.unmount();
  });

  it('renders EmptyState for words: [] and ErrorState with Retry and Back to Topics for 404 or malformed JSON', async () => {
    // Empty deck
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          createJsonResponse({
            schemaVersion: 1,
            id: 'empty-topic',
            words: [],
          }),
        ),
      ),
    );

    const { wrapper: emptyWrapper, router: emptyRouter } = await mountStudyView('empty-topic');
    await flushPromises();
    await nextTick();

    const emptyState = emptyWrapper.findComponent(EmptyState);
    expect(emptyState.exists()).toBe(true);
    expect(emptyWrapper.text()).toContain(MESSAGES.en['state.empty']);
    const pushSpyEmpty = vi.spyOn(emptyRouter, 'push');
    await emptyState.find('button').trigger('click');
    expect(pushSpyEmpty).toHaveBeenCalledWith('/');
    emptyWrapper.unmount();

    // 404 error -> Retry succeeds
    clearRepositoryCache();
    setActivePinia(createPinia());
    useSettingsStore().setUiLang('en');
    useTopicsStore().registry = SAMPLE_REGISTRY;

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(createJsonResponse(SAMPLE_TOPIC));
    vi.stubGlobal('fetch', fetchMock);

    const { wrapper: errorWrapper, router: errorRouter } = await mountStudyView('unknown-topic');
    await flushPromises();
    await nextTick();

    expect(errorWrapper.find('[role="alert"]').exists()).toBe(true);
    const retryBtn = findButtonByText(errorWrapper, MESSAGES.en['state.retry']);
    const backBtnInitial = findButtonByText(errorWrapper, MESSAGES.en['study.back']);
    expect(retryBtn.exists()).toBe(true);
    expect(backBtnInitial.exists()).toBe(true);

    const pushSpyErr = vi.spyOn(errorRouter, 'push');
    await retryBtn.trigger('click');
    await flushPromises();
    await nextTick();

    expect(errorWrapper.find('[role="alert"]').exists()).toBe(false);
    expect(errorWrapper.find('.flashcard').exists()).toBe(true);

    // Back to Topics button on ErrorState navigates to '/'
    clearRepositoryCache();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('Not Found', { status: 404 }))));
    await errorRouter.push('/topics/missing-topic-2');
    await flushPromises();
    await nextTick();

    const backBtn = findButtonByText(errorWrapper.find('[role="alert"]'), MESSAGES.en['study.back']);
    await backBtn.trigger('click');
    expect(pushSpyErr).toHaveBeenCalledWith('/');
    errorWrapper.unmount();

    // Malformed JSON
    clearRepositoryCache();
    setActivePinia(createPinia());
    useSettingsStore().setUiLang('en');
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response('{not-valid-json', {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      ),
    );

    const { wrapper: malformedWrapper } = await mountStudyView('broken-topic');
    await flushPromises();
    await nextTick();
    expect(malformedWrapper.find('[role="alert"]').exists()).toBe(true);
    malformedWrapper.unmount();
  });

  it('updates aria-live="polite" region on card change and flip and cleans up on route change', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const { wrapper, router } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    const liveRegion = wrapper.find('[aria-live="polite"]');
    expect(liveRegion.exists()).toBe(true);
    const initialAnnouncement = liveRegion.text();
    expect(initialAnnouncement).toContain('Stuhl');

    await wrapper.find('.flashcard').trigger('click');
    await nextTick();
    const flippedAnnouncement = liveRegion.text();
    expect(flippedAnnouncement).not.toBe(initialAnnouncement);
    expect(flippedAnnouncement).toContain('стілець');

    await findNextOrFinishButton(wrapper).trigger('click');
    await nextTick();
    const nextCardAnnouncement = liveRegion.text();
    expect(nextCardAnnouncement).toContain('Tisch');
    expect(nextCardAnnouncement).toContain('2 / 3');

    // Route topicId change triggers reload
    const topicsStore = useTopicsStore();
    const loadSpy = vi.spyOn(topicsStore, 'loadTopic');
    await router.push('/topics/another-topic');
    await flushPromises();
    expect(loadSpy).toHaveBeenCalledWith('another-topic');

    wrapper.unmount();
  });

  it('renders mobile settings button with settings.title aria-label, invokes injected openSettings, and shows full topic title', async () => {
    useTopicsStore().registry = SAMPLE_REGISTRY;
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const openSettingsSpy = vi.fn();
    const router = createAppRouter();
    await router.push('/topics/everyday-objects');
    await router.isReady();

    const wrapper = mount(StudyView, {
      attachTo: document.body,
      global: {
        plugins: [router],
        provide: {
          openSettings: openSettingsSpy,
        },
      },
    });
    await flushPromises();
    await nextTick();

    const settingsBtn = wrapper.find('[data-testid="study-mobile-settings-btn"]');
    expect(settingsBtn.exists()).toBe(true);
    expect(settingsBtn.attributes('aria-label')).toBe(MESSAGES.en['settings.title']);
    expect(wrapper.find('.study-view__title').text()).toBe('Everyday Objects');

    await settingsBtn.trigger('click');
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);

    wrapper.unmount();
  });

  describe('Favorites mode (#/topics/favorites)', () => {
    const MULTI_REGISTRY: TopicsRegistry = {
      ...SAMPLE_REGISTRY,
      topics: [
        ...SAMPLE_REGISTRY.topics,
        {
          id: 'food',
          title: { uk: 'Їжа', en: 'Food', de: 'Essen' },
          wordCount: 1,
          file: 'topics/food.json',
        },
        {
          id: 'travel',
          title: { uk: 'Подорожі', en: 'Travel', de: 'Reisen' },
          wordCount: 1,
          file: 'topics/travel.json',
        },
      ],
    };

    const FOOD_TOPIC: TopicData = {
      schemaVersion: 1,
      id: 'food',
      words: [
        {
          id: 'bread',
          translations: {
            de: { text: 'Brot', article: 'das' },
            uk: { text: 'хліб' },
            en: { text: 'bread' },
          },
        },
      ],
    };

    it('renders EmptyState with favorites.empty and makes 0 deck fetches when no favorites exist', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const fetchMock = vi.fn(() => Promise.resolve(new Response('Unexpected fetch', { status: 500 })));
      vi.stubGlobal('fetch', fetchMock);

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      const emptyState = wrapper.findComponent(EmptyState);
      expect(emptyState.exists()).toBe(true);
      expect(wrapper.text()).toContain(MESSAGES.en['favorites.empty']);
      expect(fetchMock).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('selectively cold-loads only favorite topic IDs via loadMultipleTopics', async () => {
      const topicsStore = useTopicsStore();
      topicsStore.registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('everyday-objects', 'book');
      favoritesStore.toggleFavorite('food', 'bread');

      const loadMultipleSpy = vi.spyOn(topicsStore, 'loadMultipleTopics');
      const fetchMock = vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('topics/everyday-objects.json')) {
          return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
        }
        if (url.endsWith('topics/food.json')) {
          return Promise.resolve(createJsonResponse(FOOD_TOPIC));
        }
        return Promise.resolve(new Response('Not Found', { status: 404 }));
      });
      vi.stubGlobal('fetch', fetchMock);

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(loadMultipleSpy).toHaveBeenCalledWith(['everyday-objects', 'food']);
      expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('travel'), expect.any(Object));
      expect(wrapper.find('h1').text()).toBe(MESSAGES.en['favorites.title']);
      expect(wrapper.text()).toContain('1 / 3');
      expect(wrapper.text()).toContain('Stuhl');

      wrapper.unmount();
    });

    it('handles partial failure gracefully when at least one favorite topic loads', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('food', 'bread');

      // Partial failure: everyday-objects succeeds, food fails
      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('1 / 1');
      expect(wrapper.text()).toContain('Stuhl');
      wrapper.unmount();
    });

    it('renders ErrorState with Retry when cached topic has only deleted wordIds and another topic fails to fetch', async () => {
      const topicsStore = useTopicsStore();
      topicsStore.registry = MULTI_REGISTRY;
      topicsStore.topicsById['everyday-objects'] = SAMPLE_TOPIC;

      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'deleted-word-id');
      favoritesStore.toggleFavorite('food', 'bread');

      let shouldFailFood = true;
      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/food.json')) {
            return shouldFailFood
              ? Promise.resolve(new Response('Not Found', { status: 404 }))
              : Promise.resolve(createJsonResponse(FOOD_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(wrapper.findComponent(EmptyState).exists()).toBe(false);
      const alert = wrapper.find('[role="alert"]');
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain('HTTP 404');

      shouldFailFood = false;
      const retryBtn = findButtonByText(wrapper, MESSAGES.en['state.retry']);
      await retryBtn.trigger('click');
      await flushPromises();
      await nextTick();

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('1 / 1');
      expect(wrapper.text()).toContain('Brot');

      wrapper.unmount();
    });

    it('lazily ignores missing or deleted word IDs without mutating favoritesStore', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('everyday-objects', 'deleted-word-id');

      vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(wrapper.text()).toContain('1 / 1');
      expect(wrapper.text()).toContain('Stuhl');
      expect(favoritesStore.getTopicFavoriteIds('everyday-objects')).toEqual([
        'chair',
        'deleted-word-id',
      ]);

      wrapper.unmount();
    });

    it('maps origin topicId when toggling favorites and preserves mid-session snapshot without persisting progress', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('food', 'bread');

      const progressStore = useProgressStore();
      progressStore.setTopicProgress('favorites', 1, 1000);

      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          if (url.endsWith('topics/food.json')) {
            return Promise.resolve(createJsonResponse(FOOD_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      // Always starts at card 1 in Favorites mode (persistProgress: false)
      expect(wrapper.text()).toContain('1 / 2');
      expect(wrapper.text()).toContain('Stuhl');

      // Unfavorite card 1 mid-session
      const starBtn = wrapper.find('.flashcard__face--front .flashcard__header button');
      expect(starBtn.attributes('aria-pressed')).toBe('true');
      await starBtn.trigger('click');
      await nextTick();

      // Store updated immediately, but card stays in current session snapshot
      expect(favoritesStore.isFavorite('everyday-objects', 'chair')).toBe(false);
      expect(starBtn.attributes('aria-pressed')).toBe('false');
      expect(wrapper.text()).toContain('1 / 2');
      expect(wrapper.text()).toContain('Stuhl');

      // Advance to card 2 ('bread' from 'food') and unfavorite it -> maps to origin 'food'
      await findNextOrFinishButton(wrapper).trigger('click');
      await nextTick();
      expect(wrapper.text()).toContain('2 / 2');
      expect(wrapper.text()).toContain('Brot');

      await wrapper.find('.flashcard__face--front .flashcard__header button').trigger('click');
      await nextTick();
      expect(favoritesStore.isFavorite('food', 'bread')).toBe(false);

      // 'favorites' progress was never overwritten by navigation
      const rawProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) ?? '{}');
      expect(rawProgress.favorites?.currentIndex).toBe(1);

      wrapper.unmount();
    });

    it('renders ErrorState (not LoadingState) when cold-loading Favorites and loadRegistry() fails, and recovers on Retry', async () => {
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');

      let shouldFailRegistry = true;
      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics.json')) {
            return shouldFailRegistry
              ? Promise.resolve(new Response('Server Error', { status: 500 }))
              : Promise.resolve(createJsonResponse(MULTI_REGISTRY));
          }
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(wrapper.find('[role="status"][aria-busy="true"]').exists()).toBe(false);
      expect(wrapper.find('[role="alert"]').exists()).toBe(true);

      shouldFailRegistry = false;
      const retryBtn = findButtonByText(wrapper, MESSAGES.en['state.retry']);
      await retryBtn.trigger('click');
      await flushPromises();
      await nextTick();

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('1 / 1');
      expect(wrapper.text()).toContain('Stuhl');

      wrapper.unmount();
    });

    it('preserves shuffle order and cursor when unfavoriting mid-session in Favorites mode', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('food', 'bread');

      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          if (url.endsWith('topics/food.json')) {
            return Promise.resolve(createJsonResponse(FOOD_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      const shuffleBtn = findShuffleButton(wrapper);
      await shuffleBtn.trigger('click');
      await nextTick();
      expect(shuffleBtn.attributes('aria-pressed')).toBe('true');

      const cardTextBefore = wrapper.find('.flashcard__face--front .flashcard__text').text();
      const starBtn = wrapper.find('.flashcard__face--front .flashcard__header button');
      await starBtn.trigger('click');
      await nextTick();

      expect(starBtn.attributes('aria-pressed')).toBe('false');
      expect(shuffleBtn.attributes('aria-pressed')).toBe('true');
      expect(wrapper.text()).toContain('1 / 2');
      expect(wrapper.find('.flashcard__face--front .flashcard__text').text()).toBe(cardTextBefore);

      wrapper.unmount();
    });

    it('renders EmptyState with favorites.empty when all saved wordIds are deleted from loaded decks', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'deleted-word-1');
      favoritesStore.toggleFavorite('food', 'deleted-word-2');

      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          if (url.endsWith('topics/food.json')) {
            return Promise.resolve(createJsonResponse(FOOD_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(wrapper.findComponent(EmptyState).exists()).toBe(true);
      expect(wrapper.text()).toContain(MESSAGES.en['favorites.empty']);

      wrapper.unmount();
    });

    it('dynamically switches persistProgress across route reuse (everyday-objects -> favorites -> everyday-objects)', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');
      favoritesStore.toggleFavorite('food', 'bread');

      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return Promise.resolve(createJsonResponse(SAMPLE_TOPIC));
          }
          if (url.endsWith('topics/food.json')) {
            return Promise.resolve(createJsonResponse(FOOD_TOPIC));
          }
          return Promise.resolve(new Response('Not Found', { status: 404 }));
        }),
      );

      const { wrapper, router } = await mountStudyView('everyday-objects');
      await flushPromises();
      await nextTick();

      // Normal topic persists progress
      await findNextOrFinishButton(wrapper).trigger('click');
      await nextTick();
      expect(useProgressStore().getTopicProgress('everyday-objects')?.currentIndex).toBe(1);

      // Navigate to favorites -> must NOT persist 'favorites' progress
      await router.push('/topics/favorites');
      await flushPromises();
      await nextTick();
      expect(wrapper.text()).toContain('1 / 2');
      await findNextOrFinishButton(wrapper).trigger('click');
      await nextTick();
      expect(useProgressStore().getTopicProgress('favorites')).toBeUndefined();

      // Navigate back to everyday-objects -> restores persisted index 1 and persists again
      await router.push('/topics/everyday-objects');
      await flushPromises();
      await nextTick();
      expect(wrapper.text()).toContain('2 / 3');
      await findNextOrFinishButton(wrapper).trigger('click');
      await nextTick();
      expect(useProgressStore().getTopicProgress('everyday-objects')?.currentIndex).toBe(2);

      wrapper.unmount();
    });

    it('filters out deleted/unknown topics against registry.topics with 0 deck fetches and renders EmptyState', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('deleted-topic-slug', 'chair');

      const fetchMock = vi.fn(() => Promise.resolve(new Response('Unexpected fetch', { status: 500 })));
      vi.stubGlobal('fetch', fetchMock);

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      expect(fetchMock).not.toHaveBeenCalled();
      expect(wrapper.findComponent(EmptyState).exists()).toBe(true);
      expect(wrapper.text()).toContain(MESSAGES.en['favorites.empty']);

      wrapper.unmount();
    });

    it('ignores stale Favorites fetch results on fast route switch or unmount', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');

      let resolveDeck!: (res: Response) => void;
      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
          const url = String(input);
          if (url.endsWith('topics/everyday-objects.json')) {
            return new Promise<Response>((resolve) => {
              resolveDeck = resolve;
            });
          }
          return Promise.resolve(createJsonResponse(FOOD_TOPIC));
        }),
      );

      const { wrapper, router } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      // Switch route before Favorites deck resolves
      await router.push('/topics/food');
      await flushPromises();
      await nextTick();

      resolveDeck(createJsonResponse(SAMPLE_TOPIC));
      await flushPromises();
      await nextTick();

      // Still on food topic, not overwritten by stale Favorites load
      expect(wrapper.find('h1').text()).toBe('Food');
      expect(wrapper.text()).toContain('Brot');

      wrapper.unmount();
    });

    it('surfaces real fetch error on full deck failure when registry is loaded and recovers on Retry', async () => {
      useTopicsStore().registry = MULTI_REGISTRY;
      const favoritesStore = useFavoritesStore();
      favoritesStore.toggleFavorite('everyday-objects', 'chair');

      let shouldFailDeck = true;
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          shouldFailDeck
            ? Promise.resolve(new Response('Not Found', { status: 404 }))
            : Promise.resolve(createJsonResponse(SAMPLE_TOPIC)),
        ),
      );

      const { wrapper } = await mountStudyView('favorites');
      await flushPromises();
      await nextTick();

      const alert = wrapper.find('[role="alert"]');
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain('HTTP 404');

      shouldFailDeck = false;
      const retryBtn = findButtonByText(wrapper, MESSAGES.en['state.retry']);
      await retryBtn.trigger('click');
      await flushPromises();
      await nextTick();

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
      expect(wrapper.text()).toContain('1 / 1');
      expect(wrapper.text()).toContain('Stuhl');

      wrapper.unmount();
    });
  });
});
