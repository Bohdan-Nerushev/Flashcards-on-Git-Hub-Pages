<script setup lang="ts">
import { computed } from 'vue';
import type { CardFaceDescriptor } from '@/composables/useStudySession';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { LangCode } from '@/types/models';

const props = withDefaults(
  defineProps<{
    front: CardFaceDescriptor;
    back: CardFaceDescriptor;
    isFlipped: boolean;
    suppressTransition?: boolean;
    languageLabels?: Record<LangCode, string>;
  }>(),
  {
    suppressTransition: false,
    languageLabels: undefined,
  },
);

const emit = defineEmits<{
  flip: [];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const faces = computed(() => [
  { side: 'front' as const, descriptor: props.front, isHidden: props.isFlipped },
  { side: 'back' as const, descriptor: props.back, isHidden: !props.isFlipped },
]);

function formatLangLabel(lang: LangCode): string {
  const custom = props.languageLabels?.[lang];
  return custom && custom.trim().length > 0 ? custom : lang.toUpperCase();
}

function articleClass(article: string): string {
  const normalized = article.trim().toLowerCase();
  if (normalized === 'der' || normalized === 'die' || normalized === 'das') {
    return `flashcard__article--${normalized}`;
  }
  return '';
}

function handleFlip(): void {
  emit('flip');
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    emit('flip');
  }
}
</script>

<template>
  <div
    class="flashcard"
    :class="{
      'is-flipped': isFlipped,
      'no-transition': suppressTransition,
    }"
    role="button"
    tabindex="0"
    :aria-pressed="isFlipped"
    :aria-label="t('study.flip')"
    @click="handleFlip"
    @keydown="handleKeydown"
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
          <span class="flashcard__lang">{{ formatLangLabel(face.descriptor.lang) }}</span>
        </header>

        <div class="flashcard__body">
          <p
            v-if="face.descriptor.isMissing || !face.descriptor.translation"
            class="flashcard__missing"
          >
            {{ t('study.missingTranslation', { lang: formatLangLabel(face.descriptor.lang) }) }}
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

        <footer class="flashcard__footer">
          <span class="flashcard__hint">{{ t('study.flip') }}</span>
        </footer>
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
  cursor: pointer;
  user-select: none;
  border-radius: var(--radius-xl);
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
  border: 1px solid var(--color-border);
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
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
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

.flashcard__footer {
  display: flex;
  justify-content: center;
}

.flashcard__hint {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

@media (prefers-reduced-motion: reduce) {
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
