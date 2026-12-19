<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  title?: string;
  message?: string;
  actionLabel?: string;
}>();

const emit = defineEmits<{
  action: [];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const displayMessage = computed(() => props.message ?? t('state.empty'));
</script>

<template>
  <section
    class="feedback-state feedback-state--empty"
    aria-live="polite"
  >
    <h2
      v-if="title"
      class="feedback-state__title"
    >
      {{ title }}
    </h2>
    <p class="feedback-state__message">
      {{ displayMessage }}
    </p>
    <div
      v-if="actionLabel"
      class="feedback-state__actions"
    >
      <button
        type="button"
        class="feedback-state__button feedback-state__button--secondary touch-target"
        @click="emit('action')"
      >
        {{ actionLabel }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.feedback-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-10) var(--space-6);
  margin-inline: auto;
  max-width: var(--card-max-width);
  text-align: center;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.feedback-state__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.feedback-state__message {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.feedback-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.feedback-state__button {
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-md);
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition: background-color var(--transition-fast), border-color var(--transition-fast);
}

.feedback-state__button--secondary {
  background-color: var(--color-surface-muted);
  color: var(--color-text);
  border: 1px solid var(--color-border-strong);
}

.feedback-state__button--secondary:hover {
  background-color: var(--color-border);
}
</style>
