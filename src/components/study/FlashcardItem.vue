<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CardFaceDescriptor } from '@/composables/useStudySession';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const SWIPE_LOCK_THRESHOLD_PX = 10;
const SWIPE_AXIS_RATIO = 1.2;
const SWIPE_COMMIT_THRESHOLD_PX = 60;
const INTERACTIVE_DESCENDANT_SELECTOR = 'button, a, input, select, textarea';

const props = withDefaults(
  defineProps<{
    front: CardFaceDescriptor;
    back: CardFaceDescriptor;
    isFlipped: boolean;
    suppressTransition?: boolean;
    isFavorite?: boolean;
  }>(),
  {
    suppressTransition: false,
    isFavorite: false,
  },
);

const emit = defineEmits<{
  flip: [];
  'toggle-favorite': [];
  'swipe-left': [];
  'swipe-right': [];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const flashcardEl = ref<HTMLElement | null>(null);
const isDragging = ref(false);
const dragOffsetX = ref(0);

let activePointerId: number | null = null;
let pointerTarget: HTMLElement | null = null;
let capturedElement: HTMLElement | null = null;
let startX = 0;
let startY = 0;
let didSwipe = false;
let isReducedMotion = false;

const faces = computed(() => [
  { side: 'front' as const, descriptor: props.front, isHidden: props.isFlipped },
  { side: 'back' as const, descriptor: props.back, isHidden: !props.isFlipped },
]);

const cardStyle = computed(() =>
  dragOffsetX.value !== 0 ? { transform: `translateX(${dragOffsetX.value}px)` } : undefined,
);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function setWindowPointerListeners(active: boolean): void {
  if (active) {
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
  } else {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerCancel);
  }
}

function updatePointerCapture(
  target: HTMLElement | null,
  pointerId: number,
  capture: boolean,
): void {
  try {
    if (capture) {
      target?.setPointerCapture?.(pointerId);
    } else {
      target?.releasePointerCapture?.(pointerId);
    }
  } catch {
    // Ignore capture errors in synthetic test environments or inactive captures
  }
}

function resetPointerState(): void {
  activePointerId = null;
  pointerTarget = null;
  capturedElement = null;
  isDragging.value = false;
  dragOffsetX.value = 0;
  setWindowPointerListeners(false);
}

function articleClass(article: string): string {
  const normalized = article.trim().toLowerCase();
  if (normalized === 'der' || normalized === 'die' || normalized === 'das') {
    return `flashcard__article--${normalized}`;
  }
  return '';
}

function handleFlip(): void {
  if (didSwipe) {
    didSwipe = false;
    return;
  }
  emit('flip');
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.target !== event.currentTarget) {
    return;
  }
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    emit('flip');
  }
}

function handlePointerDown(event: PointerEvent): void {
  if (activePointerId !== null) {
    return;
  }
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  if (event.target instanceof Element && event.target.closest(INTERACTIVE_DESCENDANT_SELECTOR)) {
    return;
  }

  didSwipe = false;
  isReducedMotion = prefersReducedMotion();
  activePointerId = event.pointerId;
  pointerTarget = (event.currentTarget as HTMLElement | null) ?? flashcardEl.value;
  startX = event.clientX;
  startY = event.clientY;
  setWindowPointerListeners(true);
}

function tryLockHorizontalSwipe(event: PointerEvent, dx: number, dy: number): boolean {
  if (
    Math.abs(dx) > SWIPE_LOCK_THRESHOLD_PX &&
    Math.abs(dx) > Math.abs(dy) * SWIPE_AXIS_RATIO
  ) {
    isDragging.value = true;
    capturedElement = pointerTarget ?? flashcardEl.value;
    updatePointerCapture(capturedElement, event.pointerId, true);
    return true;
  }
  if (
    Math.abs(dy) > SWIPE_LOCK_THRESHOLD_PX &&
    Math.abs(dy) > Math.abs(dx) * SWIPE_AXIS_RATIO
  ) {
    resetPointerState();
  }
  return false;
}

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerId !== activePointerId) {
    return;
  }

  const dx = event.clientX - startX;
  const dy = event.clientY - startY;

  if (!isDragging.value && !tryLockHorizontalSwipe(event, dx, dy)) {
    return;
  }

  dragOffsetX.value = isReducedMotion ? 0 : dx;
}

function handlePointerUp(event: PointerEvent): void {
  if (event.pointerId !== activePointerId) {
    return;
  }

  const dx = event.clientX - startX;
  const wasDragging = isDragging.value;
  if (wasDragging) {
    didSwipe = true;
  }

  updatePointerCapture(capturedElement, event.pointerId, false);
  resetPointerState();

  if (wasDragging && Math.abs(dx) >= SWIPE_COMMIT_THRESHOLD_PX) {
    if (dx < 0) {
      emit('swipe-left');
    } else {
      emit('swipe-right');
    }
  }
}

function handlePointerCancel(event: PointerEvent): void {
  if (event.pointerId !== activePointerId) {
    return;
  }
  if (isDragging.value) {
    didSwipe = true;
  }
  updatePointerCapture(capturedElement, event.pointerId, false);
  resetPointerState();
}

function handleTouchMove(event: TouchEvent): void {
  if (isDragging.value && event.cancelable) {
    event.preventDefault();
  }
}

onMounted(() => {
  flashcardEl.value?.addEventListener('touchmove', handleTouchMove, { passive: false });
});

onBeforeUnmount(() => {
  setWindowPointerListeners(false);
  flashcardEl.value?.removeEventListener('touchmove', handleTouchMove);
});
</script>

<template>
  <div
    ref="flashcardEl"
    class="flashcard"
    :class="{
      'is-flipped': isFlipped,
      'no-transition': suppressTransition,
      'is-dragging': isDragging,
    }"
    :style="cardStyle"
    role="button"
    tabindex="0"
    :aria-pressed="isFlipped"
    :aria-label="t('study.flip')"
    @click="handleFlip"
    @keydown="handleKeydown"
    @pointerdown="handlePointerDown"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerCancel"
    @lostpointercapture="handlePointerCancel"
  >
    <div class="flashcard__inner">
      <section
        v-for="face in faces"
        :key="face.side"
        class="flashcard__face"
        :class="`flashcard__face--${face.side}`"
        :aria-hidden="face.isHidden"
      >
        <header class="flashcard__header">
          <span class="flashcard__lang">{{ face.descriptor.lang.toUpperCase() }}</span>
          <button
            type="button"
            class="flashcard__favorite touch-target"
            :class="{ 'is-favorite': isFavorite }"
            :tabindex="face.isHidden ? -1 : 0"
            :aria-pressed="isFavorite"
            :aria-label="isFavorite ? t('favorites.remove') : t('favorites.add')"
            @click.stop="emit('toggle-favorite')"
            @keydown.space.stop
            @keydown.enter.stop
            @pointerdown.stop
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M12 2.5l2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.46l-5.87 3.08 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z"
                :fill="isFavorite ? 'currentColor' : 'none'"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </header>

        <div class="flashcard__body">
          <p
            v-if="face.descriptor.isMissing || !face.descriptor.translation"
            class="flashcard__missing"
          >
            {{ t('study.missingTranslation', { lang: face.descriptor.lang.toUpperCase() }) }}
          </p>

          <template v-else>
            <div class="flashcard__main">
              <span
                v-if="face.descriptor.translation.article"
                class="flashcard__article"
                :class="articleClass(face.descriptor.translation.article)"
              >
                {{ face.descriptor.translation.article }}
              </span>
              <p class="flashcard__text">
                {{ face.descriptor.translation.text }}
              </p>
              <p
                v-if="face.descriptor.translation.plural"
                class="flashcard__plural"
              >
                {{ face.descriptor.translation.plural }}
              </p>
            </div>

            <div
              v-if="face.descriptor.translation.example || face.descriptor.translation.notes"
              class="flashcard__meta"
            >
              <p
                v-if="face.descriptor.translation.example"
                class="flashcard__example"
              >
                {{ face.descriptor.translation.example }}
              </p>
              <p
                v-if="face.descriptor.translation.notes"
                class="flashcard__notes"
              >
                {{ face.descriptor.translation.notes }}
              </p>
            </div>
          </template>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.flashcard {
  width: 100%;
  max-width: var(--card-max-width);
  margin-inline: auto;
  perspective: 1000px;
  touch-action: pan-y;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  border-radius: var(--radius-xl);
  transition: transform var(--transition-fast);
  -webkit-tap-highlight-color: transparent;
}

.flashcard.is-dragging {
  transition: none;
}

.flashcard__inner {
  display: grid;
  grid-template-columns: 1fr;
  position: relative;
  width: 100%;
  min-height: 320px;
  transform-style: preserve-3d;
  transition: transform var(--transition-flip);
}

.flashcard.is-flipped .flashcard__inner {
  transform: rotateY(180deg);
}

.flashcard.no-transition .flashcard__inner,
.flashcard.no-transition .flashcard__face {
  transition: none;
}

.flashcard__face {
  grid-area: 1 / 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.flashcard__face--back {
  transform: rotateY(180deg);
  background-color: var(--color-surface-elevated);
}

.flashcard__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.flashcard__lang {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  background-color: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.flashcard__favorite {
  padding: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-full);
  background-color: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.flashcard__favorite:not(.is-favorite):hover {
  background-color: var(--color-surface-muted);
  color: var(--color-text);
}

.flashcard__favorite.is-favorite {
  color: var(--color-warning);
}

.flashcard__favorite:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.flashcard__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  flex: 1;
  text-align: center;
}

.flashcard__main {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.flashcard__article {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  background-color: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-size: var(--text-article);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}

.flashcard__article--der {
  color: var(--color-article-der);
  background-color: var(--color-article-der-bg);
}

.flashcard__article--die {
  color: var(--color-article-die);
  background-color: var(--color-article-die-bg);
}

.flashcard__article--das {
  color: var(--color-article-das);
  background-color: var(--color-article-das-bg);
}

.flashcard__text {
  margin: 0;
  color: var(--color-text);
  font-size: var(--text-3xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  word-break: break-word;
}

@media (min-width: 1024px) {
  .flashcard__inner {
    min-height: 360px;
  }

  .flashcard__text {
    font-size: 2.75rem;
  }
}

.flashcard__plural {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
}

.flashcard__meta {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.flashcard__example {
  margin: 0;
  color: var(--color-text);
  font-size: var(--text-base);
  font-style: italic;
  line-height: var(--leading-normal);
}

.flashcard__notes {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.flashcard__missing {
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
  color: var(--color-warning);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
}

@media (prefers-reduced-motion: reduce) {
  .flashcard {
    transition: none;
  }

  .flashcard__inner {
    transition: none;
  }

  .flashcard.is-flipped .flashcard__inner {
    transform: none;
  }

  .flashcard__face {
    transition: opacity var(--transition-fast);
  }

  .flashcard__face--front {
    opacity: 1;
    pointer-events: auto;
  }

  .flashcard__face--back {
    transform: none;
    opacity: 0;
    pointer-events: none;
  }

  .flashcard.is-flipped .flashcard__face--front {
    opacity: 0;
    pointer-events: none;
  }

  .flashcard.is-flipped .flashcard__face--back {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
