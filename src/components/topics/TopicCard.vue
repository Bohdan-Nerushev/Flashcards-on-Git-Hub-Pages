<script setup lang="ts">
import { computed } from 'vue';
import { resolveLocalizedText, useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { LangCode, TopicMeta } from '@/types/models';

const props = withDefaults(
  defineProps<{
    topic: TopicMeta;
    savedIndex?: number;
    defaultLang?: LangCode;
  }>(),
  {
    savedIndex: 0,
    defaultLang: 'en',
  },
);

const emit = defineEmits<{
  select: [topicId: string];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const title = computed(() =>
  resolveLocalizedText(props.topic.title, settings.uiLang, props.defaultLang, props.topic.id),
);

const description = computed(() =>
  props.topic.description
    ? resolveLocalizedText(props.topic.description, settings.uiLang, props.defaultLang, '')
    : '',
);

const hasResume = computed(() => props.savedIndex > 0);

const cardCountLabel = computed(() => t('topics.cardCount', { count: props.topic.wordCount }));

const resumePosition = computed(() => props.savedIndex + 1);

const resumeBadgeText = computed(() =>
  t('study.progress', { current: resumePosition.value, total: props.topic.wordCount }),
);

const resumeBadgeAriaLabel = computed(() =>
  t('topics.resumeBadge', { current: resumePosition.value, total: props.topic.wordCount }),
);

const actionLabel = computed(() => (hasResume.value ? t('topics.continue') : t('topics.start')));

function handleSelect(): void {
  emit('select', props.topic.id);
}
</script>

<template>
  <button
    type="button"
    class="topic-card"
    @click="handleSelect"
    @keydown.enter.prevent="handleSelect"
    @keydown.space.prevent="handleSelect"
  >
    <span class="topic-card__header">
      <span class="topic-card__title">{{ title }}</span>
      <span class="topic-card__count">{{ cardCountLabel }}</span>
    </span>

    <span
      v-if="description"
      class="topic-card__description"
    >
      {{ description }}
    </span>

    <span class="topic-card__footer">
      <span
        v-if="hasResume"
        data-testid="resume-badge"
        class="topic-card__resume"
        :aria-label="resumeBadgeAriaLabel"
      >
        {{ resumeBadgeText }}
      </span>
      <span
        class="topic-card__action"
        :class="{ 'topic-card__action--hover-only': !hasResume }"
      >{{ actionLabel }}</span>
    </span>
  </button>
</template>

<style scoped>
.topic-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-5);
  text-align: left;
  font-family: var(--font-sans);
  color: var(--color-text);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast),
    background-color var(--transition-fast);
}

.topic-card:hover {
  border-color: var(--color-accent);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.topic-card:active {
  transform: translateY(0);
}

.topic-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.topic-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.topic-card__title {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
  color: var(--color-text);
}

.topic-card__count {
  flex-shrink: 0;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-full);
  background-color: var(--color-surface-muted);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: var(--leading-tight);
}

.topic-card__description {
  display: block;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text-muted);
}

.topic-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

.topic-card__resume {
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.topic-card__action {
  margin-left: auto;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-accent);
}

.topic-card__action--hover-only {
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.topic-card:hover .topic-card__action--hover-only,
.topic-card:focus-visible .topic-card__action--hover-only {
  opacity: 1;
}
</style>
