<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  topicTitle: string;
  totalCards: number;
}>();

const emit = defineEmits<{
  restart: [];
}>();

const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const completedSummary = computed(() =>
  t('study.completedMessage', { total: props.totalCards }),
);
</script>

<template>
  <section
    class="session-complete"
    aria-labelledby="session-complete-title"
  >
    <div
      class="session-complete__badge"
      aria-hidden="true"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M20 6L9 17l-5-5"
          stroke="currentColor"
          stroke-width="2.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>

    <h2
      id="session-complete-title"
      class="session-complete__title"
    >
      {{ t('study.completedTitle') }}
    </h2>

    <p class="session-complete__topic">
      {{ topicTitle }}
    </p>

    <p class="session-complete__message">
      {{ completedSummary }}
    </p>

    <div class="session-complete__actions">
      <button
        type="button"
        class="session-complete__btn session-complete__btn--primary touch-target"
        @click="emit('restart')"
      >
        {{ t('study.restart') }}
      </button>

      <RouterLink
        to="/"
        class="session-complete__btn session-complete__btn--secondary touch-target"
      >
        {{ t('study.back') }}
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.session-complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  width: 100%;
  max-width: var(--card-max-width);
  margin-inline: auto;
  padding: var(--space-10) var(--space-6);
  text-align: center;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
}

.session-complete__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 4rem;
  border-radius: var(--radius-full);
  background-color: var(--color-accent-subtle);
  color: var(--color-success);
}

.session-complete__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}

.session-complete__topic {
  margin: 0;
  color: var(--color-accent);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
}

.session-complete__message {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.session-complete__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.session-complete__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-md);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.session-complete__btn:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.session-complete__btn--primary {
  background-color: var(--color-accent);
  color: var(--color-accent-text);
  border: 1px solid var(--color-accent);
}

.session-complete__btn--primary:hover {
  background-color: var(--color-accent-hover);
  border-color: var(--color-accent-hover);
}

.session-complete__btn--secondary {
  background-color: var(--color-surface-muted);
  color: var(--color-text);
  border: 1px solid var(--color-border);
}

.session-complete__btn--secondary:hover {
  border-color: var(--color-border-strong);
}
</style>
