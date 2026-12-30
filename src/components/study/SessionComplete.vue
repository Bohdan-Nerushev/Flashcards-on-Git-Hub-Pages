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

const progressBadgeText = computed(() =>
  t('study.progress', { current: props.totalCards, total: props.totalCards }),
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
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M5 13l4 4L19 7"
          stroke="currentColor"
          stroke-width="2.5"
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

    <div class="session-complete__stat">
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M5 13l4 4L19 7"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ progressBadgeText }}</span>
    </div>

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
  gap: var(--space-3);
  width: 100%;
  max-width: var(--card-max-width);
  margin-inline: auto;
  padding: var(--space-8) var(--space-5);
  text-align: center;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
}

.session-complete__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-bottom: var(--space-1);
  border-radius: var(--radius-full);
  background-color: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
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
  display: inline-block;
  max-width: 100%;
  margin: 0;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-full);
  background-color: var(--color-surface-muted);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-normal);
  overflow-wrap: anywhere;
}

.session-complete__stat {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-full);
  background-color: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
  color: var(--color-success);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  font-variant-numeric: tabular-nums;
}

.session-complete__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  margin-top: var(--space-3);
}

.session-complete__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: var(--touch-target-min);
  min-height: 48px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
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
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  border: 1px solid var(--color-border-strong);
}

.session-complete__btn--secondary:hover {
  background-color: var(--color-surface-muted);
}
</style>
