<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const emit = defineEmits<{
  'open-settings': [];
}>();

const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);
const settingsButtonRef = ref<HTMLButtonElement | null>(null);

function focusSettingsTrigger(): void {
  settingsButtonRef.value?.focus();
}

defineExpose({
  focusSettingsTrigger,
});
</script>

<template>
  <header class="app-header">
    <div class="container app-header__inner">
      <RouterLink
        to="/"
        class="app-header__brand touch-target"
      >
        <svg
          class="app-header__logo"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="5"
            width="14"
            height="14"
            rx="2.5"
            stroke="currentColor"
            stroke-width="1.75"
          />
          <path
            d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V16"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
          />
        </svg>
        <span class="app-header__title">{{ t('app.title') }}</span>
      </RouterLink>

      <button
        ref="settingsButtonRef"
        type="button"
        class="app-header__settings-btn touch-target"
        :aria-label="t('settings.title')"
        @click="emit('open-settings')"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="app-header__settings-label">{{ t('settings.title') }}</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
}

.app-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 3.75rem;
}

.app-header__brand {
  gap: var(--space-2);
  padding-inline: var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text);
  text-decoration: none;
  font-weight: var(--weight-semibold);
  font-size: var(--text-lg);
  transition: color var(--transition-fast);
}

.app-header__brand:hover {
  color: var(--color-accent);
}

.app-header__logo {
  color: var(--color-accent);
  flex-shrink: 0;
}

.app-header__title {
  line-height: var(--leading-tight);
}

.app-header__settings-btn {
  gap: var(--space-2);
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.app-header__settings-btn:hover {
  background-color: var(--color-surface-muted);
  border-color: var(--color-border-strong);
}

.app-header__settings-label {
  display: none;
}

@media (min-width: 640px) {
  .app-header__settings-label {
    display: inline;
  }
}
</style>
