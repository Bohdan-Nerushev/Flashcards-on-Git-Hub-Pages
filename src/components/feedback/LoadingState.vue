<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  message?: string;
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const displayMessage = computed(() => props.message ?? t('state.loading'));
</script>

<template>
  <div
    class="feedback-state feedback-state--loading"
    role="status"
    aria-busy="true"
    aria-live="polite"
  >
    <span
      class="feedback-state__spinner"
      aria-hidden="true"
    />
    <p class="feedback-state__message">
      {{ displayMessage }}
    </p>
  </div>
</template>

<style scoped>
.feedback-state__spinner {
  width: 2.25rem;
  height: 2.25rem;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-accent);
  border-radius: var(--radius-full);
  animation: feedback-spin 0.8s linear infinite;
}

@keyframes feedback-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .feedback-state__spinner {
    animation: none;
    border-style: dashed;
  }
}
</style>
