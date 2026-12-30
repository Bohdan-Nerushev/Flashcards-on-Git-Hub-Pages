import { afterEach, describe, expect, it, vi } from 'vitest';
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

function dispatchPointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: {
    pointerId?: number;
    pointerType?: string;
    button?: number;
    clientX?: number;
    clientY?: number;
  } = {},
): void {
  const BaseEvent = typeof window.PointerEvent === 'function' ? window.PointerEvent : MouseEvent;
  const event = new BaseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: init.button ?? 0,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
  });
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 });
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'touch' });
  target.dispatchEvent(event);
}

describe('FlashcardItem favorites & swipe', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('does not render .flashcard__footer while keeping study.flip on aria-label', () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });

    const card = wrapper.find('.flashcard');
    expect(card.attributes('aria-label')).toBe(MESSAGES.en['study.flip']);
    expect(wrapper.find('.flashcard__footer').exists()).toBe(false);
  });

  it('renders dual-face favorite star buttons and stops click/keydown/pointerdown propagation', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
        isFavorite: false,
      },
    });

    const frontStar = wrapper.find('.flashcard__face--front .flashcard__header button');
    const backStar = wrapper.find('.flashcard__face--back .flashcard__header button');
    expect(frontStar.exists()).toBe(true);
    expect(backStar.exists()).toBe(true);
    expect(frontStar.attributes('type')).toBe('button');
    expect(frontStar.attributes('aria-pressed')).toBe('false');
    expect(frontStar.attributes('aria-label')).toBe(MESSAGES.en['favorites.add']);

    await frontStar.trigger('click');
    expect(wrapper.emitted('toggle-favorite')).toHaveLength(1);
    expect(wrapper.emitted('flip')).toBeUndefined();

    await backStar.trigger('click');
    expect(wrapper.emitted('toggle-favorite')).toHaveLength(2);
    expect(wrapper.emitted('flip')).toBeUndefined();

    await frontStar.trigger('keydown', { key: ' ' });
    await frontStar.trigger('keydown', { key: 'Enter' });
    await backStar.trigger('keydown', { key: ' ' });
    await backStar.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('flip')).toBeUndefined();

    // ArrowLeft/ArrowRight on star button must NOT be stopped so StudyView keyboard nav still works
    let arrowBubbled = false;
    wrapper.element.addEventListener('keydown', (e: Event) => {
      if ((e as KeyboardEvent).key === 'ArrowRight') {
        arrowBubbled = true;
      }
    });
    await frontStar.trigger('keydown', { key: 'ArrowRight' });
    expect(arrowBubbled).toBe(true);

    // Tabindex follows face visibility so focus never lands inside aria-hidden="true"
    expect(frontStar.attributes('tabindex')).toBe('0');
    expect(backStar.attributes('tabindex')).toBe('-1');
    await wrapper.setProps({ isFlipped: true });
    expect(frontStar.attributes('tabindex')).toBe('-1');
    expect(backStar.attributes('tabindex')).toBe('0');
    await wrapper.setProps({ isFlipped: false });

    // Pointer swipe starting on star button must not trigger swipe
    dispatchPointer(frontStar.element, 'pointerdown', { clientX: 200, clientY: 100 });
    dispatchPointer(frontStar.element, 'pointermove', { clientX: 100, clientY: 100 });
    dispatchPointer(frontStar.element, 'pointerup', { clientX: 100, clientY: 100 });
    expect(wrapper.emitted('swipe-left')).toBeUndefined();

    await wrapper.setProps({ isFavorite: true });
    expect(frontStar.attributes('aria-pressed')).toBe('true');
    expect(frontStar.attributes('aria-label')).toBe(MESSAGES.en['favorites.remove']);
    expect(backStar.attributes('aria-pressed')).toBe('true');
    expect(backStar.attributes('aria-label')).toBe(MESSAGES.en['favorites.remove']);
  });

  it('commits swipe-left and swipe-right when horizontal lock and >=60px threshold are met, and suppresses click-flip after swipe', async () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });

    const cardEl = wrapper.find('.flashcard').element;

    // Swipe left (dx = -70)
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 200, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 185, clientY: 102 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 130, clientY: 105 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 1, clientX: 130, clientY: 105 });
    expect(wrapper.emitted('swipe-left')).toHaveLength(1);

    // Click immediately after swipe must be suppressed (didSwipe = true)
    await wrapper.find('.flashcard').trigger('click');
    expect(wrapper.emitted('flip')).toBeUndefined();

    // Next pointerdown resets didSwipe, so a normal tap flips
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 2, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 2, clientX: 100, clientY: 100 });
    await wrapper.find('.flashcard').trigger('click');
    expect(wrapper.emitted('flip')).toHaveLength(1);

    // Swipe right (dx = +75)
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 3, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 3, clientX: 120, clientY: 102 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 3, clientX: 175, clientY: 104 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 3, clientX: 175, clientY: 104 });
    expect(wrapper.emitted('swipe-right')).toHaveLength(1);
  });

  it('ignores vertical scroll, short drags (<60px), and non-primary mouse buttons', async () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });

    const cardEl = wrapper.find('.flashcard').element;

    // Vertical scroll intent (dy > dx)
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 112, clientY: 140 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 180, clientY: 180 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 1, clientX: 180, clientY: 180 });
    expect(wrapper.emitted('swipe-right')).toBeUndefined();

    // Non-primary mouse button (button: 2)
    dispatchPointer(cardEl, 'pointerdown', {
      pointerId: 2,
      pointerType: 'mouse',
      button: 2,
      clientX: 100,
      clientY: 100,
    });
    dispatchPointer(cardEl, 'pointermove', {
      pointerId: 2,
      pointerType: 'mouse',
      button: 2,
      clientX: 200,
      clientY: 100,
    });
    dispatchPointer(cardEl, 'pointerup', {
      pointerId: 2,
      pointerType: 'mouse',
      button: 2,
      clientX: 200,
      clientY: 100,
    });
    expect(wrapper.emitted('swipe-right')).toBeUndefined();
  });

  it('isolates translateX on .flashcard from .flashcard__inner and suppresses dragOffsetX under prefers-reduced-motion', async () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: true,
      },
    });

    const card = wrapper.find('.flashcard');
    const inner = wrapper.find('.flashcard__inner');

    // Normal motion: translateX applied to .flashcard only
    dispatchPointer(card.element, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(card.element, 'pointermove', { pointerId: 1, clientX: 145, clientY: 100 });
    await wrapper.vm.$nextTick();

    expect(card.attributes('style')).toContain('translateX(45px)');
    expect(inner.attributes('style') ?? '').not.toContain('translateX');

    dispatchPointer(card.element, 'pointerup', { pointerId: 1, clientX: 145, clientY: 100 });
    await wrapper.vm.$nextTick();
    expect(card.attributes('style') ?? '').not.toContain('translateX');

    // Reduced motion: dragOffsetX suppressed, swipe navigation still works
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    dispatchPointer(card.element, 'pointerdown', { pointerId: 2, clientX: 200, clientY: 100 });
    dispatchPointer(card.element, 'pointermove', { pointerId: 2, clientX: 120, clientY: 100 });
    await wrapper.vm.$nextTick();
    expect(card.attributes('style') ?? '').not.toContain('translateX');

    dispatchPointer(card.element, 'pointerup', { pointerId: 2, clientX: 120, clientY: 100 });
    expect(wrapper.emitted('swipe-left')).toHaveLength(1);
  });

  it('enforces exact 59px vs 60px swipe commit threshold', async () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    // 59px horizontal drag -> does not commit, but suppresses click-flip
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 120, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 159, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 1, clientX: 159, clientY: 100 });
    expect(wrapper.emitted('swipe-right')).toBeUndefined();
    await wrapper.find('.flashcard').trigger('click');
    expect(wrapper.emitted('flip')).toBeUndefined();

    // 60px horizontal drag -> commits swipe-right
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 2, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 2, clientX: 120, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 2, clientX: 160, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 2, clientX: 160, clientY: 100 });
    expect(wrapper.emitted('swipe-right')).toHaveLength(1);
  });

  it('rejects diagonal drag (dx = 20, dy = 18) without locking horizontal swipe', async () => {
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 120, clientY: 118 });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.flashcard').classes()).not.toContain('is-dragging');
    dispatchPointer(cardEl, 'pointerup', { pointerId: 1, clientX: 120, clientY: 118 });
    expect(wrapper.emitted('swipe-right')).toBeUndefined();
  });

  it('ignores secondary pointers during active multi-touch gesture and completes primary swipe', () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 200, clientY: 100 });
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 2, clientX: 250, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 2, clientX: 50, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 2, clientX: 50, clientY: 100 });
    expect(wrapper.emitted('swipe-left')).toBeUndefined();

    // Primary pointer 1 completes horizontal swipe cleanly
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 180, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 130, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 1, clientX: 130, clientY: 100 });
    expect(wrapper.emitted('swipe-left')).toHaveLength(1);
  });

  it('suppresses click-flip on pointercancel/lostpointercapture after drag lock, but allows click-flip when cancelled before lock', async () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    // Cancel BEFORE drag lock -> click still flips
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointercancel', { pointerId: 1, clientX: 104, clientY: 100 });
    await wrapper.find('.flashcard').trigger('click');
    expect(wrapper.emitted('flip')).toHaveLength(1);

    // Cancel AFTER drag lock -> click is suppressed
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 2, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 2, clientX: 125, clientY: 100 });
    const lostEvent = new Event('lostpointercapture', { bubbles: false });
    Object.defineProperty(lostEvent, 'pointerId', { value: 2 });
    cardEl.dispatchEvent(lostEvent);
    await wrapper.find('.flashcard').trigger('click');
    expect(wrapper.emitted('flip')).toHaveLength(1);
  });

  it('removes window pointerup and pointercancel listeners on unmount mid-drag', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const wrapper = mount(FlashcardItem, {
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 1, clientX: 130, clientY: 100 });
    wrapper.unmount();

    expect(removeSpy).toHaveBeenCalledWith('pointerup', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));
  });

  it('cleans up pointer state on pointercancel, lostpointercapture, and window pointerup', () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    // 1. Window pointerup cleans up activePointerId
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    dispatchPointer(window as unknown as Element, 'pointerup', {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });

    // 2. pointercancel cleans up activePointerId
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 2, clientX: 100, clientY: 100 });
    dispatchPointer(cardEl, 'pointercancel', { pointerId: 2, clientX: 100, clientY: 100 });

    // 3. lostpointercapture with matching pointerId cleans up activePointerId
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 3, clientX: 200, clientY: 100 });
    const lostEvent = new Event('lostpointercapture', { bubbles: false });
    Object.defineProperty(lostEvent, 'pointerId', { value: 3 });
    cardEl.dispatchEvent(lostEvent);

    // Subsequent swipe works cleanly
    dispatchPointer(cardEl, 'pointerdown', { pointerId: 4, clientX: 200, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 4, clientX: 180, clientY: 100 });
    dispatchPointer(cardEl, 'pointermove', { pointerId: 4, clientX: 130, clientY: 100 });
    dispatchPointer(cardEl, 'pointerup', { pointerId: 4, clientX: 130, clientY: 100 });
    expect(wrapper.emitted('swipe-left')).toHaveLength(1);

    wrapper.unmount();
  });

  it('tracks window pointermove with slight vertical jitter on touch swipe and prevents touchmove default only while dragging', async () => {
    const wrapper = mount(FlashcardItem, {
      attachTo: document.body,
      props: {
        front: sampleFront,
        back: sampleBack,
        isFlipped: false,
      },
    });
    const cardEl = wrapper.find('.flashcard').element;

    // touchmove when NOT dragging -> must NOT call preventDefault
    const idleTouchMove = new Event('touchmove', { bubbles: true, cancelable: true });
    cardEl.dispatchEvent(idleTouchMove);
    expect(idleTouchMove.defaultPrevented).toBe(false);

    // Touch swipe starting on card with slight vertical jitter (dx=10, dy=11 -> 11 <= 10*1.2) then horizontal move on window (dx=75, dy=12)
    dispatchPointer(cardEl, 'pointerdown', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 100,
      clientY: 100,
    });
    dispatchPointer(window as unknown as Element, 'pointermove', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 110,
      clientY: 111,
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.flashcard').classes()).not.toContain('is-dragging');

    dispatchPointer(window as unknown as Element, 'pointermove', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 175,
      clientY: 112,
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.flashcard').classes()).toContain('is-dragging');

    // touchmove while dragging -> MUST call preventDefault
    const activeTouchMove = new Event('touchmove', { bubbles: true, cancelable: true });
    cardEl.dispatchEvent(activeTouchMove);
    expect(activeTouchMove.defaultPrevented).toBe(true);

    dispatchPointer(window as unknown as Element, 'pointerup', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 175,
      clientY: 112,
    });
    expect(wrapper.emitted('swipe-right')).toHaveLength(1);

    wrapper.unmount();
  });
});
