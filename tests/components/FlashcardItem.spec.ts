import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import FlashcardItem from '@/components/study/FlashcardItem.vue';
import type { CardFaceDescriptor } from '@/composables/useStudySession';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const sampleFront: CardFaceDescriptor = {
  lang: 'de',
  isMissing: false,
  translation: {
    text: 'Haus',
    article: 'das',
    plural: 'die Häuser',
  },
};

const sampleBack: CardFaceDescriptor = {
  lang: 'uk',
  isMissing: false,
  translation: {
    text: 'будинок',
    example: 'Das Haus ist groß.',
    notes: 'Neuter noun',
  },
};

describe('FlashcardItem', () => {
  it('renders front face with language label, optional article, primary text, and optional plural; omits missing optional fields', () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });

    const frontFace = wrapper.find('.flashcard__face--front');
    expect(frontFace.exists()).toBe(true);
    expect(frontFace.text()).toContain('DE');
    expect(frontFace.text()).toContain('das');
    expect(frontFace.text()).toContain('Haus');
    expect(frontFace.text()).toContain('die Häuser');

    const minimalWrapper = mount(FlashcardItem, {
      props: {
        front: {
          lang: 'en',
          isMissing: false,
          translation: { text: 'house' },
        },
        back: sampleBack,
        isFlipped: false,
      },
    });

    const minimalFront = minimalWrapper.find('.flashcard__face--front');
    expect(minimalFront.text()).toContain('EN');
    expect(minimalFront.text()).toContain('house');
    expect(minimalFront.find('.flashcard__article').exists()).toBe(false);
    expect(minimalFront.find('.flashcard__plural').exists()).toBe(false);
  });

  it('renders back face with target language label, translated text, optional example, and optional notes', () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: true,
      },
    });

    const backFace = wrapper.find('.flashcard__face--back');
    expect(backFace.exists()).toBe(true);
    expect(backFace.text()).toContain('UK');
    expect(backFace.text()).toContain('будинок');
    expect(backFace.text()).toContain('Das Haus ist groß.');
    expect(backFace.text()).toContain('Neuter noun');

    const minimalBackWrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: {
          lang: 'uk',
          isMissing: false,
          translation: { text: 'дім' },
        },
        isFlipped: true,
      },
    });

    const minimalBack = minimalBackWrapper.find('.flashcard__face--back');
    expect(minimalBack.text()).toContain('дім');
    expect(minimalBack.find('.flashcard__example').exists()).toBe(false);
    expect(minimalBack.find('.flashcard__notes').exists()).toBe(false);
  });

  it('emits flip on click, Space, and Enter keys and exposes accessible button semantics', async () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });

    const card = wrapper.find('[role="button"]');
    expect(card.exists()).toBe(true);
    expect(card.attributes('tabindex')).toBe('0');
    expect(card.attributes('aria-pressed')).toBe('false');

    await card.trigger('click');
    await card.trigger('keydown', { key: ' ' });
    await card.trigger('keydown', { key: 'Enter' });

    expect(wrapper.emitted('flip')).toHaveLength(3);
  });

  it('applies .is-flipped when flipped and .no-transition when suppressTransition is active', () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: true,
        suppressTransition: true,
      },
    });

    const card = wrapper.find('.flashcard');
    expect(card.classes()).toContain('is-flipped');
    expect(card.classes()).toContain('no-transition');
    expect(card.attributes('aria-pressed')).toBe('true');
  });

  it('applies article accent class for der, die, and das', () => {
    for (const article of ['der', 'die', 'das'] as const) {
      const wrapper = mount(FlashcardItem, {
        props: {
          front: {
            lang: 'de',
            isMissing: false,
            translation: { text: 'Wort', article },
          },
          back: sampleBack,
          isFlipped: false,
        },
      });

      const badge = wrapper.find('.flashcard__article');
      expect(badge.exists()).toBe(true);
      expect(badge.classes()).toContain(`flashcard__article--${article}`);
    }
  });

  it('renders safe inline fallback notice when isMissing is true on either face without crashing', () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(FlashcardItem, {
      props: {
        front: { lang: 'de', isMissing: true, translation: null },
        back: { lang: 'uk', isMissing: true, translation: null },
        isFlipped: false,
      },
    });

    const frontFace = wrapper.find('.flashcard__face--front');
    const backFace = wrapper.find('.flashcard__face--back');

    expect(frontFace.find('.flashcard__missing').exists()).toBe(true);
    expect(frontFace.text()).toContain(
      MESSAGES.en['study.missingTranslation'].replace('{lang}', 'DE'),
    );

    expect(backFace.find('.flashcard__missing').exists()).toBe(true);
    expect(backFace.text()).toContain(
      MESSAGES.en['study.missingTranslation'].replace('{lang}', 'UK'),
    );
  });
});
