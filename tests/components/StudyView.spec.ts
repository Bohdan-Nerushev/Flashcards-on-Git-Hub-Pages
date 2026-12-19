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
    expect(wrapper.find('.flashcard').exists()).toBe(true);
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
    expect(wrapper.text()).toContain(MESSAGES.en['study.completedTitle']);

    const restartBtn = findButtonByText(wrapper, MESSAGES.en['study.restart']);
    await restartBtn.trigger('click');
    await nextTick();

    expect(wrapper.find('.session-complete').exists()).toBe(false);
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
});
