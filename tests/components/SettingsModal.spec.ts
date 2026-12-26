import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { nextTick, defineComponent } from 'vue';
import App from '@/App.vue';
import AppShell from '@/components/layout/AppShell.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';
import { createAppRouter } from '@/router';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import { useStudySession } from '@/composables/useStudySession';
import { STORAGE_KEYS } from '@/data/storage';
import { MESSAGES } from '@/i18n/messages';
import type { WordEntry } from '@/types/models';

const SAMPLE_WORDS: WordEntry[] = [
  {
    id: 'w1',
    translations: {
      de: { text: 'der Tisch', article: 'der' },
      uk: { text: 'стіл' },
      en: { text: 'table' },
    },
  },
  {
    id: 'w2',
    translations: {
      de: { text: 'das Buch', article: 'das' },
      uk: { text: 'книга' },
      en: { text: 'book' },
    },
  },
];

function stubMatchMedia(initialDark = false): void {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: initialDark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
}

describe('SettingsModal and AppShell/AppHeader integration', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    stubMatchMedia(false);
    document.body.innerHTML = '';
    document.body.style.overflow = '';
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    document.body.innerHTML = '';
    document.body.style.overflow = '';
    document.documentElement.removeAttribute('data-theme');
  });

  it('opens from AppHeader trigger on both TopicsView and StudyView without altering the active route or card position', async () => {
    const router = createAppRouter();
    await router.push('/');
    await router.isReady();

    const appWrapper = mount(App, {
      attachTo: document.body,
      global: {
        plugins: [router],
      },
    });
    await flushPromises();

    expect(appWrapper.find('[role="dialog"]').exists()).toBe(false);

    const triggerOnTopics = appWrapper.find('button.app-header__settings-btn');
    await triggerOnTopics.trigger('click');
    await nextTick();

    expect(appWrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(router.currentRoute.value.name).toBe('topics');
    expect(router.currentRoute.value.fullPath).toBe('/');

    // Close modal before navigating to StudyView
    await appWrapper.find('[data-testid="settings-close-btn"]').trigger('click');
    await nextTick();
    expect(appWrapper.find('[role="dialog"]').exists()).toBe(false);

    await router.push('/topics/everyday-objects');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('study');

    // Also verify card position in an active study session inside AppShell is preserved
    let sessionRef: ReturnType<typeof useStudySession> | null = null;
    const StudySlotHarness = defineComponent({
      setup() {
        const session = useStudySession('everyday-objects', SAMPLE_WORDS);
        session.next();
        sessionRef = session;
        return { session };
      },
      template: '<div data-testid="study-pos">{{ session.position.value }}</div>',
    });

    const shellWrapper = mount(AppShell, {
      attachTo: document.body,
      global: {
        plugins: [router],
      },
      slots: {
        default: StudySlotHarness,
      },
    });
    await flushPromises();

    expect(sessionRef!.position.value).toBe(2);
    expect(shellWrapper.find('[data-testid="study-pos"]').text()).toBe('2');

    await shellWrapper.find('button.app-header__settings-btn').trigger('click');
    await nextTick();

    expect(shellWrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(router.currentRoute.value.fullPath).toBe('/topics/everyday-objects');
    expect(sessionRef!.position.value).toBe(2);

    appWrapper.unmount();
    shellWrapper.unmount();
  });

  it('traps keyboard Tab and Shift+Tab focus inside the modal while open', async () => {
    const router = createAppRouter();
    await router.push('/');
    await router.isReady();

    const wrapper = mount(AppShell, {
      attachTo: document.body,
      global: {
        plugins: [router],
      },
    });
    await flushPromises();

    await wrapper.find('button.app-header__settings-btn').trigger('click');
    await nextTick();

    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.attributes('aria-modal')).toBe('true');
    expect(dialog.attributes('aria-labelledby')).toBeTruthy();

    const focusables = dialog.element.querySelectorAll<HTMLElement>(
      'button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    expect(focusables.length).toBeGreaterThan(2);

    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;

    // Focus last element and press Tab -> wraps to first
    last.focus();
    expect(document.activeElement).toBe(last);

    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.dispatchEvent(tabEvent);
    await nextTick();
    expect(document.activeElement).toBe(first);

    // Focus first element and press Shift+Tab -> wraps to last
    first.focus();
    expect(document.activeElement).toBe(first);

    const shiftTabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    await nextTick();
    expect(document.activeElement).toBe(last);

    wrapper.unmount();
  });

  it('closes on Escape key, backdrop click, or close button click, restoring focus to the Settings trigger button', async () => {
    const router = createAppRouter();
    await router.push('/');
    await router.isReady();

    const wrapper = mount(AppShell, {
      attachTo: document.body,
      global: {
        plugins: [router],
      },
    });
    await flushPromises();

    const trigger = wrapper.find('button.app-header__settings-btn');
    const triggerEl = trigger.element as HTMLButtonElement;

    // 1. Escape key
    triggerEl.focus();
    await trigger.trigger('click');
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(triggerEl);

    // 2. Backdrop click (clicking dialog itself should NOT close)
    await trigger.trigger('click');
    await nextTick();
    await wrapper.find('[role="dialog"]').trigger('click');
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    await wrapper.find('[data-testid="settings-backdrop"]').trigger('click');
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(triggerEl);

    // 3. Close button click
    await trigger.trigger('click');
    await nextTick();
    await wrapper.find('[data-testid="settings-close-btn"]').trigger('click');
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.activeElement).toBe(triggerEl);

    wrapper.unmount();
  });

  it('updates useSettingsStore immediately and persists to flashcards:v1:settings when changing language pair, UI language, or theme', async () => {
    const settingsStore = useSettingsStore();
    const topicsStore = useTopicsStore();
    topicsStore.registry = {
      schemaVersion: 1,
      defaultSourceLang: 'de',
      defaultTargetLang: 'uk',
      supportedLanguages: [
        { code: 'de', name: 'German', nativeName: 'Deutsch' },
        { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
        { code: 'en', name: 'English', nativeName: 'English' },
      ],
      topics: [],
    };

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      attachTo: document.body,
    });
    await nextTick();

    const sourceSelect = wrapper.find<HTMLSelectElement>('#settings-source-lang');
    const targetSelect = wrapper.find<HTMLSelectElement>('#settings-target-lang');
    const uiLangSelect = wrapper.find<HTMLSelectElement>('#settings-ui-lang');

    expect(sourceSelect.findAll('option').map((o) => o.element.value)).toEqual(['de', 'uk', 'en']);
    expect(sourceSelect.findAll('option').map((o) => o.text())).toEqual([
      'German',
      'Ukrainian',
      'English',
    ]);
    expect(targetSelect.findAll('option').map((o) => o.text())).toEqual([
      'German',
      'Ukrainian',
      'English',
    ]);
    expect(uiLangSelect.findAll('option').map((o) => o.text())).toEqual([
      'Ukrainian',
      'English',
      'German',
    ]);

    await sourceSelect.setValue('en');
    expect(settingsStore.sourceLang).toBe('en');

    await targetSelect.setValue('de');
    expect(settingsStore.targetLang).toBe('de');

    await uiLangSelect.setValue('de');
    expect(settingsStore.uiLang).toBe('de');

    await wrapper.find('[data-testid="settings-theme-dark"]').trigger('click');
    expect(settingsStore.theme).toBe('dark');

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) ?? '{}');
    expect(persisted).toEqual({
      sourceLang: 'en',
      targetLang: 'de',
      uiLang: 'de',
      theme: 'dark',
    });

    wrapper.unmount();
  });

  it('resets active card flip state cleanly when changing study language pair mid-session', async () => {
    const session = useStudySession('everyday-objects', SAMPLE_WORDS, {
      scheduleTransitionRestore: (restore) => restore(),
    });
    session.flip();
    expect(session.isFlipped.value).toBe(true);
    expect(session.frontFace.value.lang).toBe('de');
    expect(session.backFace.value.lang).toBe('uk');

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      attachTo: document.body,
    });
    await nextTick();

    await wrapper.find('#settings-source-lang').setValue('en');
    await nextTick();

    expect(session.isFlipped.value).toBe(false);
    expect(session.frontFace.value.lang).toBe('en');
    expect(session.backFace.value.lang).toBe('uk');

    wrapper.unmount();
  });

  it('prevents selecting identical sourceLang and targetLang by auto-swapping via useSettingsStore', async () => {
    const settingsStore = useSettingsStore();
    expect(settingsStore.sourceLang).toBe('de');
    expect(settingsStore.targetLang).toBe('uk');

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      attachTo: document.body,
    });
    await nextTick();

    // Select current targetLang ('uk') as sourceLang -> should swap to uk -> de
    await wrapper.find('#settings-source-lang').setValue('uk');
    await nextTick();

    expect(settingsStore.sourceLang).toBe('uk');
    expect(settingsStore.targetLang).toBe('de');
    expect(wrapper.find<HTMLSelectElement>('#settings-source-lang').element.value).toBe('uk');
    expect(wrapper.find<HTMLSelectElement>('#settings-target-lang').element.value).toBe('de');

    // Select current sourceLang ('uk') as targetLang -> should swap back to de -> uk
    await wrapper.find('#settings-target-lang').setValue('uk');
    await nextTick();

    expect(settingsStore.sourceLang).toBe('de');
    expect(settingsStore.targetLang).toBe('uk');

    wrapper.unmount();
  });

  it('swaps sourceLang and targetLang when clicking the swap button', async () => {
    const settingsStore = useSettingsStore();
    expect(settingsStore.sourceLang).toBe('de');
    expect(settingsStore.targetLang).toBe('uk');

    const wrapper = mount(SettingsModal, {
      props: { open: true },
      attachTo: document.body,
    });
    await nextTick();

    const swapBtn = wrapper.find('[data-testid="settings-swap-btn"]');
    expect(swapBtn.exists()).toBe(true);
    expect(swapBtn.attributes('aria-label')).toBe(MESSAGES.en['settings.swapLanguages']);

    await swapBtn.trigger('click');
    await nextTick();

    expect(settingsStore.sourceLang).toBe('uk');
    expect(settingsStore.targetLang).toBe('de');
    expect(wrapper.find<HTMLSelectElement>('#settings-source-lang').element.value).toBe('uk');
    expect(wrapper.find<HTMLSelectElement>('#settings-target-lang').element.value).toBe('de');

    wrapper.unmount();
  });

  it('locks body scroll while open and restores previous overflow on close or unmount', async () => {
    document.body.style.overflow = 'auto';

    const wrapper = mount(SettingsModal, {
      props: { open: false },
      attachTo: document.body,
    });
    await nextTick();
    expect(document.body.style.overflow).toBe('auto');

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    await wrapper.setProps({ open: false });
    await nextTick();
    expect(document.body.style.overflow).toBe('auto');

    await wrapper.setProps({ open: true });
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    wrapper.unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
