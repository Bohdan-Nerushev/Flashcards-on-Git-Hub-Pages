import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, inject, nextTick } from 'vue';
import App from '@/App.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import AppShell from '@/components/layout/AppShell.vue';
import TopicsView from '@/views/TopicsView.vue';
import StudyView from '@/views/StudyView.vue';
import { createAppRouter } from '@/router';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface MockMediaQueryList {
  matches: boolean;
  media: string;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  dispatchChange: (matches: boolean) => void;
}

function createMockMatchMedia(initialDark = false): MockMediaQueryList {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mql: MockMediaQueryList = {
    matches: initialDark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((event: string, cb: (event: MediaQueryListEvent) => void) => {
      if (event === 'change') {
        listeners.add(cb);
      }
    }),
    removeEventListener: vi.fn((event: string, cb: (event: MediaQueryListEvent) => void) => {
      if (event === 'change') {
        listeners.delete(cb);
      }
    }),
    dispatchChange(matches: boolean) {
      mql.matches = matches;
      const event = { matches, media: mql.media } as MediaQueryListEvent;
      for (const listener of listeners) {
        listener(event);
      }
    },
  };

  return mql;
}

describe('AppShell, Router, AppHeader, and Theme Sync', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    setActivePinia(createPinia());
    document.documentElement.removeAttribute('data-theme');
    originalMatchMedia = window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    document.documentElement.removeAttribute('data-theme');
  });

  describe('Vue Router (Hash Mode)', () => {
    it('uses createWebHashHistory and resolves #/ to TopicsView', async () => {
      const router = createAppRouter();
      expect(router.resolve('/').href).toBe('#/');
      expect(router.resolve('/topics/everyday-objects').href).toBe('#/topics/everyday-objects');

      await router.push('/');
      await router.isReady();

      expect(router.currentRoute.value.name).toBe('topics');
      expect(router.currentRoute.value.matched[0]?.components?.default).toBe(TopicsView);
    });

    it('resolves #/topics/everyday-objects to StudyView with topicId param', async () => {
      const router = createAppRouter();
      await router.push('/topics/everyday-objects');
      await router.isReady();

      expect(router.currentRoute.value.name).toBe('study');
      expect(router.currentRoute.value.params.topicId).toBe('everyday-objects');
      expect(router.currentRoute.value.matched[0]?.components?.default).toBe(StudyView);
    });

    it('redirects unknown root hash paths to #/', async () => {
      const router = createAppRouter();
      await router.push('/does-not-exist/nested');
      await router.isReady();

      expect(router.currentRoute.value.path).toBe('/');
      expect(router.currentRoute.value.name).toBe('topics');
    });
  });

  describe('AppHeader', () => {
    it('renders brand/home link and accessible Settings trigger without DirectionToggle', async () => {
      const router = createAppRouter();
      await router.push('/');
      await router.isReady();

      const wrapper = mount(AppHeader, {
        global: {
          plugins: [router],
        },
      });

      const homeLink = wrapper.find('a[href="#/"]');
      expect(homeLink.exists()).toBe(true);
      expect(homeLink.text()).toContain('Flashcards');

      const settingsButton = wrapper.find('button[aria-label="Settings"]');
      expect(settingsButton.exists()).toBe(true);
      expect(settingsButton.attributes('type')).toBe('button');

      await settingsButton.trigger('click');
      expect(wrapper.emitted('open-settings')).toHaveLength(1);

      expect(wrapper.find('[data-testid="direction-toggle"]').exists()).toBe(false);
    });

    it('updates header labels reactively when uiLang changes', async () => {
      const router = createAppRouter();
      await router.push('/');
      await router.isReady();

      const settingsStore = useSettingsStore();
      const wrapper = mount(AppHeader, {
        global: {
          plugins: [router],
        },
      });

      settingsStore.setUiLang('uk');
      await nextTick();

      expect(wrapper.find('a[href="#/"]').text()).toContain('Картки слів');
      expect(wrapper.find('button[aria-label="Налаштування"]').exists()).toBe(true);
    });
  });

  describe('App.vue live theme synchronization', () => {
    it('applies light and dark themes on document.documentElement', async () => {
      const mql = createMockMatchMedia(false);
      window.matchMedia = vi.fn().mockReturnValue(mql);

      const router = createAppRouter();
      await router.push('/');
      await router.isReady();

      const settingsStore = useSettingsStore();
      const wrapper = mount(App, {
        global: {
          plugins: [router],
        },
      });
      await flushPromises();

      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(document.documentElement.lang).toBe('en');

      settingsStore.setUiLang('de');
      await nextTick();
      expect(document.documentElement.lang).toBe('de');

      settingsStore.setTheme('dark');
      await nextTick();
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

      settingsStore.setTheme('light');
      await nextTick();
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');

      wrapper.unmount();
    });

    it('reacts to matchMedia changes when theme is system and cleans up on unmount', async () => {
      const mql = createMockMatchMedia(false);
      window.matchMedia = vi.fn().mockReturnValue(mql);

      const router = createAppRouter();
      await router.push('/');
      await router.isReady();

      const settingsStore = useSettingsStore();
      settingsStore.setTheme('system');

      const wrapper = mount(App, {
        global: {
          plugins: [router],
        },
      });
      await flushPromises();

      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
      expect(mql.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

      mql.dispatchChange(true);
      await nextTick();
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

      mql.dispatchChange(false);
      await nextTick();
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');

      wrapper.unmount();
      expect(mql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    });

    it('applies app-shell--study only on study routes and provides openSettings to children', async () => {
      const router = createAppRouter();
      await router.push('/');
      await router.isReady();

      const SlotChild = defineComponent({
        setup() {
          const openSettings = inject<(() => void) | null>('openSettings', null);
          return { openSettings };
        },
        template:
          '<button type="button" data-testid="injected-settings-btn" @click="openSettings?.()">Open</button>',
      });

      const wrapper = mount(AppShell, {
        slots: {
          default: SlotChild,
        },
        global: {
          plugins: [router],
        },
      });
      await flushPromises();

      expect(wrapper.find('.app-shell').classes()).not.toContain('app-shell--study');

      await router.push('/topics/everyday-objects');
      await flushPromises();
      expect(wrapper.find('.app-shell').classes()).toContain('app-shell--study');

      expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
      await wrapper.find('[data-testid="injected-settings-btn"]').trigger('click');
      await nextTick();
      expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

      wrapper.unmount();
    });
  });
});
