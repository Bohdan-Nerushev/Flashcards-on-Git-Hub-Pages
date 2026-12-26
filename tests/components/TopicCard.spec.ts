import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import TopicCard from '@/components/topics/TopicCard.vue';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { TopicMeta } from '@/types/models';

const sampleTopic: TopicMeta = {
  id: 'food',
  title: {
    uk: 'Їжа та напої',
    en: 'Food & Drinks',
    de: 'Essen & Trinken',
  },
  description: {
    uk: 'Базові слова для кафе та покупок',
    en: 'Essential words for cafes and shopping',
    de: 'Grundwortschatz für Café und Einkauf',
  },
  wordCount: 20,
  file: 'food.json',
};

describe('TopicCard', () => {
  it('renders localized title, description, and word count badge using resolveLocalizedText fallback order', () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(TopicCard, {
      props: {
        topic: sampleTopic,
      },
    });

    expect(wrapper.find('button[type="button"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Food & Drinks');
    expect(wrapper.text()).toContain('Essential words for cafes and shopping');
    expect(wrapper.text()).toContain('20 cards');

    // Fallback order: uiLang ('uk') -> defaultLang ('de') -> 'en' -> first key -> topic.id
    const fallbackTopic: TopicMeta = {
      id: 'travel',
      title: {
        de: 'Reisen',
        en: 'Travel',
      },
      description: {
        en: 'At the station and airport',
      },
      wordCount: 12,
      file: 'travel.json',
    };

    settings.setUiLang('uk');
    const fallbackWrapper = mount(TopicCard, {
      props: {
        topic: fallbackTopic,
        defaultLang: 'de',
      },
    });

    expect(fallbackWrapper.text()).toContain('Reisen');
    expect(fallbackWrapper.text()).toContain('At the station and airport');
    expect(fallbackWrapper.text()).toContain('12 карток');
  });

  it('omits resume indicator when savedIndex is 0 or undefined, and displays resume badge when savedIndex > 0', () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const withoutSaved = mount(TopicCard, {
      props: {
        topic: sampleTopic,
      },
    });
    expect(withoutSaved.find('[data-testid="resume-badge"]').exists()).toBe(false);
    const withoutSavedAction = withoutSaved.find('.topic-card__action');
    expect(withoutSavedAction.classes()).toContain('topic-card__action--hover-only');
    expect(withoutSavedAction.text()).toBe(MESSAGES.en['topics.start']);

    const zeroSaved = mount(TopicCard, {
      props: {
        topic: sampleTopic,
        savedIndex: 0,
      },
    });
    expect(zeroSaved.find('[data-testid="resume-badge"]').exists()).toBe(false);
    expect(zeroSaved.find('.topic-card__action').classes()).toContain('topic-card__action--hover-only');

    const activeSaved = mount(TopicCard, {
      props: {
        topic: sampleTopic,
        savedIndex: 5,
      },
    });
    const badge = activeSaved.find('[data-testid="resume-badge"]');
    expect(badge.exists()).toBe(true);
    expect(badge.text()).toContain('6 / 20');
    const activeAction = activeSaved.find('.topic-card__action');
    expect(activeAction.classes()).not.toContain('topic-card__action--hover-only');
    expect(activeAction.text()).toBe(MESSAGES.en['topics.continue']);
  });

  it('emits select with topic.id on click, Enter, and Space key presses', async () => {
    const wrapper = mount(TopicCard, {
      props: {
        topic: sampleTopic,
      },
    });

    const button = wrapper.find('button[type="button"]');
    expect(button.exists()).toBe(true);

    await button.trigger('click');
    await button.trigger('keydown.enter');
    await button.trigger('keydown.space');

    const emitted = wrapper.emitted('select');
    expect(emitted).toEqual([['food'], ['food'], ['food']]);
  });
});
