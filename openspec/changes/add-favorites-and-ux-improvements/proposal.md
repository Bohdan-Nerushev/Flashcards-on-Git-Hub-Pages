# Proposal: Add Favorites and UX Improvements

## Why

Learners studying across 77 topics (9,429 words) currently have no way to bookmark difficult vocabulary for focused review. In addition, the UI has several rough edges identified during exploration: low-contrast `--color-border` boundaries (1.46:1 light / 1.40:1 dark, failing WCAG 3:1), cramped desktop card and catalog proportions, vertical swap arrows alongside horizontal layouts, a single-row mobile `StudyControls` layout below 480px, missing touch/pointer swipe navigation, verbose `nativeName (name)` dropdown labels in `SettingsModal.vue`, and a default UI language (`'uk'`) that mismatches `index.html` (`<html lang="en">`) and `useI18n`'s `'en'` fallback.

## What Changes

- **Favorites feature (new capability `favorites-persistence`):**
  - Add `STORAGE_KEYS.FAVORITES = 'flashcards:v1:favorites'` storing `Record<string, string[]>` with `sanitizeFavoritesMap` partial-corruption recovery.
  - Add `useFavoritesStore` Pinia setup store (`favoriteCount`, `favoriteTopicIds`, `isFavorite`, `getTopicFavoriteIds`, `toggleFavorite`).
  - Add virtual Favorites topic (`FAVORITES_TOPIC_ID = 'favorites'`) rendered always as the first card inside `.topics-view__grid` (`0 cards` when empty; opens `EmptyState` when clicked), without adding `'favorites'` to `public/data/topics.json`.
  - Reserve `id === 'favorites'` in `scripts/validate-data.mjs`.
  - Add `loadMultipleTopics(ids)` in `useTopicsStore.ts` to fetch only favorited topics in parallel via `Promise.allSettled` without clobbering `topicRequestGen`.
  - Build `#/topics/favorites` as an ephemeral session snapshot (always starts at card 1; does NOT persist in `flashcards:v1:progress`; unfavoriting mid-session keeps the snapshot until reload/re-entry; graceful degradation on partial fetch failure; lazy ignore of missing/deleted word IDs).
  - Add a Star favorite button on both faces of `FlashcardItem.vue` (outline `--color-text-muted` inactive, filled `--color-warning` active, `44x44px` target, `@click.stop`, `@keydown.stop`, `@pointerdown.stop`).
- **Topic catalog & layout polish (`topic-catalog` modified):**
  - Expand `--container-max-width` to `1240px`, add `.container` `padding-inline: var(--space-5)` at `>= 1024px`, and add a 4-column grid at `>= 1200px` in `TopicsView.vue`.
  - Remove the static `"Start"` label on `TopicCard.vue` when `savedIndex === 0`, showing action text only when progress exists or on `:hover` / `:focus-visible`.
- **Flashcard study, design tokens, and mobile swipes (`flashcard-study` modified):**
  - Update design tokens in `src/styles/tokens.css`, `src/styles/base.css`, and `DESIGN.md`: `--text-base: 1.0625rem`, `--text-lg: 1.1875rem`, `--text-xl: 1.375rem`, `--text-2xl: 1.625rem`, `--text-3xl: 2.25rem`, `--text-article: 1.25rem`, `--container-max-width: 1240px`, `--card-max-width: 680px`.
  - Use `--color-border-strong` for interactive borders across `AppHeader.vue`, `DirectionToggle.vue`, `StudyControls.vue`, `FlashcardItem.vue`, and `SettingsModal.vue`; use `--color-surface-muted` for disabled `StudyControls` buttons; scale desktop button font to `var(--text-base)`.
  - Scale `FlashcardItem.vue` on desktop (`min-height: 360px`, `.flashcard__text: 2.75rem`, bold `--text-article` badge) and add a dedicated `study.flipHint` key (`uk`/`en`/`de`).
  - Switch `StudyControls.vue` below `480px` to a 2-row grid (`Previous`/`Next` top `1fr 1fr`, `Shuffle` bottom `1 / -1`).
  - Replace the vertical swap SVG in `DirectionToggle.vue` and `SettingsModal.vue` with a horizontal swap glyph on all viewports.
  - Add Pointer Events horizontal swipe navigation on `.flashcard` (`touch-action: pan-y`, lock `|dx| > 10 && |dx| > |dy| * 1.2`, commit `>= 60px`, `touch`/`pen`/primary `mouse`, swipe-left on last card opens `SessionComplete`, `translateX` on `.flashcard` NOT `.flashcard__inner`, `prefers-reduced-motion: reduce` disables visual drag offset while keeping navigation, `didSwipe` suppresses click-flip, `.no-transition` double-rAF reset preserved).
- **Settings modal & default UI language (`settings-persistence` modified):**
  - Change `SettingsModal.vue` dropdown labels to `{{ lang.name }}` (`"English"`, `"German"`, `"Ukrainian"`).
  - Change `DEFAULT_SETTINGS.uiLang` from `'uk'` to `'en'` in `src/stores/useSettingsStore.ts` (and `useI18n` default param in `src/i18n/messages.ts:200` from `'uk'` to `'en'`), keeping `SUPPORTED_UI_LANGS` order `['uk', 'en', 'de']`.

## Capabilities

### New Capabilities
- `favorites-persistence`: Client-side persistence, sanitization, virtual topic routing, cold-load multi-topic fetching, session snapshot semantics, and dual-face Star toggle for favorited vocabulary cards.

### Modified Capabilities
- `topic-catalog`: Always-visible virtual Favorites card in `.topics-view__grid`, 4-column desktop grid at `>= 1200px`, wider container (`1240px`), and hover/focus/progress-gated `"Start"` label on `TopicCard.vue`.
- `flashcard-study`: Pointer Events swipe navigation, 2-row `< 480px` `StudyControls` grid, stronger interactive borders and disabled styling, desktop card scaling and `--text-article` badge, horizontal swap glyph, dedicated `study.flipHint` key, and card favorite button integration.
- `settings-persistence`: `DEFAULT_SETTINGS.uiLang = 'en'`, simplified `{{ lang.name }}` dropdown labels, horizontal swap SVG in `SettingsModal.vue`, and `--color-border-strong` border contrast.

## Impact

- **State & Data:** `src/types/models.ts`, `src/data/storage.ts`, `src/stores/useFavoritesStore.ts` (new), `src/stores/useTopicsStore.ts`, `src/stores/useSettingsStore.ts`, `src/composables/useStudySession.ts`, `src/i18n/messages.ts`, `scripts/validate-data.mjs`.
- **Styles & Docs:** `src/styles/tokens.css`, `src/styles/base.css`, `DESIGN.md`.
- **Components & Views:** `src/views/TopicsView.vue`, `src/views/StudyView.vue`, `src/components/topics/TopicCard.vue`, `src/components/layout/AppHeader.vue`, `src/components/study/DirectionToggle.vue`, `src/components/study/StudyControls.vue`, `src/components/study/FlashcardItem.vue`, `src/components/settings/SettingsModal.vue`.
- **Tests:** New `tests/unit/useFavoritesStore.spec.ts`; updates to `tests/unit/useTopicsStore.spec.ts`, `tests/unit/useSettingsStore.spec.ts`, `tests/unit/i18n.spec.ts`, `tests/unit/validateDataScript.spec.ts`, `tests/components/AppShell.spec.ts`, `tests/components/TopicCard.spec.ts`, `tests/components/TopicsView.spec.ts`, `tests/components/FlashcardItem.spec.ts`, `tests/components/StudyView.spec.ts`, `tests/e2e/flashcards.spec.ts`.
