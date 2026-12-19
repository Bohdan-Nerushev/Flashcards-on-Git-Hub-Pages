import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import StudyView from '@/views/StudyView.vue';
import { createAppRouter } from '@/router';
import { clearRepositoryCache } from '@/data/repository';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import type { TopicData } from '@/types/models';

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

  beforeEach(() => {
    localStorage.clear();
    clearRepositoryCache();
    setActivePinia(createPinia());
    const settings = useSettingsStore();
    settings.setUiLang('en');
    settings.setSourceLang('de');
    settings.setTargetLang('uk');
    originalRaf = window.requestAnimationFrame;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.requestAnimationFrame = originalRaf;
    document.body.innerHTML = '';
  });

  it('loads topic JSON on route entry, shows LoadingState, then renders FlashcardItem, DirectionToggle, ProgressBar, counter, and StudyControls', async () => {
    let resolveFetch!: (res: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.stubGlobal('fetch', vi.fn(() => fetchPromise));

    const { wrapper } = await mountStudyView('everyday-objects');
    await nextTick();

    expect(wrapper.find('[role="status"][aria-busy="true"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(MESSAGES.en['state.loading']);

    resolveFetch(createJsonResponse(SAMPLE_TOPIC));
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

  it('supports keyboard shortcuts (Space/Enter flip, ArrowLeft/ArrowRight navigate) outside modal/buttons and ignores them when dialog is open', async () => {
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

  it('resets flip state with zero transition flash (no-transition + requestAnimationFrame) when switching cards or toggling direction', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const rafCallbacks: FrameRequestCallback[] = [];
    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    // Flip card 1
    await wrapper.find('.flashcard').trigger('click');
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('is-flipped');

    // Advance to card 2 while flipped
    const nextButton = wrapper.findAll('.study-controls button').at(2)!;
    await nextButton.trigger('click');
    await nextTick();

    expect(wrapper.find('.flashcard').classes()).not.toContain('is-flipped');
    expect(wrapper.find('.flashcard').classes()).toContain('no-transition');
    expect(rafCallbacks.length).toBeGreaterThan(0);

    // Flush rAF restores transition
    rafCallbacks.splice(0).forEach((cb) => cb(16));
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).not.toContain('no-transition');

    // Flip card 2 and toggle direction
    await wrapper.find('.flashcard').trigger('click');
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('is-flipped');

    await wrapper.find('[data-testid="direction-toggle"]').trigger('click');
    await nextTick();

    expect(wrapper.find('.flashcard').classes()).not.toContain('is-flipped');
    expect(wrapper.find('.flashcard').classes()).toContain('no-transition');

    rafCallbacks.splice(0).forEach((cb) => cb(32));
    await nextTick();
    expect(wrapper.find('.flashcard').classes()).not.toContain('no-transition');

    wrapper.unmount();
  });

  it('renders SessionComplete when advancing past the last card and resets to card 1 on Restart', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    const clickNext = async () => {
      const nextBtn = wrapper.findAll('.study-controls button').at(2)!;
      await nextBtn.trigger('click');
      await nextTick();
    };

    await clickNext(); // card 2
    await clickNext(); // card 3
    await clickNext(); // past last card -> complete

    expect(wrapper.find('.session-complete').exists()).toBe(true);
    expect(wrapper.text()).toContain(MESSAGES.en['study.completedTitle']);

    const restartBtn = wrapper.find('.session-complete button');
    await restartBtn.trigger('click');
    await nextTick();

    expect(wrapper.find('.session-complete').exists()).toBe(false);
    expect(wrapper.find('.flashcard').exists()).toBe(true);
    expect(wrapper.text()).toContain('1 / 3');
    expect(useProgressStore().getTopicProgress('everyday-objects')?.currentIndex).toBe(0);

    wrapper.unmount();
  });

  it('toggles Shuffle in memory without overwriting persisted sequential currentIndex', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(createJsonResponse(SAMPLE_TOPIC))));

    const progressStore = useProgressStore();
    progressStore.setTopicProgress('everyday-objects', 1, 1000);

    const { wrapper } = await mountStudyView('everyday-objects');
    await flushPromises();
    await nextTick();

    expect(wrapper.text()).toContain('2 / 3');

    const shuffleBtn = wrapper.findAll('.study-controls button').at(1)!;
    await shuffleBtn.trigger('click');
    await nextTick();

    expect(shuffleBtn.attributes('aria-pressed')).toBe('true');
    // Navigating while shuffled must not overwrite sequential progress index (1)
    const nextBtn = wrapper.findAll('.study-controls button').at(2)!;
    await nextBtn.trigger('click');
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

    expect(emptyWrapper.find('.feedback-state--empty').exists()).toBe(true);
    expect(emptyWrapper.text()).toContain(MESSAGES.en['state.empty']);
    const pushSpyEmpty = vi.spyOn(emptyRouter, 'push');
    await emptyWrapper.find('.feedback-state--empty button').trigger('click');
    expect(pushSpyEmpty).toHaveBeenCalledWith('/');
    emptyWrapper.unmount();

    // 404 error -> Retry succeeds
    clearRepositoryCache();
    setActivePinia(createPinia());
    useSettingsStore().setUiLang('en');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(createJsonResponse(SAMPLE_TOPIC));
    vi.stubGlobal('fetch', fetchMock);

    const { wrapper: errorWrapper, router: errorRouter } = await mountStudyView('unknown-topic');
    await flushPromises();
    await nextTick();

    expect(errorWrapper.find('[role="alert"]').exists()).toBe(true);
    const buttons = errorWrapper.findAll('[role="alert"] button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.text()).toBe(MESSAGES.en['state.retry']);
    expect(buttons[1]?.text()).toBe(MESSAGES.en['study.back']);

    const pushSpyErr = vi.spyOn(errorRouter, 'push');
    await buttons[0]!.trigger('click');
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

    const backBtn = errorWrapper.findAll('[role="alert"] button')[1]!;
    await backBtn.trigger('click');
    expect(pushSpyErr).toHaveBeenCalledWith('/');
    errorWrapper.unmount();

    // Malformed JSON
    clearRepositoryCache();
    setActivePinia(createPinia());
    useSettingsStore().setUiLang('en');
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

    const nextBtn = wrapper.findAll('.study-controls button').at(2)!;
    await nextBtn.trigger('click');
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
