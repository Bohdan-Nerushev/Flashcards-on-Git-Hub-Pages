<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { SUPPORTED_UI_LANGS, useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useTopicsStore } from '@/stores/useTopicsStore';
import type { LanguageMeta, ThemeMode } from '@/types/models';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const DEFAULT_LANGUAGES: readonly LanguageMeta[] = [
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська' },
  { code: 'en', name: 'English', nativeName: 'English' },
];

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'select:not([disabled])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const settingsStore = useSettingsStore();
const topicsStore = useTopicsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const dialogRef = ref<HTMLElement | null>(null);
const titleId = 'settings-modal-title';

let previouslyFocusedElement: HTMLElement | null = null;
let previousBodyOverflow: string | null = null;
let isKeyListenerAttached = false;

const availableLanguages = computed<readonly LanguageMeta[]>(() => {
  const fromRegistry = topicsStore.registry?.supportedLanguages;
  return fromRegistry && fromRegistry.length > 0 ? fromRegistry : DEFAULT_LANGUAGES;
});

const uiLanguageOptions = computed<readonly LanguageMeta[]>(() =>
  SUPPORTED_UI_LANGS.map((code) => {
    const match = availableLanguages.value.find((lang) => lang.code === code);
    return match ?? DEFAULT_LANGUAGES.find((lang) => lang.code === code) ?? {
      code,
      name: code,
      nativeName: code,
    };
  }),
);

const themeOptions = computed<readonly { value: ThemeMode; label: string }[]>(() => [
  { value: 'system', label: t('settings.themeSystem') },
  { value: 'light', label: t('settings.themeLight') },
  { value: 'dark', label: t('settings.themeDark') },
]);

function getFocusableElements(): HTMLElement[] {
  if (!dialogRef.value) {
    return [];
  }
  return Array.from(dialogRef.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}

function handleTabTrap(event: KeyboardEvent): void {
  const focusables = getFocusableElements();
  if (focusables.length === 0) {
    event.preventDefault();
    dialogRef.value?.focus();
    return;
  }

  const first = focusables[0]!;
  const last = focusables[focusables.length - 1]!;
  const active = document.activeElement as HTMLElement | null;
  const isInside = active !== null && dialogRef.value?.contains(active);

  if (event.shiftKey) {
    if (!isInside || active === first) {
      event.preventDefault();
      last.focus();
    }
    return;
  }

  if (!isInside || active === last) {
    event.preventDefault();
    first.focus();
  }
}

function handleKeydown(event: KeyboardEvent): void {
  if (!props.open) {
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    emit('close');
    return;
  }

  if (event.key === 'Tab') {
    handleTabTrap(event);
  }
}

function attachModalEffects(): void {
  if (!isKeyListenerAttached) {
    document.addEventListener('keydown', handleKeydown);
    isKeyListenerAttached = true;
  }

  if (previousBodyOverflow === null) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
}

function detachModalEffects(restoreFocus: boolean): void {
  if (isKeyListenerAttached) {
    document.removeEventListener('keydown', handleKeydown);
    isKeyListenerAttached = false;
  }

  if (previousBodyOverflow !== null) {
    document.body.style.overflow = previousBodyOverflow;
    previousBodyOverflow = null;
  }

  if (restoreFocus && previouslyFocusedElement?.isConnected) {
    previouslyFocusedElement.focus();
  }
  previouslyFocusedElement = null;
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      previouslyFocusedElement = document.activeElement as HTMLElement | null;
      attachModalEffects();
      await nextTick();
      const focusables = getFocusableElements();
      if (focusables.length > 0) {
        focusables[0]!.focus();
      } else {
        dialogRef.value?.focus();
      }
      return;
    }

    detachModalEffects(true);
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  detachModalEffects(false);
});

function handleSourceLangChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  settingsStore.setSourceLang(target.value);
}

function handleTargetLangChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  settingsStore.setTargetLang(target.value);
}

function handleUiLangChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  settingsStore.setUiLang(target.value);
}
</script>

<template>
  <div
    v-if="open"
    class="settings-modal__backdrop"
    data-testid="settings-backdrop"
    @click.self="emit('close')"
  >
    <section
      ref="dialogRef"
      class="settings-modal__dialog"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
    >
      <header class="settings-modal__header">
        <h2
          :id="titleId"
          class="settings-modal__title"
        >
          {{ t('settings.title') }}
        </h2>
        <button
          type="button"
          class="settings-modal__close touch-target"
          data-testid="settings-close-btn"
          :aria-label="t('settings.close')"
          @click="emit('close')"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M18 6 6 18M6 6l12 12"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </header>

      <div class="settings-modal__body">
        <div class="settings-modal__pair">
          <div class="settings-modal__field">
            <label
              for="settings-source-lang"
              class="settings-modal__label"
            >
              {{ t('settings.sourceLang') }}
            </label>
            <select
              id="settings-source-lang"
              class="settings-modal__select"
              :value="settingsStore.sourceLang"
              @change="handleSourceLangChange"
            >
              <option
                v-for="lang in availableLanguages"
                :key="lang.code"
                :value="lang.code"
              >
                {{ lang.nativeName }} ({{ lang.name }})
              </option>
            </select>
          </div>

          <button
            type="button"
            class="settings-modal__swap touch-target"
            data-testid="settings-swap-btn"
            :aria-label="t('settings.swapLanguages')"
            :title="t('settings.swapLanguages')"
            @click="settingsStore.swapDirection()"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M7 16V4m0 0-4 4m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>

          <div class="settings-modal__field">
            <label
              for="settings-target-lang"
              class="settings-modal__label"
            >
              {{ t('settings.targetLang') }}
            </label>
            <select
              id="settings-target-lang"
              class="settings-modal__select"
              :value="settingsStore.targetLang"
              @change="handleTargetLangChange"
            >
              <option
                v-for="lang in availableLanguages"
                :key="lang.code"
                :value="lang.code"
              >
                {{ lang.nativeName }} ({{ lang.name }})
              </option>
            </select>
          </div>
        </div>

        <div class="settings-modal__field">
          <label
            for="settings-ui-lang"
            class="settings-modal__label"
          >
            {{ t('settings.uiLang') }}
          </label>
          <select
            id="settings-ui-lang"
            class="settings-modal__select"
            :value="settingsStore.uiLang"
            @change="handleUiLangChange"
          >
            <option
              v-for="lang in uiLanguageOptions"
              :key="lang.code"
              :value="lang.code"
            >
              {{ lang.nativeName }} ({{ lang.name }})
            </option>
          </select>
        </div>

        <fieldset class="settings-modal__fieldset">
          <legend class="settings-modal__label">
            {{ t('settings.theme') }}
          </legend>
          <div class="settings-modal__theme-group">
            <button
              v-for="option in themeOptions"
              :key="option.value"
              type="button"
              class="settings-modal__theme-btn touch-target"
              :class="{ 'is-active': settingsStore.theme === option.value }"
              :data-testid="`settings-theme-${option.value}`"
              :aria-pressed="settingsStore.theme === option.value"
              @click="settingsStore.setTheme(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </fieldset>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings-modal__backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background-color: rgba(16, 14, 12, 0.52);
  padding: 0;
}

.settings-modal__dialog {
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  background-color: var(--color-surface);
  color: var(--color-text);
  border-top: 1px solid var(--color-border);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: var(--shadow-lg);
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.settings-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.settings-modal__title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.settings-modal__close {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.settings-modal__close:hover {
  background-color: var(--color-surface-muted);
  border-color: var(--color-border-strong);
}

.settings-modal__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.settings-modal__pair {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
  align-items: end;
}

.settings-modal__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.settings-modal__label {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
}

.settings-modal__select {
  width: 100%;
  height: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  font-family: var(--font-sans);
  font-size: var(--text-base);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-modal__swap {
  justify-self: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.settings-modal__swap:hover {
  background-color: var(--color-surface-muted);
  border-color: var(--color-border-strong);
}

.settings-modal__fieldset {
  border: 0;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.settings-modal__theme-group {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
}

.settings-modal__theme-btn {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-elevated);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.settings-modal__theme-btn:hover {
  background-color: var(--color-surface-muted);
  border-color: var(--color-border-strong);
}

.settings-modal__theme-btn.is-active {
  background-color: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-accent-text);
}

@media (min-width: 640px) {
  .settings-modal__backdrop {
    align-items: center;
    padding: var(--space-4);
  }

  .settings-modal__dialog {
    max-width: 30rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    padding: var(--space-6);
  }

  .settings-modal__pair {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  }
}
</style>
