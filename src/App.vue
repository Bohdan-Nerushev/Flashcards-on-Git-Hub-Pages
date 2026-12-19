<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterView } from 'vue-router';
import AppShell from '@/components/layout/AppShell.vue';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { ThemeMode } from '@/types/models';

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

const settingsStore = useSettingsStore();
const systemPrefersDark = ref(false);

let mediaQueryList: MediaQueryList | null = null;

function resolveAppliedTheme(mode: ThemeMode, isSystemDark: boolean): 'light' | 'dark' {
  if (mode === 'system') {
    return isSystemDark ? 'dark' : 'light';
  }
  return mode;
}

function applyDocumentTheme(): void {
  const resolved = resolveAppliedTheme(settingsStore.theme, systemPrefersDark.value);
  document.documentElement.setAttribute('data-theme', resolved);
}

function handleSystemThemeChange(event: MediaQueryListEvent): void {
  systemPrefersDark.value = event.matches;
}

onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    mediaQueryList = window.matchMedia(DARK_MEDIA_QUERY);
    systemPrefersDark.value = mediaQueryList.matches;
    mediaQueryList.addEventListener('change', handleSystemThemeChange);
  }
  applyDocumentTheme();
});

onBeforeUnmount(() => {
  if (mediaQueryList) {
    mediaQueryList.removeEventListener('change', handleSystemThemeChange);
    mediaQueryList = null;
  }
});

watch([() => settingsStore.theme, systemPrefersDark], applyDocumentTheme, {
  immediate: true,
});

watch(
  () => settingsStore.uiLang,
  (lang) => {
    document.documentElement.lang = lang;
  },
  { immediate: true },
);
</script>

<template>
  <AppShell>
    <RouterView />
  </AppShell>
</template>
