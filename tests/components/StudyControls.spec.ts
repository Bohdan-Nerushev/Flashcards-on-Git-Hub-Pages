import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import DirectionToggle from '@/components/study/DirectionToggle.vue';
import ProgressBar from '@/components/study/ProgressBar.vue';
import StudyControls from '@/components/study/StudyControls.vue';
import SessionComplete from '@/components/study/SessionComplete.vue';
import { createAppRouter } from '@/router';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

describe('Study Controls Components', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe('DirectionToggle', () => {
    it('displays active language pair and emits swap on click', async () => {
      const settings = useSettingsStore();
      settings.setUiLang('en');

      const wrapper = mount(DirectionToggle, {
        props: {
          sourceLang: 'de',
          targetLang: 'uk',
        },
      });

      const button = wrapper.find('button');
      expect(button.exists()).toBe(true);
      expect(button.attributes('type')).toBe('button');
      expect(button.attributes('aria-label')).toBe(MESSAGES.en['settings.swapLanguages']);
      expect(button.text()).toContain('DE');
      expect(button.text()).toContain('UK');

      await button.trigger('click');
      expect(wrapper.emitted('swap')).toHaveLength(1);
    });
  });

  describe('ProgressBar', () => {
    it('exposes accessible progressbar attributes and updates visual width proportionally', async () => {
      const settings = useSettingsStore();
      settings.setUiLang('en');

      const wrapper = mount(ProgressBar, {
        props: {
          current: 3,
          total: 10,
        },
      });

      const progressbar = wrapper.find('[role="progressbar"]');
      expect(progressbar.exists()).toBe(true);
      expect(progressbar.attributes('aria-valuemin')).toBe('1');
      expect(progressbar.attributes('aria-valuemax')).toBe('10');
      expect(progressbar.attributes('aria-valuenow')).toBe('3');
      expect(wrapper.text()).toContain('3 / 10');

      const fill = wrapper.find('.progress-bar__fill');
      expect(fill.exists()).toBe(true);
      expect((fill.element as HTMLElement).style.width).toBe('30%');

      await wrapper.setProps({ current: 10, total: 10 });
      expect(progressbar.attributes('aria-valuenow')).toBe('10');
      expect((fill.element as HTMLElement).style.width).toBe('100%');
    });
  });

  describe('StudyControls', () => {
    it('disables Previous when canGoPrevious is false and emits previous, next, and toggle-shuffle', async () => {
      const settings = useSettingsStore();
      settings.setUiLang('en');

      const wrapper = mount(StudyControls, {
        props: {
          canGoPrevious: false,
          isShuffled: false,
          isLastCard: false,
        },
      });

      const buttons = wrapper.findAll('button');
      expect(buttons).toHaveLength(3);

      const prevBtn = buttons.find((btn) => btn.text().includes(MESSAGES.en['study.previous']));
      const shuffleBtn = buttons.find((btn) => btn.text().includes(MESSAGES.en['study.shuffle']));
      const nextBtn = buttons.find((btn) => btn.text().includes(MESSAGES.en['study.next']));

      expect(prevBtn).toBeDefined();
      expect(shuffleBtn).toBeDefined();
      expect(nextBtn).toBeDefined();

      expect(prevBtn!.attributes('disabled')).toBeDefined();
      expect(shuffleBtn!.attributes('aria-pressed')).toBe('false');

      await prevBtn!.trigger('click');
      expect(wrapper.emitted('previous')).toBeUndefined();

      await shuffleBtn!.trigger('click');
      expect(wrapper.emitted('toggle-shuffle')).toHaveLength(1);

      await nextBtn!.trigger('click');
      expect(wrapper.emitted('next')).toHaveLength(1);

      await wrapper.setProps({ canGoPrevious: true, isShuffled: true, isLastCard: true });
      expect(prevBtn!.attributes('disabled')).toBeUndefined();
      expect(shuffleBtn!.attributes('aria-pressed')).toBe('true');
      expect(shuffleBtn!.text()).toContain(MESSAGES.en['study.shuffleActive']);
      expect(nextBtn!.text()).toContain(MESSAGES.en['study.finish']);

      await prevBtn!.trigger('click');
      expect(wrapper.emitted('previous')).toHaveLength(1);
    });
  });

  describe('SessionComplete', () => {
    it('displays topic title and reviewed card count, emits restart, and links to #/ on Back to Topics', async () => {
      const settings = useSettingsStore();
      settings.setUiLang('en');

      const router = createAppRouter();
      await router.push('/topics/everyday-objects');
      await router.isReady();

      const wrapper = mount(SessionComplete, {
        props: {
          topicTitle: 'Everyday Objects',
          totalCards: 12,
        },
        global: {
          plugins: [router],
        },
      });

      expect(wrapper.text()).toContain(MESSAGES.en['study.completedTitle']);
      expect(wrapper.find('.session-complete__topic').text()).toBe('Everyday Objects');
      expect(wrapper.find('.session-complete__stat').text()).toBe('12 / 12');
      expect(wrapper.find('.session-complete__message').exists()).toBe(false);
      expect(wrapper.findAll('.session-complete__actions .session-complete__btn')).toHaveLength(2);

      const restartBtn = wrapper
        .findAll('button')
        .find((btn) => btn.text().includes(MESSAGES.en['study.restart']));
      expect(restartBtn).toBeDefined();

      await restartBtn!.trigger('click');
      expect(wrapper.emitted('restart')).toHaveLength(1);

      const backLink = wrapper.find('a[href="#/"]');
      expect(backLink.exists()).toBe(true);
      expect(backLink.text()).toContain(MESSAGES.en['study.back']);
    });
  });
});
